/**
 * 状态变更日志记录工具
 * 用于记录和追踪所有票据状态变更历史
 */

import { TicketStatus } from '../types';
import { globalStateEventManager } from './stateManager';

/**
 * 状态变更日志条目
 */
export interface StateChangeLogEntry {
  ticketId: string;
  fromState: TicketStatus;
  toState: TicketStatus;
  userId?: string;
  timestamp: number;
  metadata?: Record<string, any>;
}

/**
 * 状态变更日志管理器
 */
class StateChangeLogger {
  private logs: StateChangeLogEntry[] = [];
  private maxLogs: number = 1000; // 最大日志条数

  constructor() {
    // 注册全局状态变更监听器
    globalStateEventManager.addListener(this.handleStateChange.bind(this));
  }

  /**
   * 处理状态变更事件
   * @param context 状态变更上下文
   */
  private handleStateChange(context: any): void {
    const logEntry: StateChangeLogEntry = {
      ticketId: context.ticketId,
      fromState: context.fromState,
      toState: context.toState,
      userId: context.userId,
      timestamp: context.timestamp,
      metadata: context.metadata
    };

    // 添加到日志
    this.logs.push(logEntry);

    // 保持日志条数在限制范围内
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // 输出日志
    console.log(`[STATE_LOG] 票据 ${context.ticketId} 状态变更: ${context.fromState} -> ${context.toState}`, {
      userId: context.userId,
      timestamp: new Date(context.timestamp).toISOString(),
      metadata: context.metadata
    });
  }

  /**
   * 获取指定票据的状态变更历史
   * @param ticketId 票据ID
   * @returns 状态变更历史
   */
  public getTicketHistory(ticketId: string): StateChangeLogEntry[] {
    return this.logs.filter(log => log.ticketId === ticketId);
  }

  /**
   * 获取所有日志
   * @returns 所有状态变更日志
   */
  public getAllLogs(): StateChangeLogEntry[] {
    return [...this.logs];
  }

  /**
   * 清空日志
   */
  public clearLogs(): void {
    this.logs = [];
  }

  /**
   * 获取指定用户的操作历史
   * @param userId 用户ID
   * @returns 用户操作历史
   */
  public getUserHistory(userId: string): StateChangeLogEntry[] {
    return this.logs.filter(log => log.userId === userId);
  }

  /**
   * 导出日志为JSON格式
   * @returns JSON格式的日志数据
   */
  public exportToJson(): string {
    return JSON.stringify(this.logs, null, 2);
  }
}

// 全局状态变更日志管理器实例
export const stateChangeLogger = new StateChangeLogger();

/**
 * 获取状态变更统计信息
 * @returns 状态变更统计信息
 */
export const getStateChangeStats = (): Record<string, number> => {
  const stats: Record<string, number> = {};
  const logs = stateChangeLogger.getAllLogs();
  
  for (const log of logs) {
    const transition = `${log.fromState} -> ${log.toState}`;
    stats[transition] = (stats[transition] || 0) + 1;
  }
  
  return stats;
};

/**
 * 验证状态变更历史的一致性
 * @param ticketId 票据ID
 * @returns 验证结果
 */
export const validateStateHistoryConsistency = (ticketId: string): {consistent: boolean, errors: string[]} => {
  const history = stateChangeLogger.getTicketHistory(ticketId);
  const errors: string[] = [];
  
  if (history.length < 2) {
    return { consistent: true, errors };
  }
  
  // 检查状态链的一致性
  for (let i = 1; i < history.length; i++) {
    const prev = history[i-1];
    const curr = history[i];
    
    if (prev.toState !== curr.fromState) {
      errors.push(`状态链不一致: ${prev.toState} != ${curr.fromState} at index ${i}`);
    }
  }
  
  return {
    consistent: errors.length === 0,
    errors
  };
};