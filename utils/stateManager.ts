/**
 * 状态管理工具
 * 提供严格的状态变更控制和验证机制
 */

import { TicketStatus } from '../types';
import { isValidTransition, validateAndTransition } from './ticketStateMachine';

/**
 * 票据状态管理器
 */
export class TicketStateManager {
  private currentState: TicketStatus;
  private readonly ticketId: string;

  constructor(ticketId: string, initialState: TicketStatus) {
    this.ticketId = ticketId;
    this.currentState = initialState;
  }

  /**
   * 获取当前状态
   * @returns 当前状态
   */
  public getCurrentState(): TicketStatus {
    return this.currentState;
  }

  /**
   * 验证状态迁移是否合法
   * @param newState 目标状态
   * @returns 是否允许迁移
   */
  public canTransitionTo(newState: TicketStatus): boolean {
    return isValidTransition(this.currentState, newState);
  }

  /**
   * 安全地变更状态
   * @param newState 目标状态
   * @throws 如果状态迁移不合法则抛出错误
   */
  public transitionTo(newState: TicketStatus): void {
    // 验证状态迁移是否合法
    validateAndTransition(this.currentState, newState);
    
    // 执行状态变更
    this.currentState = newState;
    
    console.log(`[STATE] 票据 ${this.ticketId} 状态变更: ${this.currentState} -> ${newState}`);
  }

  /**
   * 强制设置状态（仅在特殊情况下使用）
   * @param newState 新状态
   */
  public forceSetState(newState: TicketStatus): void {
    console.warn(`[STATE] 强制设置票据 ${this.ticketId} 状态为: ${newState}`);
    this.currentState = newState;
  }
}

/**
 * 创建票据状态管理器
 * @param ticketId 票据ID
 * @param initialState 初始状态
 * @returns 票据状态管理器实例
 */
export const createTicketStateManager = (ticketId: string, initialState: TicketStatus): TicketStateManager => {
  return new TicketStateManager(ticketId, initialState);
};

/**
 * 验证批量状态变更
 * @param transitions 状态变更列表
 * @returns 验证结果
 */
export const validateBatchTransitions = (transitions: Array<{from: TicketStatus, to: TicketStatus}>): {valid: boolean, errors: string[]} => {
  const errors: string[] = [];
  
  for (const transition of transitions) {
    if (!isValidTransition(transition.from, transition.to)) {
      errors.push(`非法的状态迁移: 从 ${transition.from} 到 ${transition.to}`);
    }
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
};

/**
 * 票据状态变更上下文
 */
export interface TicketStateChangeContext {
  ticketId: string;
  fromState: TicketStatus;
  toState: TicketStatus;
  userId?: string;
  timestamp: number;
  metadata?: Record<string, any>;
}

/**
 * 状态变更监听器
 */
export type StateChangeListener = (context: TicketStateChangeContext) => void;

/**
 * 状态变更事件管理器
 */
export class StateEventManager {
  private listeners: StateChangeListener[] = [];

  /**
   * 添加状态变更监听器
   * @param listener 监听器
   */
  public addListener(listener: StateChangeListener): void {
    this.listeners.push(listener);
  }

  /**
   * 移除状态变更监听器
   * @param listener 监听器
   */
  public removeListener(listener: StateChangeListener): void {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * 触发状态变更事件
   * @param context 状态变更上下文
   */
  public emitStateChange(context: TicketStateChangeContext): void {
    for (const listener of this.listeners) {
      try {
        listener(context);
      } catch (error) {
        console.error('[STATE] 状态变更监听器执行出错:', error);
      }
    }
  }
}

// 全局状态事件管理器实例
export const globalStateEventManager = new StateEventManager();