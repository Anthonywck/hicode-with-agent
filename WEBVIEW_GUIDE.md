# HiCode Webview 功能指南

## 概述

HiCode 扩展现在支持在 VS Code 的 activity bar 中显示 webview，并实现了插件端和 web 端的双向 postMessage 通讯。

## 功能特性

### 1. Activity Bar 集成
- 在 VS Code 的左侧 activity bar 中添加了 HiCode 图标
- 点击图标可以打开 Chat 面板
- 支持在面板中显示 Vue 应用

### 2. PostMessage 通讯
- **插件端 → Web端**: 通过 `webview.postMessage()` 发送消息
- **Web端 → 插件端**: 通过 `vscode.postMessage()` 发送消息
- 支持多种消息类型和命令

## 文件结构

```
hicode/
├── src/
│   ├── extension.ts                    # 主扩展文件
│   ├── commands/
│   │   ├── index.ts                    # 命令配置和注册
│   │   ├── commandManager.ts           # 命令管理器
│   │   └── examples.ts                 # 命令使用示例
│   └── providers/
│       └── chatWebviewProvider.ts      # Webview 提供者
├── media/
│   └── chatPage/
│       ├── index.html                  # 原始 Vue 编译文件
│       ├── webview.html                # Webview 适配版本
│       ├── vue-example.html            # Vue 示例应用
│       ├── css/                        # 样式文件
│       └── js/                         # JavaScript 文件
└── package.json                        # 扩展配置
```

## 使用方法

### 1. 启动扩展
1. 在 VS Code 中打开项目
2. 按 `F5` 启动调试模式
3. 在新窗口中，Chat 面板会自动显示（默认延迟1秒）
4. 也可以手动点击左侧 activity bar 的 HiCode 图标

### 2. 使用 Chat 功能
- **获取工作区信息**: 点击"获取工作区信息"按钮
- **获取当前文件**: 点击"获取当前文件"按钮
- **获取工作区文件**: 点击"获取工作区文件"按钮
- **发送消息**: 在输入框中输入消息并按回车或点击发送

### 3. 消息通讯示例

#### Web端发送消息到插件端
```javascript
// 在 Vue 应用中
if (window.vscodeAPI) {
    // 获取工作区信息
    window.vscodeAPI.getWorkspaceInfo();
    
    // 执行命令
    window.vscodeAPI.executeCommand('getCurrentFile');
    
    // 显示消息
    window.vscodeAPI.showMessage('Hello from webview!');
}
```

#### 插件端发送消息到Web端
```typescript
// 在 ChatWebviewProvider 中
webview.postMessage({
    command: 'updateData',
    data: {
        extensionName: 'HiCode',
        version: '1.0.0',
        timestamp: new Date().toISOString()
    }
});
```

## 消息类型

### 从 Web端到插件端
- `getWorkspaceInfo`: 获取工作区信息
- `executeCommand`: 执行命令
- `userMessage`: 用户消息
- `webviewReady`: Webview 准备就绪
- `log`: 日志消息

### 从插件端到Web端
- `workspaceInfo`: 工作区信息响应
- `commandResult`: 命令执行结果
- `updateData`: 更新数据

## 自定义开发

### 1. 添加新的命令
在 `src/commands/index.ts` 中添加新的命令配置：

```typescript
{
    command: 'hicode.yourNewCommand',
    title: 'Your New Command',
    category: 'HiCode',
    handler: async (param1?: string, param2?: number) => {
        // 你的命令逻辑
        vscode.window.showInformationMessage(`Executing with params: ${param1}, ${param2}`);
        return { success: true };
    }
}
```

### 2. 动态添加命令
使用命令管理器动态添加命令：

```typescript
import { commandManager } from './commands/commandManager';

// 创建临时命令
const disposable = commandManager.createTemporaryCommand(
    'hicode.dynamic.command',
    'Dynamic Command',
    (param: string) => {
        vscode.window.showInformationMessage(`Dynamic command: ${param}`);
    }
);

// 批量添加命令
const batchCommands = [
    { command: 'cmd1', title: 'Command 1', handler: () => {} },
    { command: 'cmd2', title: 'Command 2', handler: () => {} }
];
commandManager.registerCommands(batchCommands);
```

### 3. 执行命令
使用命令管理器执行命令：

```typescript
// 执行命令
await commandManager.executeCommand('hicode.helloWorld');

// 执行带参数的命令
await commandManager.executeCommand('hicode.createFile', 'test.txt', 'content');
```

### 4. 添加新的消息类型
在 `ChatWebviewProvider` 的消息处理中添加新的 case：

```typescript
case 'yourNewMessage':
    this._handleYourNewMessage(message.data, webviewView.webview);
    return;
```

### 5. 自定义 Vue 应用
修改 `vue-example.html` 或创建新的 Vue 应用，确保：
- 使用 `acquireVsCodeApi()` 获取 VS Code API
- 监听 `message` 事件接收插件消息
- 使用 `vscode.postMessage()` 发送消息到插件

## 故障排除

### 1. Webview 不显示
- 检查 `package.json` 中的 `viewsContainers` 和 `views` 配置
- 确保 `ChatWebviewProvider` 正确注册

### 2. 资源加载失败
- 检查 `media/chatPage` 目录下的文件是否存在
- 确保路径转换正确（绝对路径转 webview URI）

### 3. 消息通讯失败
- 检查 `acquireVsCodeApi()` 是否可用
- 确保消息格式正确
- 查看控制台错误信息

## 扩展功能

### 1. 支持更多文件类型
可以扩展支持其他类型的静态文件，如 React、Angular 等。

### 2. 添加更多命令
可以实现更多 VS Code API 的调用，如：
- 文件操作
- 终端命令
- 扩展管理
- 设置管理

### 3. 持久化存储
使用 VS Code 的 `ExtensionContext.globalState` 或 `ExtensionContext.workspaceState` 实现数据持久化。

## 配置选项

### 自动显示设置
在 VS Code 设置中可以配置以下选项：

- `hicode.autoShowChat`: 是否在VS Code启动时自动显示Chat面板（默认：true）
- `hicode.autoShowDelay`: 自动显示Chat面板的延迟时间，单位毫秒（默认：1000）

### 配置方法
1. 打开 VS Code 设置（Ctrl+,）
2. 搜索 "hicode"
3. 修改相关配置项

## 注意事项

1. **安全性**: Webview 中的脚本运行在受限环境中，某些浏览器 API 可能不可用
2. **性能**: 避免频繁的消息传递，合理使用防抖和节流
3. **兼容性**: 确保 Vue 应用兼容 webview 环境
4. **调试**: 使用 VS Code 的开发者工具调试 webview 内容
5. **自动显示**: 如果不需要自动显示Chat面板，可以在设置中关闭 `hicode.autoShowChat` 