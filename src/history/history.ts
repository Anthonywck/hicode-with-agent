/*
 * This file is part of the HiCode project.
 * Copyright (c) 2025 HiCode Team.
 * @Project: e:\workspace\vscode\hicode
 * @File: src\action\index.ts
 * @Author: Kim Win
 * @Description: 历史记录管理及本地存储方案。
 * @Date: 2025-01-01 00:00:00
 * @LastEditors: Kim Win
 */

import path from "path";
import fs from "fs";

/**
 * 获取项目历史记录
 * 1. 获取项目ID，如果打开多个项目，则获取当前打开的工作空间ID
 * 2. 获取历史记录，获取路径process.pwd()目录下的HiCodeHistory目录下的通过当前项目ID（工作空间ID）命名的文件
 * 3. 如果文件不存在，则创建文件
 * 4. 如果文件存在，则读取文件内容
 * 5. 如果文件内容为空，则返回空数组
 * 6. 如果文件内容不为空，则返回文件内容转换的JSON对象
 * @returns 历史记录
 */

export function getHistoriesByProjectId(projectId: string) {
    const historyFilePath = path.join(process.cwd(), 'HiCodeHistory', `${projectId}.json`);
    if (!fs.existsSync(historyFilePath)) {
        return [];
    }
    const history = fs.readFileSync(historyFilePath, 'utf-8');
    if (!history.trim()) {
        return [];
    }
    try {
        return JSON.parse(history);
    } catch (e) {
        // If JSON is invalid, return empty array
        return [];
    }
}
/**
 * 设置项目历史记录
 * @param projectId 项目ID
 * @param history 历史记录
 */
export function setHistoriesByProjectId(projectId: string, history: any) {
}

/**
 * 检查历史记录
 */
export function checkHistories() {
}
/**
 * 添加历史记录
 * @param history 历史记录
 */
export function setHistoryByConvId(convId: string, history: any) {
}
/**
 * 获取会话历史记录
 * @param convId 会话ID
 */
export function getHistoryByConvId(convId: string) {
}

/**
 * 删除历史记录
 * @param id 历史记录ID
 */
export function deleteHistoryByConvId(id: string) {
}