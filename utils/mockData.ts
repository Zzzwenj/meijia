/**
 * Mock数据工具类
 * 用于测试阶段模拟数据，减少对本地存储的依赖
 */

import type { QueueTicket } from '../types';
import { INITIAL_QUEUE_COUNT } from '../constants';

// 模拟的排队票据数据
export const MOCK_TICKETS: QueueTicket[] = [
  {
    id: 'A01',
    serviceName: '经典单色凝胶',
    peopleAhead: 2,
    estimatedWaitTime: 40,
    status: 'waiting',
    timestamp: Date.now() - 300000, // 5分钟前
    storeName: '小花样 (市中心旗舰店)',
    userId: 'user_001'
  },
  {
    id: 'A02',
    serviceName: '日式自然款美睫',
    peopleAhead: 1,
    estimatedWaitTime: 20,
    status: 'waiting',
    timestamp: Date.now() - 600000, // 10分钟前
    storeName: '小花样 (市中心旗舰店)',
    userId: 'user_002'
  },
  {
    id: 'A03',
    serviceName: '极光猫眼系列',
    peopleAhead: 0,
    estimatedWaitTime: 0,
    status: 'called',
    timestamp: Date.now() - 900000, // 15分钟前
    storeName: '小花样 (市中心旗舰店)',
    userId: 'user_003'
  },
  {
    id: 'A04',
    serviceName: '手工法式/渐变',
    peopleAhead: 3,
    estimatedWaitTime: 60,
    status: 'waiting',
    timestamp: Date.now() - 1200000, // 20分钟前
    storeName: '小花样 (市中心旗舰店)',
    userId: 'user_004'
  },
  {
    id: 'A05',
    serviceName: '山茶花浓密款',
    peopleAhead: 0,
    estimatedWaitTime: 0,
    status: 'overdue',
    timestamp: Date.now() - 1800000, // 30分钟前
    storeName: '小花样 (市中心旗舰店)',
    userId: 'user_005',
    overdueTime: Date.now() - 600000 // 10分钟前过号
  }
];

// 模拟的已完成票据数据
export const MOCK_COMPLETED_TICKETS: QueueTicket[] = [
  {
    id: 'A06',
    serviceName: '经典单色凝胶',
    peopleAhead: 0,
    estimatedWaitTime: 0,
    status: 'completed',
    timestamp: Date.now() - 3600000, // 1小时前
    storeName: '小花样 (市中心旗舰店)',
    userId: 'user_006'
  },
  {
    id: 'A07',
    serviceName: '日式自然款美睫',
    peopleAhead: 0,
    estimatedWaitTime: 0,
    status: 'completed',
    timestamp: Date.now() - 7200000, // 2小时前
    storeName: '小花样 (市中心旗舰店)',
    userId: 'user_007'
  }
];

// 模拟的跳过票据数据
export const MOCK_SKIPPED_TICKETS: QueueTicket[] = [
  {
    id: 'A08',
    serviceName: '极光猫眼系列',
    peopleAhead: 1,
    estimatedWaitTime: 20,
    status: 'skipped',
    timestamp: Date.now() - 5400000, // 1.5小时前
    storeName: '小花样 (市中心旗舰店)',
    userId: 'user_008'
  }
];

// 生成随机票据ID
export const generateMockTicketId = (): string => {
  return `A${Math.floor(Math.random() * 90) + 10}`;
};

// 生成新的模拟票据
export const createMockTicket = (serviceName: string, storeName: string): QueueTicket => {
  return {
    id: generateMockTicketId(),
    serviceName,
    peopleAhead: INITIAL_QUEUE_COUNT,
    estimatedWaitTime: INITIAL_QUEUE_COUNT * 20,
    status: 'waiting',
    timestamp: Date.now(),
    storeName,
    userId: `user_${Math.floor(Math.random() * 1000)}`
  };
};

// 模拟API调用延迟
export const mockDelay = (ms: number = 500): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};