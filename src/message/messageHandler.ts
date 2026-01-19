import { fetchStreamResponse } from '../gRPC/chat';
import { getUUID } from '../utils/commonUtils';
import * as vscode from 'vscode';
import * as OP from '../utils/messageType';
import * as CONST from '../utils/constant';
import { GlobalStore } from '../utils/GlobalStore';

/**
 * 处理来自webview的发送问题的消息
 * @param message 消息内容
 */
const DONE_FLAG = '[DONE]';
export async function handleSendMessage(params: any, webview: vscode.Webview): Promise<void> {
    console.log('Received message from chat webview:', params);
    const { token, data } = params;
    const { message, chatId, promptType } = data;
    const currentChat = {
        chatId,
        display_question: message,
        display_answer: '',
        prompt_type: promptType
    };
    
    data.promptType = CONST.HICODE_COMMON_CHAT_PROMPT_TYPE;
    if (message) {
        let displayAnswer = '';
        await fetchStreamResponse(data, (text) => {
            console.log('Streaming response:', text);
            displayAnswer += text;
            currentChat.display_answer = displayAnswer;
            webview.postMessage({
                token: token || getUUID(),
                message: OP.HICODE_ASK_QUESTION_B2F_RES,
                data: {
                    chatId,
                    text
                }
            });
        });
        webview.postMessage({
            token: token || getUUID(),
            message: OP.HICODE_ASK_QUESTION_B2F_RES,
            data: {
                chatId,
                text: DONE_FLAG
            }
        });
        // 更新当前会话记录
        const currentConversation = GlobalStore.getStore().getStaticValue('currentConversation');
        if (currentConversation) {
            const chatIds = currentConversation.map((item: any) => item.chatId);
            if (chatIds.includes(chatId)) {
                const index = chatIds.indexOf(chatId);
                currentConversation[index] = currentChat;
            } else {
                currentConversation.push(currentChat);
            }
            GlobalStore.getStore().setStaticValue('currentConversation', currentConversation);
        } else {
            GlobalStore.getStore().setStaticValue('currentConversation', [currentChat]);
        }
    }
}

/**
 * 处理获取工作区信息消息
 */
export function handleConsoleLog(message: any, webview: vscode.Webview): void {
    console.log('Received Console.log from chat webview:', message);
}

/**
 * 处理执行命令消息
 */
export async function handleExecuteCommand(message: any, webview: vscode.Webview): Promise<void> {
    try {
        let result;
        switch (message.commandName) {
            case 'getCurrentFile':
                const activeEditor = vscode.window.activeTextEditor;
                result = activeEditor ? {
                    fileName: activeEditor.document.fileName,
                    content: activeEditor.document.getText(),
                    language: activeEditor.document.languageId
                } : null;
                break;
            case 'getWorkspaceFiles':
                const files = await vscode.workspace.findFiles('**/*', '**/node_modules/**');
                result = files.map(file => ({
                    path: file.fsPath,
                    name: require('path').basename(file.fsPath)
                }));
                break;
            default:
                result = { error: `Unknown command: ${message.commandName}` };
        }
        webview.postMessage({
            command: 'commandResult',
            data: { commandName: message.commandName, result }
        });
    } catch (error) {
        webview.postMessage({
            command: 'commandResult',
            data: { commandName: message.commandName, error: error instanceof Error ? error.message : String(error) }
        });
    }
}

/**
 * 处理用户消息
 */
export function handleUserMessage(message: any, webview: vscode.Webview): void {
    // 处理用户消息，这里可以实现你的业务逻辑
    console.log('收到用户消息:', message.text);
    // 示例：简单的消息回复
    let response = '';
    if (message.text.toLowerCase().includes('hello') || message.text.toLowerCase().includes('你好')) {
        response = '你好！我是 HiCode 扩展，很高兴为你服务！';
    } else if (message.text.toLowerCase().includes('help') || message.text.toLowerCase().includes('帮助')) {
        response = '我可以帮你：\n1. 获取工作区信息\n2. 获取当前文件\n3. 获取工作区文件列表\n4. 执行各种命令';
    } else if (message.text.toLowerCase().includes('time') || message.text.toLowerCase().includes('时间')) {
        response = `当前时间：${new Date().toLocaleString()}`;
    } else {
        response = `收到你的消息："${message.text}"。你可以尝试输入"帮助"来查看我能做什么。`;
    }
    webview.postMessage({
        command: 'updateData',
        data: {
            type: 'response',
            message: response,
            timestamp: new Date().toISOString()
        }
    });
}

