/**
 * This file is part of the HiCode project.
 * Copyright (c) 2025 HiCode Team.
 * 定义 HiCode 扩展的消息类型
 * @module messageType
 * @date 2025-01-01
 * @version 1.0.0
 */

// 前端请求，前端发起问答请求
export const HICODE_ASK_QUESTION_F2B_REQ = 'hicode_ask_question_f2b_req';

// 插件端响应，后端响应问答请求
export const HICODE_ASK_QUESTION_B2F_RES = 'hicode_ask_question_b2f_res';

// 控制台日志，控制台日志
export const HICODE_CONSOLE_LOG = 'hicode_console_log';

// 打开历史记录面板消息类型
export const HICODE_OPEN_HISTORY = 'hicode_open_history';

// 插件端请求，新建用户提示词（无针对响应）
export const HICODE_ADD_USER_PROMPT_F2B_REQ = 'hicode_add_user_prompt_f2b_req';

// 插件端请求，编辑用户提示词（无针对响应）
export const HICODE_EDIT_USER_PROMPT_F2B_REQ = 'hicode_edit_user_prompt_f2b_req';

// 插件端请求，删除用户提示词（无针对响应）
export const HICODE_DELETE_USER_PROMPT_F2B_REQ = 'hicode_delete_user_prompt_f2b_req';

// 插件端响应，刷新用户提示词列表(新建、编辑、删除用户提示词后刷新前端用户提示词列表)
export const HICODE_REFRESH_USER_PROMPTS_B2F_RES = 'hicode_refresh_user_prompts_b2f_res';

// 插件端请求，获取设置
export const HICODE_GET_SETTINGS_F2B_REQ = 'hicode_get_settings_f2b_req';

// 插件端响应，获取设置
export const HICODE_GET_SETTINGS_B2F_RES = 'hicode_get_settings_b2f_res';

// 插件端请求，新增模型(无针对响应)
export const HICODE_ADD_MODEL_F2B_REQ = 'hicode_add_model_f2b_req';

// 插件端请求，编辑模型(无针对响应)
export const HICODE_EDIT_MODEL_F2B_REQ = 'hicode_edit_model_f2b_req';

// 插件端请求，删除模型(无针对响应)
export const HICODE_DELETE_MODEL_F2B_REQ = 'hicode_delete_model_f2b_req';

// 插件端响应，模型配置信息（包括新增、编辑、删除）
export const HICODE_REFRESH_MODELS_B2F_RES = 'hicode_refresh_models_b2f_res';

// 插件端请求，获取模型列表
export const HICODE_GET_MODELS_F2B_REQ = 'hicode_get_models_f2b_req';

// 插件端响应，获取模型列表
export const HICODE_GET_MODELS_B2F_RES = 'hicode_get_models_b2f_res';

// 插件端请求，新增产品级规范(无针对响应)
export const HICODE_ADD_SPECIFICATION_F2B_REQ = 'hicode_add_specification_f2b_req';

// 插件端请求，编辑产品级规范(无针对响应)
export const HICODE_EDIT_SPECIFICATION_F2B_REQ = 'hicode_edit_specification_f2b_req';

// 插件端请求，删除产品级规范(无针对响应)
export const HICODE_DELETE_SPECIFICATION_F2B_REQ = 'hicode_delete_specification_f2b_req';

// 插件端响应，刷新产品级规范列表(新增、编辑、删除产品级规范后刷新前端产品级规范列表)
export const HICODE_REFRESH_SPECIFICATIONS_B2F_RES = 'hicode_refresh_specifications_b2f_res';

// 前端请求，切换当前模型
export const HICODE_CHANGE_MODEL_F2B_REQ = 'hicode_change_model_f2b_req';

// 插件端通知，新会话（系统消息）
export const HICODE_NEW_CONVERSATION = 'hicode_new_conversation';