/**
 * 真实的 gRPC 客户端实现
 * 用于与 hicode_agent 服务通信
 */

import * as grpc from '@grpc/grpc-js';
import { ChatRequest, ChatReply, ChatStreamReply } from './types';

/**
 * gRPC 客户端管理器
 */
export class GrpcClientManager {
  private client: grpc.Client;
  private isConnected: boolean = false;
  private serverUrl: string;

  constructor(serverUrl: string = 'localhost:50051') {
    this.serverUrl = serverUrl;
    this.client = new grpc.Client(
      this.serverUrl,
      grpc.credentials.createInsecure(),
      {
        'grpc.keepalive_time_ms': 30000,
        'grpc.keepalive_timeout_ms': 5000,
        'grpc.keepalive_permit_without_calls': 1,
        'grpc.http2.max_pings_without_data': 0,
        'grpc.http2.min_time_between_pings_ms': 10000,
        'grpc.http2.min_ping_interval_without_data_ms': 300000
      }
    );
  }

  /**
   * 连接到 gRPC 服务器
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const deadline = new Date();
      deadline.setSeconds(deadline.getSeconds() + 5);

      this.client.waitForReady(deadline, (error) => {
        if (error) {
          console.error('❌ 连接 gRPC 服务器失败:', error);
          this.isConnected = false;
          reject(error);
        } else {
          console.log('✅ 成功连接到 gRPC 服务器');
          this.isConnected = true;
          resolve();
        }
      });
    });
  }

  /**
   * 断开连接
   */
  disconnect(): void {
    if (this.client) {
      this.client.close();
      this.isConnected = false;
      console.log('🔌 已断开 gRPC 连接');
    }
  }

  /**
   * 检查连接状态
   */
  isClientConnected(): boolean {
    return this.isConnected;
  }

  /**
   * 发送普通聊天请求
   */
  async sendChatRequest(request: ChatRequest): Promise<ChatReply> {
    if (!this.isConnected) {
      await this.connect();
    }

    return new Promise((resolve, reject) => {
      const metadata = new grpc.Metadata();
      
      this.client.makeUnaryRequest(
        '/agent.AgentService/Chat',
        (arg: ChatRequest) => Buffer.from(JSON.stringify(arg)),
        (buffer: Buffer) => JSON.parse(buffer.toString()) as ChatReply,
        request,
        metadata,
        (error, response) => {
          if (error) {
            console.error('❌ 聊天请求失败:', error);
            reject(error);
          } else {
            console.log('✅ 聊天请求成功:', response);
            resolve(response as ChatReply);
          }
        }
      );
    });
  }

  /**
   * 发送流式聊天请求
   */
  async sendStreamChatRequest(
    request: ChatRequest,
    onChunk: (chunk: string, isEnd: boolean) => void
  ): Promise<void> {
    if (!this.isConnected) {
      await this.connect();
    }

    return new Promise((resolve, reject) => {
      const metadata = new grpc.Metadata();
      const call = this.client.makeServerStreamRequest(
        '/agent.AgentService/ChatStream',
        (arg: ChatRequest) => Buffer.from(JSON.stringify(arg)),
        (buffer: Buffer) => JSON.parse(buffer.toString()) as ChatStreamReply,
        request,
        metadata
      );

      call.on('data', (response: ChatStreamReply) => {
        console.log('📥 收到流式数据:', response);
        onChunk(response.chunk, response.isEnd);
      });

      call.on('error', (error) => {
        console.error('❌ 流式聊天请求失败:', error);
        reject(error);
      });

      call.on('end', () => {
        console.log('✅ 流式聊天请求完成');
        resolve();
      });
    });
  }
}

/**
 * 全局 gRPC 客户端实例
 */
let grpcClientManager: GrpcClientManager | null = null;

/**
 * 获取 gRPC 客户端管理器实例
 */
export function getGrpcClientManager(): GrpcClientManager {
  if (!grpcClientManager) {
    grpcClientManager = new GrpcClientManager();
  }
  return grpcClientManager;
}

/**
 * 初始化 gRPC 客户端
 */
export async function initializeGrpcClient(): Promise<void> {
  const client = getGrpcClientManager();
  await client.connect();
}

/**
 * 关闭 gRPC 客户端
 */
export function closeGrpcClient(): void {
  if (grpcClientManager) {
    grpcClientManager.disconnect();
    grpcClientManager = null;
  }
} 