/**
 * 处理webview准备就绪消息
 */
export function handleWebviewReady(message: any, webview: vscode.Webview): void {
    vscode.window.showInformationMessage('HiCode Chat webview 已准备就绪！');
    // 发送初始数据
    webview.postMessage({
        command: 'webviewReady',
        data: {
            message: 'Webview 已准备就绪！',
            timestamp: new Date().toISOString()
        }
    });
}

/**
 * 处理日志消息
 */
export function handleLog(message: any, webview: vscode.Webview): void {
    console.log('Webview log:', message.text);
} 

/**
 * 处理新建用户提示词消息
 * @param message 消息内容
 * @param webview webview实例
 */
export function handleAddUserPrompt(message: any, webview: vscode.Webview): void {
    console.log('Received add user prompt message:', message);
    const { data } = message;
    const config = vscode.workspace.getConfiguration('hicode');
    const userPrompt: any[] | undefined = config.get('userPrompt');
    if (userPrompt) {
        userPrompt.push(data);
        config.update('userPrompt', userPrompt, vscode.ConfigurationTarget.Global);
    } else {
        config.update('userPrompt', [data], vscode.ConfigurationTarget.Global);
    }
    // 发送刷新用户提示词列表消息，统一使用 prompts 字段以兼容不同数据结构
    const updatedPrompts = userPrompt || [];
    webview.postMessage({
        message: OP.HICODE_REFRESH_USER_PROMPTS_B2F_RES,
        data: { type: 'add', prompts: updatedPrompts, userPrompt: updatedPrompts }
    });
}

/**
 * 处理编辑用户提示词消息
 * @param message 消息内容
 * @param webview webview实例
 */
export function handleEditUserPrompt(message: any, webview: vscode.Webview): void {
    console.log('Received edit user prompt message:', message);
    const { data } = message;
    const config = vscode.workspace.getConfiguration('hicode');
    const userPrompt: any[] | undefined = config.get('userPrompt');
    if (userPrompt) {
        const index = userPrompt.findIndex((item: any) => item.id === data.id);
        if (index !== -1) {
            userPrompt[index] = data;
            config.update('userPrompt', userPrompt, vscode.ConfigurationTarget.Global);
        }
    }
    // 发送刷新用户提示词列表消息，统一使用 prompts 字段以兼容不同数据结构
    const updatedPrompts = userPrompt || [];
    webview.postMessage({
        message: OP.HICODE_REFRESH_USER_PROMPTS_B2F_RES,
        data: { type: 'edit', prompts: updatedPrompts, userPrompt: updatedPrompts }
    });
}

/**
 * 处理删除用户提示词消息
 * @param message 消息内容 
 * @param webview webview实例
 */
export function handleDeleteUserPrompt(message: any, webview: vscode.Webview): void {
    console.log('Received delete user prompt message:', message);
    const { data } = message;
    const config = vscode.workspace.getConfiguration('hicode');
    const userPrompt: any[] | undefined = config.get('userPrompt');
    if (userPrompt) {
        // 兼容不同的数据结构：支持 id 或 promptId
        const targetId = data.id || data.promptId;
        const index = userPrompt.findIndex((item: any) => item.id === targetId);
        if (index !== -1) {
            userPrompt.splice(index, 1);
            config.update('userPrompt', userPrompt, vscode.ConfigurationTarget.Global);
            // 发送刷新用户提示词列表消息，统一使用 prompts 字段以兼容不同数据结构
            const updatedPrompts = userPrompt;
            webview.postMessage({
                message: OP.HICODE_REFRESH_USER_PROMPTS_B2F_RES,
                data: { type: 'delete', prompts: updatedPrompts, userPrompt: updatedPrompts }
            });
        } else {
            console.warn('Prompt not found with id:', targetId);
        }
    }
}

/**
 * 处理获取设置消息
 * @param message 消息内容
 * @param webview webview实例
 */
