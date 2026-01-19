// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

import { ChatWebviewProvider } from './providers/chatWebviewProvider';
import { registerCommands } from './commands';
import { SettingsWebviewProvider } from './providers/settingsWebviewProvider';
import { GlobalStore } from './utils/GlobalStore';

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "hicode" is now active!');
	// Initialize global store
	GlobalStore.init(context);

	// Register all commands using the centralized command system
	const commandDisposables = registerCommands(context);

	// Register the chat webview provider
	console.log('Registering chat webview provider...');
	let chatWebviewProvider: ChatWebviewProvider;
	try {
		chatWebviewProvider = new ChatWebviewProvider(context.extensionUri);
		const chatWebviewDisposable = vscode.window.registerWebviewViewProvider(
			ChatWebviewProvider.viewType,
			chatWebviewProvider,
			{
				webviewOptions: {
					retainContextWhenHidden: true // 保持 Webview 状态
				}
			}
		);
		context.subscriptions.push(chatWebviewDisposable);
		GlobalStore.getStore().setStaticValue('chatView', chatWebviewProvider);
		console.log(`✓ Chat webview provider registered with viewType: ${ChatWebviewProvider.viewType}`);
	} catch (error) {
		console.error('Failed to register chat webview provider:', error);
		vscode.window.showErrorMessage(`注册聊天界面失败: ${error}`);
		throw error;
	}

	// Auto-show the chat webview when extension is activated
	const config = vscode.workspace.getConfiguration('hicode');
	const autoShowChat = config.get<boolean>('autoShowChat', true);
	
	if (autoShowChat) {
		// 延迟显示，确保所有初始化完成（参考 hcode 的实现，使用 500ms 延迟）
		setTimeout(async () => {
			try {
				console.log('Attempting to show chat webview...');
				// 先显示侧边栏容器
				await vscode.commands.executeCommand('workbench.view.extension.hicode-sidebar');
				console.log('✓ Sidebar container shown');
				// 等待一小段时间，确保侧边栏完全显示
				await new Promise(resolve => setTimeout(resolve, 100));
				// 然后聚焦到聊天视图
				await vscode.commands.executeCommand('hicode-chat.focus');
				console.log('✓ Chat webview automatically displayed');
			} catch (error) {
				// 如果自动显示失败，只记录日志，不阻止扩展激活
				console.warn('Failed to auto-display chat webview:', error);
				console.warn('Error details:', error instanceof Error ? error.message : String(error));
			}
		}, 500); // 延迟500ms，确保webview注册完成（参考 hcode 的实现）
	}

	// 注册打开设置 Webview 的命令
	// context.subscriptions.push(
	// 	vscode.commands.registerCommand('hicode.openSettings', () => {
	// 		SettingsWebviewProvider.openSettingsWebview(context);
	// 	})
	// );

	// Add all disposables to context subscriptions
	context.subscriptions.push(...commandDisposables);

	// Log activation
	console.log(`HiCode extension activated with ${commandDisposables.length} commands registered`);
}

// This method is called when your extension is deactivated
export function deactivate() {}
