import * as vscode from 'vscode';
import {
    helloWorldHandler,
    runInTerminalHandler,
    openChatHandler,
    showWorkspaceInfoHandler,
    getCurrentFileHandler,
    createFileHandler,
    searchFilesHandler,
    autoShowChatHandler,
    openHistoryHandler,
    openSettingsHandler,
    newChatHandler
} from './commandHandler';

// 命令处理器类型定义
export type CommandHandler = (...args: any[]) => any | Promise<any>;

// 命令配置接口
export interface CommandConfig {
    command: string;
    title: string;
    category?: string;
    handler: CommandHandler;
    when?: string;
    group?: string;
}

// 命令列表配置
export const commands: CommandConfig[] = [
    {
        command: 'hicode.helloWorld',
        title: 'Hello World',
        category: 'HiCode',
        handler: helloWorldHandler
    },
    {
        command: 'hicode.newChat',
        title: 'New Chat',
        category: 'HiCode',
        handler: newChatHandler
    },
    {
        command: 'hicode.openHistory',
        title: 'Open History',
        category: 'HiCode',
        handler: openHistoryHandler
    },
    {
        command: 'hicode.openSettings',
        title: 'Open Settings',
        category: 'HiCode',
        handler: openSettingsHandler
    },
    {
        command: 'hicode.runInTerminal',
        title: 'Run in Terminal',
        category: 'HiCode',
        handler: runInTerminalHandler
    },
    {
        command: 'hicode.openChat',
        title: 'Open Chat',
        category: 'HiCode',
        handler: openChatHandler
    },
    {
        command: 'hicode.showWorkspaceInfo',
        title: 'Show Workspace Info',
        category: 'HiCode',
        handler: showWorkspaceInfoHandler
    },
    {
        command: 'hicode.getCurrentFile',
        title: 'Get Current File',
        category: 'HiCode',
        handler: getCurrentFileHandler
    },
    {
        command: 'hicode.createFile',
        title: 'Create File',
        category: 'HiCode',
        handler: createFileHandler
    },
    {
        command: 'hicode.searchFiles',
        title: 'Search Files',
        category: 'HiCode',
        handler: searchFilesHandler
    },
    {
        command: 'hicode.autoShowChat',
        title: 'Auto Show Chat',
        category: 'HiCode',
        handler: autoShowChatHandler
    }
];

// 菜单配置
export const menus = [
    {
        command: 'hicode.openChat',
        when: 'view == hicode-chat',
        group: 'navigation'
    },
    {
        command: 'hicode.showWorkspaceInfo',
        when: 'workspaceFolderCount > 0',
        group: '1_modification'
    }
];

// 命令注册函数
export function registerCommands(context: vscode.ExtensionContext): vscode.Disposable[] {
    const disposables: vscode.Disposable[] = [];
    
    // 注册所有命令
    commands.forEach(commandConfig => {
        const disposable = vscode.commands.registerCommand(
            commandConfig.command,
            (...args: any[]) => {
                // 将 context 作为第一个参数传递给处理器
                return commandConfig.handler(context, ...args);
            }
        );
        disposables.push(disposable);
    });
    
    return disposables;
}

// 获取命令配置
export function getCommandConfig(commandId: string): CommandConfig | undefined {
    return commands.find(cmd => cmd.command === commandId);
}

// 获取所有命令
export function getAllCommands(): CommandConfig[] {
    return [...commands];
}

// 动态添加命令
export function addCommand(commandConfig: CommandConfig): void {
    const existingIndex = commands.findIndex(cmd => cmd.command === commandConfig.command);
    if (existingIndex >= 0) {
        commands[existingIndex] = commandConfig;
    } else {
        commands.push(commandConfig);
    }
}

// 移除命令
export function removeCommand(commandId: string): boolean {
    const index = commands.findIndex(cmd => cmd.command === commandId);
    if (index >= 0) {
        commands.splice(index, 1);
        return true;
    }
    return false;
}