export function handleGetSettings(message: any, webview: vscode.Webview): void {
    console.log('Received get settings message:', message);
    // 获取用户提示词、模型配置和产品级规范
    const config = vscode.workspace.getConfiguration('hicode');
    const userPrompt: any[] = config.get('userPrompt') || [];
    let modelOptions: any[] = config.get('modelConfigs') || [];
    const specifications: any[] = config.get('specifications') || [];
    
    // 确保所有模型都有新字段的默认值（兼容旧数据）
    modelOptions = modelOptions.map((model: any) => ({
        ...model,
        displayName: model.displayName || model.modelName || model.modelId,
        maxContextTokens: model.maxContextTokens !== undefined ? model.maxContextTokens : 4096,
        supportMultimodal: model.supportMultimodal !== undefined ? model.supportMultimodal : false
    }));
    
    // 统一使用 prompts 字段
    webview.postMessage({
        message: OP.HICODE_GET_SETTINGS_B2F_RES,
        data: { prompts: userPrompt, modelOptions, specifications }
    });
}

/**
 * 处理新增模型配置消息
 * @param message 消息内容
 * @param webview webview实例
 */
export function handleAddModel(message: any, webview: vscode.Webview): void {
    console.log('Received add model message:', message);
    const { data } = message;
    const config = vscode.workspace.getConfiguration('hicode');
    const modelConfigs: any[] | undefined = config.get('modelConfigs');
    
    // 验证必填字段
    if (!data.modelId) {
        console.error('Model ID is required');
        webview.postMessage({
            message: OP.HICODE_REFRESH_MODELS_B2F_RES,
            data: { 
                type: 'add', 
                error: '模型ID不能为空',
                models: modelConfigs || []
            }
        });
        return;
    }
    
    // 检查是否已存在相同 modelId 的模型
    if (modelConfigs && modelConfigs.some((item: any) => item.modelId === data.modelId)) {
        console.error('Model with same ID already exists');
        webview.postMessage({
            message: OP.HICODE_REFRESH_MODELS_B2F_RES,
            data: { 
                type: 'add', 
                error: '已存在相同ID的模型',
                models: modelConfigs
            }
        });
        return;
    }
    
    // 设置默认值
    const newModel = {
        ...data,
        displayName: data.displayName || data.modelName || data.modelId,
        maxContextTokens: data.maxContextTokens || 4096,
        supportMultimodal: data.supportMultimodal !== undefined ? data.supportMultimodal : false
    };
    
    let updatedConfigs: any[];
    if (modelConfigs) {
        modelConfigs.push(newModel);
        updatedConfigs = modelConfigs;
        config.update('modelConfigs', modelConfigs, vscode.ConfigurationTarget.Global);
    } else {
        updatedConfigs = [newModel];
        config.update('modelConfigs', updatedConfigs, vscode.ConfigurationTarget.Global);
    }
    
    // 发送刷新消息，直接使用已更新的数组，不重新从配置获取
    console.log('Sending refresh models message:', { type: 'add', models: updatedConfigs });
    webview.postMessage({
        message: OP.HICODE_REFRESH_MODELS_B2F_RES,
        data: { type: 'add', models: updatedConfigs }
    });
}

/**
 * 处理编辑模型配置消息
 * @param message 消息内容
 * @param webview webview实例
 */
export function handleEditModel(message: any, webview: vscode.Webview): void {
    console.log('Received edit model message:', message);
    const { data } = message;
    const config = vscode.workspace.getConfiguration('hicode');
    const modelConfigs: any[] | undefined = config.get('modelConfigs');
    
    if (!modelConfigs) {
        console.error('No model configs found');
        webview.postMessage({
            message: OP.HICODE_REFRESH_MODELS_B2F_RES,
            data: { 
                type: 'edit', 
                error: '模型配置不存在',
                models: []
            }
        });
        return;
    }
    
    const index = modelConfigs.findIndex((item: any) => item.modelId === data.modelId);
    if (index === -1) {
        console.error('Model not found:', data.modelId);
        webview.postMessage({
            message: OP.HICODE_REFRESH_MODELS_B2F_RES,
            data: { 
                type: 'edit', 
                error: '未找到要编辑的模型',
                models: modelConfigs
            }
        });
        return;
    }
    
    // 保留原有数据，只更新传入的字段，并设置默认值
    const existingModel = modelConfigs[index];
    const updatedModel = {
        ...existingModel,
        ...data,
        // 确保 displayName 有值
        displayName: data.displayName || existingModel.displayName || data.modelName || data.modelId,
        // 确保 maxContextTokens 有值
        maxContextTokens: data.maxContextTokens !== undefined ? data.maxContextTokens : (existingModel.maxContextTokens || 4096),
        // 确保 supportMultimodal 有值
        supportMultimodal: data.supportMultimodal !== undefined ? data.supportMultimodal : (existingModel.supportMultimodal !== undefined ? existingModel.supportMultimodal : false)
    };
    
    modelConfigs[index] = updatedModel;
    config.update('modelConfigs', modelConfigs, vscode.ConfigurationTarget.Global);
    
    // 发送刷新消息
    webview.postMessage({
        message: OP.HICODE_REFRESH_MODELS_B2F_RES,
        data: { type: 'edit', models: modelConfigs }
    });
}

