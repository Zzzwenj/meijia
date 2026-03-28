/**
 * 业务逻辑工具类
 * 包含排队系统的核心业务逻辑实现
 */

import { TicketStatus } from '../types';
import { COLLECTIONS, getDB } from './cloud';

/**
 * 计算用户前面的等待人数
 * @param ticketId 票据ID
 * @param timestamp 票据创建时间戳
 * @returns 前面等待的人数
 */
export const calculatePeopleAhead = async (ticketId: string, timestamp: number): Promise<number> => {
  const db = getDB();
  if (!db) return 0;

  try {
    // 查询在当前票据之前创建的等待中的票据数量
    const res = await db.collection(COLLECTIONS.TICKETS)
      .where({
        status: TicketStatus.WAITING,
        timestamp: db.command.lt(timestamp)
      })
      .count();
    
    return res.total;
  } catch (error) {
    console.error('[BUSINESS] 计算等待人数失败:', error);
    return 0;
  }
};

/**
 * 计算预计等待时间
 * @param peopleAhead 前面等待的人数
 * @returns 预计等待时间（分钟）
 */
export const calculateEstimatedWaitTime = (peopleAhead: number): number => {
  // 假设每个客户服务需要20分钟
  return Math.max(0, peopleAhead * 20);
};

/**
 * 检查票据是否过号
 * @param ticket 票据对象
 * @param overdueWarningTime 过号提醒时间（毫秒）
 * @returns 是否过号
 */
export const isTicketOverdue = (ticket: any, overdueWarningTime: number = 5 * 60 * 1000): boolean => {
  // 如果票据已经是过号或跳过状态，直接返回true
  if (ticket.status === TicketStatus.OVERDUE || ticket.status === TicketStatus.SKIPPED) {
    return true;
  }
  
  // 只有等待中的票据才需要检查是否过号
  if (ticket.status !== TicketStatus.WAITING) {
    return false;
  }
  
  const currentTime = Date.now();
  const ticketTime = ticket.timestamp;
  
  // 过号时间应该是：取号时间 + 预计等待时间 + 过号宽限时间
  // 预计等待时间是 ticket.estimatedWaitTime（分钟），需要转换为毫秒
  const estimatedWaitTimeMs = ticket.estimatedWaitTime * 60 * 1000;
  const overdueTime = ticketTime + estimatedWaitTimeMs + overdueWarningTime;
  
  // 如果当前时间已经超过过号时间，则标记为过号
  return currentTime > overdueTime;
};

/**
 * 检查是否需要显示过号提醒
 * @param ticket 票据对象
 * @param overdueWarningTime 过号提醒时间（毫秒）
 * @returns 是否需要显示提醒
 */
export const shouldShowOverdueWarning = (ticket: any, overdueWarningTime: number = 5 * 60 * 1000): boolean => {
  // 只有等待中的票据才需要检查是否需要提醒
  if (ticket.status !== TicketStatus.WAITING) {
    return false;
  }
  
  const currentTime = Date.now();
  const ticketTime = ticket.timestamp;
  
  // 过号时间应该是：取号时间 + 预计等待时间 + 过号宽限时间
  const estimatedWaitTimeMs = ticket.estimatedWaitTime * 60 * 1000;
  const overdueTime = ticketTime + estimatedWaitTimeMs + overdueWarningTime;
  
  // 如果剩余时间小于10分钟且大于5分钟，显示提醒
  const timeUntilOverdue = overdueTime - currentTime;
  
  return timeUntilOverdue <= 10 * 60 * 1000 && timeUntilOverdue > 5 * 60 * 1000;
};

/**
 * 获取今日统计数据
 * @returns 今日统计数据
 */
