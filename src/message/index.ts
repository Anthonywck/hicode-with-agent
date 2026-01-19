import * as vscode from 'vscode';
import { 
    handleSendMessage,
    handleExecuteCommand,
    handleConsoleLog,
    handleLog,
    handleUserMessage,
    handleWebviewReady,
    handleAddUserPrompt,
    handleEditUserPrompt,
    handleDeleteUserPrompt,
    handleGetSettings,
    handleAddModel,
    handleEditModel,
    handleDeleteModel,
    handleGetModels,
    handleChangeModel,
    handleAddSpecification,
    handleEditSpecification,
    handleDeleteSpecification,
} from './messageHandler';
import * as OP from '../utils/messageType';

/**
 * 处理来自webview的消息
 * @param message 接收到的消息
 * @param webview webview实例
 */
export function handleChatMessage(params: any, webview: vscode.Webview): void {
    console.log('Received message from chat webview:', params);
    switch (params.command) {
        case 'sendMessage':
            handleSendMessage(params, webview);
            break;
        case OP.HICODE_CONSOLE_LOG:
            handleConsoleLog(params, webview);
            break;
        case OP.HICODE_GET_MODELS_F2B_REQ:
            handleGetModels(params, webview);
            break;
        case OP.HICODE_CHANGE_MODEL_F2B_REQ:
            handleChangeModel(params, webview);
            break;
        case 'executeCommand':
            handleExecuteCommand(params, webview);
            break;
        case 'userMessage':
            handleUserMessage(params, webview);
            break;
        case 'webviewReady':
            handleWebviewReady(params, webview);
            break;
        case 'log':
            handleLog(params, webview);
            break;
        default:
            console.warn('Unknown message command:', params.command);
            break;
    }
}

export function handleSettingsMessage(params: any, webview: vscode.Webview): void {
    switch (params.command) {
        case OP.HICODE_ADD_USER_PROMPT_F2B_REQ:
            handleAddUserPrompt(params, webview);
            break;
        case OP.HICODE_EDIT_USER_PROMPT_F2B_REQ:
            handleEditUserPrompt(params, webview);
            break;
        case OP.HICODE_DELETE_USER_PROMPT_F2B_REQ:
            handleDeleteUserPrompt(params, webview);
            break;
        case OP.HICODE_GET_SETTINGS_F2B_REQ:
            handleGetSettings(params, webview);
            break;
        case OP.HICODE_ADD_MODEL_F2B_REQ:
            handleAddModel(params, webview);
            break;
        case OP.HICODE_EDIT_MODEL_F2B_REQ:
            handleEditModel(params, webview);
            break;
        case OP.HICODE_DELETE_MODEL_F2B_REQ:
            handleDeleteModel(params, webview);
            break;
        case OP.HICODE_ADD_SPECIFICATION_F2B_REQ:
            handleAddSpecification(params, webview);
            break;
        case OP.HICODE_EDIT_SPECIFICATION_F2B_REQ:
            handleEditSpecification(params, webview);
            break;
        case OP.HICODE_DELETE_SPECIFICATION_F2B_REQ:
            handleDeleteSpecification(params, webview);
            break;
        case 'getWorkspaceInfo':
            handleConsoleLog(params, webview);
            break;
        case 'executeCommand':
            handleExecuteCommand(params, webview);
            break;
        case 'userMessage':
            handleUserMessage(params, webview);
            break;
        case 'webviewReady':
            handleWebviewReady(params, webview);
            break;
        case 'log':
            handleLog(params, webview);
            break;
        default:
            console.warn('Unknown message command:', params.command);
            break;
    }
}

/**
 * 向webview发送消息
 * @param webview webview实例
 * @param message 要发送的消息
 */
export function sendMessage(webview: vscode.Webview, message: any): void {
    webview.postMessage(message);
} 