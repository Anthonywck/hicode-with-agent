/**
 * This file is part of the HiCode project.
 * Copyright (c) 2025 HiCode Team.
 * 用来定义 HiCode 扩展的通用工具函数
 * @module commonUtils
 */
import * as vscode from 'vscode';
import { v4 as uuidV4 } from 'uuid';

/**
 * 生成一个新的 UUID
 * @returns {string} 返回生成的 UUID 字符串
 */
export function getUUID(): string {
    return uuidV4();
}

/**
 * 获取当前打开的文件的语言
 * @returns {string} 返回当前打开的文件的语言
 */
export function getLanguageByOpenEditor(): string {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return 'plaintext';
    }
    const language = editor.document.languageId;
    return language;
}