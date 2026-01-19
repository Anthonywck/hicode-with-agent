import { getUUID } from '../utils/commonUtils';
import { SettingsWebviewProvider } from '../providers/settingsWebviewProvider';
import { GlobalStore } from '../utils/GlobalStore';
import * as OP from '../utils/messageType';
import * as vscode from 'vscode';

export function helloWorldHandler() {
    vscode.window.showInformationMessage('Hello World from HiCode!');
}

export function newChatHandler() {
    // 更新当前的 convId
    const newConvId = getUUID();
    GlobalStore.getStore().setStaticValue('convId', newConvId);
    
    // 清空当前会话记录
    GlobalStore.getStore().setStaticValue('currentConversation', []);
    
    const chatView = GlobalStore.getStore().getStaticValue('chatView');
    // 发送新会话消息给前端
    if (chatView) {
        // 然后发送新会话系统消息
        chatView.postMessage({
            message: OP.HICODE_NEW_CONVERSATION,
            data: {
                convId: newConvId,
                timestamp: new Date().toISOString()
            }
        });
    }
}

export function runInTerminalHandler() {
    const terminal = vscode.window.createTerminal('HiCode Terminal');
    terminal.show();
    terminal.sendText('echo "Hello from HiCode Terminal"');
    terminal.sendText('java -version');
}

export function openChatHandler() {
    vscode.commands.executeCommand('hicode-chat.focus');
}

export function openSettingsHandler(context: vscode.ExtensionContext) {
    SettingsWebviewProvider.openSettingsWebview(context);
}

export function openHistoryHandler(context: vscode.ExtensionContext) {
    console.log('openHistoryHandler');
    const chatView = GlobalStore.getStore().getStaticValue('chatView');
    console.log('chatView', chatView);
    if (chatView) {
        chatView.postMessage({
            message: OP.HICODE_OPEN_HISTORY,
            data: {}
        });
    }
}

export async function showWorkspaceInfoHandler() {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (workspaceFolders) {
        const info = workspaceFolders.map(folder => ({
            name: folder.name,
            path: folder.uri.fsPath
        }));
        vscode.window.showInformationMessage(`Workspace folders: ${info.length}`);
        console.log('Workspace info:', info);
    } else {
        vscode.window.showInformationMessage('No workspace folders found');
    }
}

export function getCurrentFileHandler() {
    const activeEditor = vscode.window.activeTextEditor;
    if (activeEditor) {
        const fileName = activeEditor.document.fileName;
        const language = activeEditor.document.languageId;
        vscode.window.showInformationMessage(`Current file: ${fileName} (${language})`);
        return {
            fileName,
            language,
            content: activeEditor.document.getText()
        };
    } else {
        vscode.window.showInformationMessage('No active text editor');
        return null;
    }
}

export async function createFileHandler(fileName?: string, content?: string) {
    if (!fileName) {
        fileName = await vscode.window.showInputBox({
            prompt: 'Enter file name',
            placeHolder: 'example.txt'
        });
    }
    if (!fileName) return;

    if (!content) {
        content = await vscode.window.showInputBox({
            prompt: 'Enter file content',
            placeHolder: 'File content here...'
        });
    }

    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders) {
        vscode.window.showErrorMessage('No workspace folder found');
        return;
    }

    const filePath = vscode.Uri.joinPath(workspaceFolders[0].uri, fileName);

    try {
        const wsedit = new vscode.WorkspaceEdit();
        wsedit.createFile(filePath, { overwrite: true });
        wsedit.insert(filePath, new vscode.Position(0, 0), content || '');
        await vscode.workspace.applyEdit(wsedit);

        vscode.window.showInformationMessage(`File ${fileName} created successfully`);

        // 打开新创建的文件
        const document = await vscode.workspace.openTextDocument(filePath);
        await vscode.window.showTextDocument(document);

    } catch (error) {
        vscode.window.showErrorMessage(`Failed to create file: ${error}`);
    }
}

export async function searchFilesHandler(pattern?: string) {
    if (!pattern) {
        pattern = await vscode.window.showInputBox({
            prompt: 'Enter search pattern',
            placeHolder: '**/*.ts',
            value: '**/*.ts'
        });
    }
    if (!pattern) return;

    try {
        const files = await vscode.workspace.findFiles(pattern, '**/node_modules/**');
        vscode.window.showInformationMessage(`Found ${files.length} files matching pattern: ${pattern}`);

        if (files.length > 0) {
            const fileNames = files.map(file => file.fsPath).join('\n');
            const document = await vscode.workspace.openTextDocument({
                content: `Files matching "${pattern}":\n\n${fileNames}`,
                language: 'plaintext'
            });
            await vscode.window.showTextDocument(document);
        }

        return files;
    } catch (error) {
        vscode.window.showErrorMessage(`Search failed: ${error}`);
        return [];
    }
}

export function autoShowChatHandler(delay?: number) {
    const config = vscode.workspace.getConfiguration('hicode');
    const autoShowDelay = delay || config.get<number>('autoShowDelay', 1000);

    setTimeout(() => {
        vscode.commands.executeCommand('hicode-chat.focus');
    }, autoShowDelay);

    vscode.window.showInformationMessage(`Chat will be shown in ${autoShowDelay}ms`);
}