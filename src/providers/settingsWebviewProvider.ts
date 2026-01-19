import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { handleSettingsMessage } from '../message';

export class SettingsWebviewProvider {
  private static _panel: vscode.WebviewPanel | undefined;
  public static openSettingsWebview(context: vscode.ExtensionContext) {
    const panel = vscode.window.createWebviewPanel(
      'hicode-settings',
      'HiCode 设置',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        localResourceRoots: [
          vscode.Uri.file(path.join(context.extensionPath, 'media', 'settings'))
        ]
      }
    );
    this._panel = panel;

    // 获取本地 HTML 路径
    const htmlPath = path.join(context.extensionPath, 'media', 'settings', 'index.html');
    let html = fs.readFileSync(htmlPath, 'utf8');

    // 插入 CSP meta 标签
    const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${panel.webview.cspSource} https: data:; script-src 'unsafe-eval' 'unsafe-inline' ${panel.webview.cspSource}; style-src 'unsafe-inline' ${panel.webview.cspSource}; font-src ${panel.webview.cspSource};">`;
    html = html.replace(/<head(.*?)>/i, `<head$1>\n    ${cspMeta}`);

    // 替换 src/href/url(...) 路径为 webview URI
    const fixResource = (orig: string) => {
      if (orig.startsWith('http') || orig.startsWith('data:')) return orig;
      // 只处理相对路径
      const resourcePath = vscode.Uri.file(path.join(context.extensionPath, 'media', 'settings', orig));
      return panel.webview.asWebviewUri(resourcePath).toString();
    };
    // src/href
    html = html.replace(/(src|href)="(?!http|data:)([^"]+)"/g, (m, attr, val) => `${attr}="${fixResource(val)}"`);
    // url('...') 和 url("...") 和 url(...)
    html = html.replace(/url\((['"]?)([^'"\)]+)\1\)/g, (m, quote, val) => {
      if (val.startsWith('http') || val.startsWith('data:')) return m;
      return `url('${fixResource(val)}')`;
    });

    panel.webview.html = html;

    // 插件端监听 webview 消息
    panel.webview.onDidReceiveMessage(
      message => {
        // 这里处理来自 webview 的消息
        return handleSettingsMessage(message, panel.webview);
        // 你可以根据 message.command 做不同处理
        // 也可以用 panel.webview.postMessage({ ... }) 回复消息
      },
      undefined,
      context.subscriptions
    );
  }
  public static sendMessage(message: any) {
    this._panel?.webview?.postMessage(message);
  }
}