/**
 * 处理删除模型配置消息
 * @param message 消息内容
 * @param webview webview实例
 */
export function handleDeleteModel(message: any, webview: vscode.Webview): void {
    console.log('Received delete model message:', message);
    const { data } = message;
    const config = vscode.workspace.getConfiguration('hicode');
    const modelConfigs: any[] | undefined = config.get('modelConfigs');
    
    if (!modelConfigs) {
        console.error('No model configs found');
        webview.postMessage({
            message: OP.HICODE_REFRESH_MODELS_B2F_RES,
            data: { 
                type: 'delete', 
                error: '模型配置不存在',
                models: []
            }
        });
        return;
    }
    
    if (!data.modelId) {
        console.error('Model ID is required for deletion');
        webview.postMessage({
            message: OP.HICODE_REFRESH_MODELS_B2F_RES,
            data: { 
                type: 'delete', 
                error: '模型ID不能为空',
                models: modelConfigs
            }
        });
        return;
    }
    
    const index = modelConfigs.findIndex((item: any) => item.modelId === data.modelId);
    if (index === -1) {
        console.error('Model not found:', data.modelId);
        webview.postMessage({
            message: OP.HICODE_REFRESH_MODELS_B2F_RES,
            data: { 
                type: 'delete', 
                error: '未找到要删除的模型',
                models: modelConfigs
            }
        });
        return;
    }
    
    // 删除模型
    const deletedModel = modelConfigs[index];
    modelConfigs.splice(index, 1);
    config.update('modelConfigs', modelConfigs, vscode.ConfigurationTarget.Global);
    
    // 如果删除的是当前使用的模型，需要更新当前模型
    const currModel = config.get('currModel') || '';
    if (currModel === deletedModel.modelId || currModel === deletedModel.modelName) {
        // 如果还有模型，选择第一个；否则清空
        const newCurrModel = modelConfigs.length > 0 ? (modelConfigs[0].modelId || '') : '';
        config.update('currModel', newCurrModel, vscode.ConfigurationTarget.Global);
    }
    
    // 发送刷新消息
    webview.postMessage({
        message: OP.HICODE_REFRESH_MODELS_B2F_RES,
        data: { type: 'delete', models: modelConfigs }
    });
}

/**
 * 处理获取模型列表消息
 * @param message 消息内容
 * @param webview webview实例
 */
export function handleGetModels(message: any, webview: vscode.Webview): void {
    console.log('Received get models message:', message);
    const config = vscode.workspace.getConfiguration('hicode');
    let modelConfigs: any[] = config.get('modelConfigs') || [];
    
    // 确保所有模型都有新字段的默认值（兼容旧数据）
    modelConfigs = modelConfigs.map((model: any) => ({
        ...model,
        displayName: model.displayName || model.modelName || model.modelId,
        maxContextTokens: model.maxContextTokens !== undefined ? model.maxContextTokens : 4096,
        supportMultimodal: model.supportMultimodal !== undefined ? model.supportMultimodal : false
    }));
    
    // 如果模型配置有更新，保存回去
    const originalConfigs: any[] = Array.isArray(config.get('modelConfigs')) ? config.get('modelConfigs') as any[] : [];
    const needsUpdate = modelConfigs.some((model: any, index: number) => {
        const original = originalConfigs[index];
        return !original ||
            (original.displayName !== model.displayName) ||
            (original.maxContextTokens !== model.maxContextTokens) ||
            (original.supportMultimodal !== model.supportMultimodal);
    });
    
    if (needsUpdate) {
        config.update('modelConfigs', modelConfigs, vscode.ConfigurationTarget.Global);
    }
    
    // 获取当前使用的模型
    let currModel: string = config.get('currModel') || '';
    
    // 如果 currModel 没有值，取模型列表中的第一个模型的 modelId
    if (!currModel && modelConfigs.length > 0) {
        currModel = modelConfigs[0].modelId || '';
        // 更新 vscode 配置中的默认值
        if (currModel) {
            config.update('currModel', currModel, vscode.ConfigurationTarget.Global);
        }
    }
    
    // 发送响应消息，包含所有字段
    webview.postMessage({
        message: OP.HICODE_GET_MODELS_B2F_RES,
        data: {
            currModel,
            modelOptions: modelConfigs
        }
    });
}