export const getTodayStatistics = async () => {
  const db = getDB();
  if (!db) return { completed: 0, cancelled: 0, overdue: 0 };

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();
    
    // 获取今日完成的票据数量
    const completedRes = await db.collection(COLLECTIONS.TICKETS)
      .where({
        status: TicketStatus.COMPLETED,
        timestamp: db.command.gte(todayTimestamp)
      })
      .count();
    
    // 获取今日取消的票据数量
    const cancelledRes = await db.collection(COLLECTIONS.TICKETS)
      .where({
        status: TicketStatus.CANCELLED,
        timestamp: db.command.gte(todayTimestamp)
      })
      .count();
    
    // 获取今日过号的票据数量
    const overdueRes = await db.collection(COLLECTIONS.TICKETS)
      .where({
        status: db.command.in([TicketStatus.OVERDUE, TicketStatus.SKIPPED]),
        timestamp: db.command.gte(todayTimestamp)
      })
      .count();
    
    return {
      completed: completedRes.total,
      cancelled: cancelledRes.total,
      overdue: overdueRes.total
    };
  } catch (error) {
    console.error('[BUSINESS] 获取今日统计数据失败:', error);
    return { completed: 0, cancelled: 0, overdue: 0 };
  }
};

/**
 * 获取当前等待中的票据数量
 * @returns 等待中的票据数量
 */
export const getWaitingCount = async (): Promise<number> => {
  const db = getDB();
  if (!db) return 0;

  try {
    const res = await db.collection(COLLECTIONS.TICKETS)
      .where({
        status: TicketStatus.WAITING
      })
      .count();
    
    return res.total;
  } catch (error) {
    console.error('[BUSINESS] 获取等待数量失败:', error);
    return 0;
  }
};

/**
 * 获取当前服务中的票据数量
 * @returns 服务中的票据数量
 */
export const getCalledCount = async (): Promise<number> => {
  const db = getDB();
  if (!db) return 0;

  try {
    const res = await db.collection(COLLECTIONS.TICKETS)
      .where({
        status: TicketStatus.CALLED
      })
      .count();
    
    return res.total;
  } catch (error) {
    console.error('[BUSINESS] 获取服务中数量失败:', error);
    return 0;
  }
};

/**
 * 生成唯一的排队号码
 * @returns 排队号码
 */
export const generateQueueNumber = (): string => {
  // 生成类似 A01, A02, ..., A99 的号码
  const num = Math.floor(Math.random() * 90) + 10;
  return `A${num}`;
};

/**
 * 生成带前缀的唯一排队号码
 * @param prefix 号码前缀
 * @param maxNumber 最大号码
 * @returns 排队号码
 */
export const generatePrefixedQueueNumber = (prefix: string = 'A', maxNumber: number = 99): string => {
  // 生成类似 A01, A02, ..., A99 的号码
  const num = Math.floor(Math.random() * (maxNumber - 9)) + 10; // 保证至少是两位数
  return `${prefix}${num}`;
};

/**
 * 验证票据是否属于指定用户
 * @param ticket 票据对象
 * @param userId 用户ID
 * @returns 是否属于该用户
 */
export const isTicketOwnedByUser = (ticket: any, userId: string): boolean => {
  return ticket.userId === userId;
};

/**
 * 清理过期的票据（超过一定时间的过号/取消/完成票据）
 * @param days 保留天数，默认7天
 */
export const cleanupExpiredTickets = async (days: number = 7) => {
  const db = getDB();
  if (!db) return;

  try {
    const cutoffTime = Date.now() - days * 24 * 60 * 60 * 1000;
    
    // 删除过期的完成/取消/过号票据
    await db.collection(COLLECTIONS.TICKETS)
      .where({
        status: db.command.in([TicketStatus.COMPLETED, TicketStatus.CANCELLED, TicketStatus.OVERDUE, TicketStatus.SKIPPED]),
        timestamp: db.command.lt(cutoffTime)
      })
      .remove();
    
    console.log(`[BUSINESS] 已清理 ${days} 天前的过期票据`);
  } catch (error) {
    console.error('[BUSINESS] 清理过期票据失败:', error);
  }
};