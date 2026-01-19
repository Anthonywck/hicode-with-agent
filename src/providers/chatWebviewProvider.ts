import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { handleChatMessage } from '../message/index';

export class ChatWebviewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'hicode-chat';
    private webview: vscode.Webview | undefined;
    constructor(
        private readonly _extensionUri: vscode.Uri,
    ) { }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        // 配置 Webview 选项（参考 hcode 的实现）
        webviewView.webview.options = {
            // 允许脚本执行
            enableScripts: true,
            // 限制资源加载的本地路径（只允许 media/chatPage 目录）
            localResourceRoots: [
                vscode.Uri.joinPath(this._extensionUri, 'media', 'chatPage')
            ]
        };
        this.webview = webviewView.webview;

        // 设置 HTML 内容
        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

        // 监听来自 Webview 的消息
        webviewView.webview.onDidReceiveMessage(
            params => {
                return handleChatMessage(params, webviewView.webview);
            }
        );

        // 发送初始数据到 Webview
        this._sendInitialData(webviewView.webview);

        console.log('[ChatWebviewProvider] Webview resolved');
    }

    private _getHtmlForWebview(webview: vscode.Webview): string {
        // 构建 HTML 文件路径（参考 hcode 的实现）
        const chatPagePath = path.join(
            this._extensionUri.fsPath,
            'media',
            'chatPage',
            'index.html'
        );

        console.log('[ChatWebviewProvider] 加载 HTML 文件', { path: chatPagePath });

        // 检查文件是否存在
        if (!fs.existsSync(chatPagePath)) {
            console.error('[ChatWebviewProvider] HTML 文件不存在', { path: chatPagePath });
            return this._getErrorHtml('Chat page not found');
        }

        try {
            // 读取 HTML 文件
            let html = fs.readFileSync(chatPagePath, 'utf8');
            console.log('[ChatWebviewProvider] HTML 文件加载成功', { length: html.length });

            // 插入 CSP meta 标签（必需，否则资源无法加载）
            // 注意：font-src 需要包含 data: 以支持内联的 iconfont 字体文件
            const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} https: data:; script-src 'unsafe-eval' 'unsafe-inline' ${webview.cspSource}; style-src 'unsafe-inline' ${webview.cspSource}; font-src ${webview.cspSource} data:;">`;
            html = html.replace(/<head(.*?)>/i, `<head$1>\n    ${cspMeta}`);

            // 转换资源路径为 Webview URI
            html = this._convertPathsToWebviewUris(html, webview);
            console.log('[ChatWebviewProvider] 资源路径转换完成');

            return html;
        } catch (error) {
            console.error('[ChatWebviewProvider] 加载 HTML 文件失败', error);
            return this._getErrorHtml(`Failed to load chat page: ${error}`);
        }
    }

    private _convertPathsToWebviewUris(html: string, webview: vscode.Webview): string {
        const mediaPath = vscode.Uri.joinPath(this._extensionUri, 'media', 'chatPage');

        // 获取 js 和 css 目录的 Webview URI
        const jsUri = webview.asWebviewUri(vscode.Uri.joinPath(mediaPath, 'js')).toString();
        const cssUri = webview.asWebviewUri(vscode.Uri.joinPath(mediaPath, 'css')).toString();

        console.log('[ChatWebviewProvider] 资源 URI', { jsUri, cssUri });

        // 替换 /js/ 路径
        // 例如：src="/js/app.js" -> src="vscode-webview://xxx/js/app.js"
        html = html.replace(/src="\/js\//g, `src="${jsUri}/`);
        html = html.replace(/src='\/js\//g, `src='${jsUri}/`);

        // 替换 /css/ 路径
        // 例如：href="/css/app.css" -> href="vscode-webview://xxx/css/app.css"
        html = html.replace(/href="\/css\//g, `href="${cssUri}/`);
        html = html.replace(/href='\/css\//g, `href='${cssUri}/`);

        console.log('[ChatWebviewProvider] 资源路径转换完成');

        return html;
    }

    // private _convertPathsToWebviewUris(html: string, webview: vscode.Webview): string {
    //     const mediaPath = vscode.Uri.joinPath(this._extensionUri, 'media', 'chatPage');
    
    //     // 匹配形如 src="/js/xxx.js" 或 href="/css/xxx.css" 等路径
    //     return html.replace(/(src|href)="\/([^"]+)"/g, (match, attr, srcPath) => {
    //         // 构建资源的本地绝对路径
    //         const resourceUri = vscode.Uri.joinPath(mediaPath, srcPath);
    //         // 转为 webview URI
    //         const webviewUri = webview.asWebviewUri(resourceUri);
    //         return `${attr}="${webviewUri}"`;
    //     });
    // }

    private _injectCommunicationScript(html: string): string {
        // Inject console.log forwarding after page loads to avoid conflicts
        const script = `<script>
(function() {
    // Wait for DOM and all scripts to load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initConsoleForwarding);
    } else {
        // DOM already loaded, wait a bit for other scripts
        setTimeout(initConsoleForwarding, 100);
    }
    
    function initConsoleForwarding() {
        try {
            // Check if acquireVsCodeApi is available and not already used
            if (typeof acquireVsCodeApi === 'function') {
                let vscodeApi;
                try {
                    vscodeApi = acquireVsCodeApi();
                } catch (e) {
                    // acquireVsCodeApi can only be called once, so it might already be used
                    // Try to get it from window if the app exposed it
                    if (window.vscode) {
                        vscodeApi = window.vscode;
                    } else {
                        return; // Can't get vscode API, skip forwarding
                    }
                }
                
                // Only override if not already overridden
                if (!console.log._hicodeForwarded) {
                    const originalLog = console.log;
                    console.log = function(...args) {
                        originalLog.apply(console, args);
                        try {
                            if (vscodeApi && typeof vscodeApi.postMessage === 'function') {
                                vscodeApi.postMessage({
                                    command: 'log',
                                    text: args.map(arg => {
                                        if (typeof arg === 'object') {
                                            try {
                                                return JSON.stringify(arg);
                                            } catch (e) {
                                                return String(arg);
                                            }
                                        }
                                        return String(arg);
                                    }).join(' ')
                                });
                            }
                        } catch (e) {
                            // Silently fail if postMessage fails
                        }
                    };
                    console.log._hicodeForwarded = true;
                }
            }
        } catch (e) {
            // Silently fail if injection fails
            console.error('Failed to inject console forwarding:', e);
        }
    }
})();
</script>`;
        
        // Insert script before closing body tag, handle both formatted and minified HTML
        if (html.includes('</body>')) {
            return html.replace('</body>', script + '</body>');
        } else if (html.includes('</body >')) {
            return html.replace('</body >', script + '</body >');
        } else {
            // If no body tag found, append before closing html tag
            return html.replace('</html>', script + '</html>');
        }
    }

    private _getErrorHtml(message: string): string {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Error</title>
            <style>
                body { 
                    font-family: Arial, sans-serif; 
                    padding: 20px; 
                    color: #ff6b6b; 
                    text-align: center; 
                }
            </style>
        </head>
        <body>
            <h2>Error</h2>
            <p>${message}</p>
        </body>
        </html>`;
    }

    private _sendInitialData(webview: vscode.Webview) {
        webview.postMessage({
            command: 'updateData',
            data: {
                extensionName: 'HiCode',
                version: '1.0.0',
                timestamp: new Date().toISOString()
            }
        });
    }
    public postMessage(message: any) {
        this.webview?.postMessage(message);
    }
} 