/**
 * 处理切换当前模型消息
 * @param message 消息内容
 * @param webview webview实例
 */
export function handleChangeModel(message: any, webview: vscode.Webview): void {
    console.log('Received change model message:', message);
    const { data } = message;
    const config = vscode.workspace.getConfiguration('hicode');
    
    // 获取模型名称，支持 value 字段（前端传递的格式）
    const modelName = data.modelName;
    
    if (modelName) {
        // 更新当前模型配置
        config.update('currModel', modelName, vscode.ConfigurationTarget.Global);
        console.log('Current model changed to:', modelName);
    } else {
        console.warn('Invalid model name in change model message:', data);
    }
}

/**
 * 处理新增产品级规范消息
 * @param message 消息内容
 * @param webview webview实例
 */
export function handleAddSpecification(message: any, webview: vscode.Webview): void {
    console.log('Received add specification message:', message);
    const { data } = message;
    const config = vscode.workspace.getConfiguration('hicode');
    const specifications: any[] | undefined = config.get('specifications');
    // 如果没有id，生成一个
    if (!data.id) {
        data.id = `spec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    let updatedSpecifications: any[];
    if (specifications) {
        specifications.push(data);
        updatedSpecifications = specifications;
        config.update('specifications', specifications, vscode.ConfigurationTarget.Global);
    } else {
        updatedSpecifications = [data];
        config.update('specifications', updatedSpecifications, vscode.ConfigurationTarget.Global);
    }
    // 发送刷新产品级规范列表消息
    webview.postMessage({
        message: OP.HICODE_REFRESH_SPECIFICATIONS_B2F_RES,
        data: { type: 'add', specifications: updatedSpecifications }
    });
}

/**
 * 处理编辑产品级规范消息
 * @param message 消息内容
 * @param webview webview实例
 */
export function handleEditSpecification(message: any, webview: vscode.Webview): void {
    console.log('Received edit specification message:', message);
    const { data } = message;
    const config = vscode.workspace.getConfiguration('hicode');
    const specifications: any[] | undefined = config.get('specifications');
    if (specifications) {
        const index = specifications.findIndex((item: any) => item.id === data.id);
        if (index !== -1) {
            specifications[index] = data;
            config.update('specifications', specifications, vscode.ConfigurationTarget.Global);
            // 发送刷新产品级规范列表消息
            webview.postMessage({
                message: OP.HICODE_REFRESH_SPECIFICATIONS_B2F_RES,
                data: { type: 'edit', specifications }
            });
        }
    }
}

/**
 * 处理删除产品级规范消息
 * @param message 消息内容
 * @param webview webview实例
 */
export function handleDeleteSpecification(message: any, webview: vscode.Webview): void {
    console.log('Received delete specification message:', message);
    const { data } = message;
    const config = vscode.workspace.getConfiguration('hicode');
    const specifications: any[] | undefined = config.get('specifications');
    if (specifications) {
        const index = specifications.findIndex((item: any) => item.id === data.id || item.id === data.name);
        if (index !== -1) {
            specifications.splice(index, 1);
            config.update('specifications', specifications, vscode.ConfigurationTarget.Global);
            // 发送刷新产品级规范列表消息
            webview.postMessage({
                message: OP.HICODE_REFRESH_SPECIFICATIONS_B2F_RES,
                data: { type: 'delete', specifications }
            });
        }
    }
}