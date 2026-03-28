/**
 * 票据状态机
 * 定义票据状态迁移规则，确保状态变更符合业务逻辑
 */

import { TicketStatus } from '../types';
import { stateChangeLogger } from './stateLogger';

// 定义状态迁移规则
// key: 当前状态, value: 允许迁移到的状态列表
const STATE_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  [TicketStatus.WAITING]: [
    TicketStatus.CALLED,     // 叫号
    TicketStatus.CANCELLED,  // 用户取消
    TicketStatus.OVERDUE,    // 过号
    TicketStatus.SKIPPED     // 管理员跳过
  ],
  [TicketStatus.CALLED]: [
    TicketStatus.COMPLETED,  // 服务完成
    TicketStatus.OVERDUE,    // 过号
    TicketStatus.SKIPPED     // 管理员跳过
  ],
  [TicketStatus.COMPLETED]: [],  // 完成状态是终端状态
  [TicketStatus.CANCELLED]: [],  // 取消状态是终端状态
  [TicketStatus.OVERDUE]: [
    TicketStatus.WAITING     // 重新排队
  ],
  [TicketStatus.SKIPPED]: [
    TicketStatus.WAITING     // 重新排队
  ]
};

/**
 * 验证状态迁移是否合法
 * @param from 当前状态
 * @param to 目标状态
 * @returns 是否允许迁移
 */
export const isValidTransition = (from: TicketStatus, to: TicketStatus): boolean => {
  const allowedTransitions = STATE_TRANSITIONS[from] || [];
  const isValid = allowedTransitions.includes(to);
  
  // 记录验证日志
  console.log(`[STATE_MACHINE] 验证状态迁移: ${from} -> ${to} = ${isValid}`);
  
  return isValid;
};

/**
 * 获取允许的状态迁移列表
 * @param from 当前状态
 * @returns 允许迁移到的状态列表
 */
export const getAllowedTransitions = (from: TicketStatus): TicketStatus[] => {
  return STATE_TRANSITIONS[from] || [];
};

/**
 * 票据状态机类
 */
export class TicketStateMachine {
  private currentState: TicketStatus;
  private readonly ticketId: string;

  constructor(ticketId: string, initialState: TicketStatus) {
    this.ticketId = ticketId;
    this.currentState = initialState;
  }

  /**
   * 尝试迁移到新状态
   * @param newState 目标状态
   * @returns 迁移是否成功
   */
  public transitionTo(newState: TicketStatus): boolean {
    if (isValidTransition(this.currentState, newState)) {
      const oldState = this.currentState;
      this.currentState = newState;
      
      // 记录状态变更日志
      console.log(`[STATE_MACHINE] 票据 ${this.ticketId} 状态变更: ${oldState} -> ${newState}`);
      
      return true;
    }
    return false;
  }

  /**
   * 获取当前状态
   * @returns 当前状态
   */
  public getCurrentState(): TicketStatus {
    return this.currentState;
  }

  /**
   * 获取允许的下一状态
   * @returns 允许的状态列表
   */
  public getNextStates(): TicketStatus[] {
    return getAllowedTransitions(this.currentState);
  }

  /**
   * 检查是否处于终端状态
   * @returns 是否为终端状态
   */
  public isTerminal(): boolean {
    return getAllowedTransitions(this.currentState).length === 0;
  }
}

/**
 * 创建票据状态机实例
 * @param ticketId 票据ID
 * @param initialState 初始状态
 * @returns 票据状态机实例
 */
export const createTicketStateMachine = (ticketId: string, initialState: TicketStatus): TicketStateMachine => {
  return new TicketStateMachine(ticketId, initialState);
};

/**
 * 验证并执行状态迁移
 * @param from 当前状态
 * @param to 目标状态
 * @param ticketId 票据ID（可选，用于日志记录）
 * @throws 如果状态迁移不合法则抛出错误
 */
export const validateAndTransition = (from: TicketStatus, to: TicketStatus, ticketId?: string): void => {
  if (!isValidTransition(from, to)) {
    const errorMsg = `非法的状态迁移: 从 ${from} 到 ${to}`;
    console.error(`[STATE_MACHINE] ${errorMsg}`, { ticketId, from, to });
    throw new Error(errorMsg);
  }
  
  // 如果提供了票据ID，记录状态变更
  if (ticketId) {
    console.log(`[STATE_MACHINE] 状态迁移验证通过: ${from} -> ${to} (票据: ${ticketId})`);
  }
};

/**
 * 批量验证状态迁移
 * @param transitions 状态迁移列表
 * @returns 验证结果
 */
export const validateBatchTransitions = (
  transitions: Array<{from: TicketStatus, to: TicketStatus, ticketId?: string}>
): {valid: boolean, errors: string[]} => {
  const errors: string[] = [];
  
  for (const transition of transitions) {
    if (!isValidTransition(transition.from, transition.to)) {
      const errorMsg = `非法的状态迁移: 从 ${transition.from} 到 ${transition.to}`;
      errors.push(errorMsg);
      
      console.error(`[STATE_MACHINE] ${errorMsg}`, { 
        ticketId: transition.ticketId, 
        from: transition.from, 
        to: transition.to 
      });
    }
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
};