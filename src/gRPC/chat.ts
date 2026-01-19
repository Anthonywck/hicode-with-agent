import { ChatRequest, ChatStreamReply } from './types';
import { getGrpcClientManager } from './grpcClient';
import * as constant from '../utils/constant';
import { GlobalStore } from '../utils/GlobalStore';
import { getUUID, getLanguageByOpenEditor } from '../utils/commonUtils';

/**
 * 使用 gRPC 流式接口获取流式响应
 * @param params - 用户输入的消息参数
 * @param onData - 数据回调函数，用于接收流式数据
 */
export async function fetchStreamResponse(params: any, onData: (text: string) => void) {
  try {
    const client = getGrpcClientManager();
    let convId = GlobalStore.getStore().getStaticValue('convId');
    if (!convId) {
      convId = getUUID();
      GlobalStore.getStore().setStaticValue('convId', convId);
    }
    const language = await getLanguageByOpenEditor();
    const request: ChatRequest = {
      convId: convId || 'vscode-extension-session',
      chatId: params.chatId || 'vscode-extension-session',
      message: params.message || params,
      promptType: params.promptType || 'common',
      language: language || 'plaintext'
    };

    console.log(`📤 发送 gRPC 流式聊天请求 - 消息: ${request.message}, promptType: ${request.promptType}`);
    
    // 使用真实的 gRPC 客户端发送流式请求
    await client.sendStreamChatRequest(request, (chunk: string, isEnd: boolean) => {
      console.log(`📥 收到 gRPC 流式聊天回复 - 回复: ${chunk}`);
      console.log(`📥 收到 gRPC 流式聊天回复 - 是否结束: ${isEnd}`);
      if (isEnd) {
        onData(constant.HICODE_DONE_FLAG);
      } else {
        onData(chunk);
      }
    });
    
    console.log(`📥 gRPC 流式聊天请求完成`);
  } catch (error) {
    console.error('❌ gRPC 流式聊天请求失败:', error);
    throw error;
  }
}

/**
 * 使用 gRPC 普通接口获取响应
 * @param params - 用户输入的消息参数
 * @returns 完整的回复内容
 */
export async function fetchResponse(params: any): Promise<string> {
  try {
    const client = getGrpcClientManager();
    const language = await getLanguageByOpenEditor();
    const request: ChatRequest = {
      convId: params.convId || params.sessionId || 'vscode-extension-session',
      chatId: params.chatId || params.sessionId || 'vscode-extension-session',
      message: params.message || params,
      promptType: params.promptType || 'common',
      language: language || 'plaintext'
    };

    console.log(`📤 发送 gRPC 聊天请求 - 消息: ${request.message}, promptType: ${request.promptType}`);
    
    const response = await client.sendChatRequest(request);
    
    console.log(`📥 收到 gRPC 聊天回复 - 回复: ${response.reply}`);
    
    return response.reply;
  } catch (error) {
    console.error('❌ gRPC 聊天请求失败:', error);
    throw error;
  }
}
