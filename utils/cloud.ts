/**
 * 云数据库工具类
 * 用于多设备数据同步
 */

// 声明全局对象
declare const wx: any;
declare const uni: any;

import { isValidTransition, validateAndTransition } from './ticketStateMachine';
import { TicketStatus } from '../types';
import { executeWithRetry, handleError } from './errorHandler';
import { executeWithMonitoring, sanitizeData } from './performanceSecurity';

// 云数据库集合名称
export const COLLECTIONS = {
  TICKETS: 'tickets',      // 排队票据
  STORES: 'stores',        // 门店信息
  USERS: 'users',          // 用户信息
  SERVICES: 'services',    // 服务配置
  ADMINS: 'admins'         // 管理员信息
};

/**
 * 初始化云开发
 */
export const initCloud = () => {
  // 强制使用微信原生云开发，避免使用uniCloud
  if (typeof wx !== 'undefined' && wx.cloud) {
    // 检查是否已经初始化
    try {
      wx.cloud.database();
      return true;
    } catch (e) {
      // 如果还没有初始化，则进行初始化
      wx.cloud.init({
        env: 'cloud1-5g4jifhm65220ff6', // 云开发环境ID
        traceUser: true
      });
      console.log('[CLOUD] 微信云开发初始化完成');
      return true;
    }
  }
  
  console.log('[CLOUD] 未找到微信云开发环境');
  return false;
};

/**
 * 获取云数据库实例
 */
export const getDB = () => {
  // 确保云开发已初始化
  if (!initCloud()) {
    console.error('[CLOUD] 云开发初始化失败');
    return null;
  }
  
  // 优先使用微信原生云开发
  if (typeof wx !== 'undefined' && wx.cloud) {
    try {
      return wx.cloud.database();
    } catch (e) {
      console.error('[CLOUD] 获取微信云数据库实例失败:', e);
      return null;
    }
  }
  
  return null;
};

/**
 * 获取用户 openid
 */
export const getUserOpenId = async () => {
  return await executeWithMonitoring('获取用户openid', async () => {
    try {
      console.log('[CLOUD] 开始获取登录 code');
      // 登录获取 code
      const loginRes: any = await new Promise((resolve, reject) => {
        uni.login({
          success: (res: any) => {
            console.log('[CLOUD] 获取登录 code 成功:', res.code);
            resolve(res);
          },
          fail: (err: any) => {
            console.error('[CLOUD] 获取登录 code 失败:', err);
            reject(err);
          }
        });
      });
      
      if (loginRes && loginRes.code) {
        console.log('[CLOUD] 开始调用 getUserInfo 云函数');
        // 调用云函数获取 openid
        const cloudRes: any = await wx.cloud.callFunction({
          name: 'getUserInfo',
          data: {
            code: loginRes.code
          }
        });
        
        console.log('[CLOUD] getUserInfo 云函数返回结果:', cloudRes);
        
        if (cloudRes.result && cloudRes.result.success) {
          console.log('[CLOUD] 获取用户 openid 成功:', cloudRes.result.openid);
          return cloudRes.result.openid;
        } else {
          console.error('[CLOUD] 云函数获取 openid 失败:', cloudRes.result?.error);
          // 显示用户友好的错误提示
          uni.showToast({
            title: '获取用户信息失败，请稍后重试',
            icon: 'none'
          });
          return null;
        }
      } else {
        console.error('[CLOUD] 获取登录 code 失败');
        // 显示用户友好的错误提示
        uni.showToast({
          title: '登录失败，请检查网络连接',
          icon: 'none'
        });
        return null;
      }
    } catch (err) {
      console.error('[CLOUD] 获取用户 openid 失败:', err);
      // 特别处理API not found错误
      if (err.errCode === -604100) {
        console.error('[CLOUD] API not found错误，可能是云函数未正确部署或配置问题');
        // 显示用户友好的错误提示
        uni.showToast({
          title: '服务暂时不可用，请稍后重试',
          icon: 'none'
        });
      } else {
        // 显示通用错误提示
        uni.showToast({
          title: '获取用户信息失败，请稍后重试',
          icon: 'none'
        });
      }
      return null;
    }
  }, 'user_openid');
};

/**
 * 添加排队票据到云数据库
 */
export const addTicket = async (ticket: any) => {
  const db = getDB();
  if (!db) return null;
  
  try {
    // 使用重试机制执行添加操作
    const result = await executeWithRetry(async () => {
      // 过滤掉可能存在的敏感字段
      const { _openid, _id, ...filteredTicket } = ticket;
      
      // 计算90天后的过期时间
      const expireAt = new Date();
      expireAt.setDate(expireAt.getDate() + 90);
      
      // 获取当前用户的openid
      const openid = await getUserOpenId();
      
      const res = await db.collection(COLLECTIONS.TICKETS).add({
        data: {
          ...filteredTicket,
          owner: openid || 'unknown', // 设置owner字段
          createTime: db.serverDate(),
          expireAt: db.serverDate({
            offset: 90 * 24 * 60 * 60 * 1000 // 90天后过期
          })
        }
      });
      console.log(`[CLOUD] 票据添加成功，ID: ${res._id}`);
      return res;
    }, '添加排队票据', 3);
    
    return result._id;
  } catch (err) {
    await handleError(err, '添加排队票据');
    return null;
  }
};

/**
 * 更新票据状态
 * 适用于微信云开发的实现方式
 */
export const updateTicketWithTransaction = async (ticketId: string, updates: any, expectedStatus?: string) => {
  const db = getDB();
  if (!db) return { success: false, error: '数据库未初始化' };
  
  // 使用重试机制执行更新操作
  return await executeWithRetry(async () => {
    try {
      // 先查询当前票据状态
      const ticketSnapshot: any = await db.collection(COLLECTIONS.TICKETS).doc(ticketId).get();
      
      // 添加详细的调试日志
      console.log(`[CLOUD] 查询票据结果，ticketId: ${ticketId}`, ticketSnapshot);
      
      // 检查查询结果是否存在
      if (!ticketSnapshot) {
        console.error(`[CLOUD] 票据查询结果为空，ticketId: ${ticketId}`);
        return { success: false, error: '票据查询结果为空' };
      }
      
      // 检查是否有data属性
      if (!ticketSnapshot.hasOwnProperty('data')) {
        console.error(`[CLOUD] 票据查询结果缺少data属性，ticketId: ${ticketId}`, ticketSnapshot);
        return { success: false, error: '票据查询结果格式错误' };
      }
      
      // 对于doc().get()，应该返回一个包含data属性的对象，data是单个记录
      // 但有时也可能返回数组格式，需要兼容处理
      let currentTicket: any = null;
      
      if (Array.isArray(ticketSnapshot.data)) {
        // 如果是数组格式，取第一个元素
        if (ticketSnapshot.data.length === 0) {
          console.error(`[CLOUD] 票据查询结果为空数组，ticketId: ${ticketId}`);
          return { success: false, error: '票据不存在' };
        }
        currentTicket = ticketSnapshot.data[0];
      } else {
        // 如果是对象格式，直接使用
        currentTicket = ticketSnapshot.data;
      }
      
      // 检查currentTicket是否有效
      if (!currentTicket) {
        console.error(`[CLOUD] 票据数据无效，ticketId: ${ticketId}`, currentTicket);
        return { success: false, error: '票据数据无效' };
      }
      
      // 检查是否有status属性
      if (!currentTicket.hasOwnProperty('status')) {
        console.error(`[CLOUD] 票据数据缺少status属性，ticketId: ${ticketId}`, currentTicket);
        return { success: false, error: '票据数据缺少status属性' };
      }
      
      // 检查预期状态（如果有）
      if (expectedStatus && currentTicket.status !== expectedStatus) {
        return { success: false, error: `票据状态不匹配，当前状态: ${currentTicket.status}, 期望状态: ${expectedStatus}` };
      }
      
      // 如果更新包含状态变更，验证状态迁移是否合法
      if (updates.status && currentTicket.status !== updates.status) {
        if (!isValidTransition(currentTicket.status as TicketStatus, updates.status as TicketStatus)) {
          return { success: false, error: `非法的状态迁移: 从 ${currentTicket.status} 到 ${updates.status}` };
        }
      }
      
      // 过滤掉可能存在的敏感字段
      const { _openid, _id, ...filteredUpdates } = updates;
      
      // 更新票据
      await db.collection(COLLECTIONS.TICKETS).doc(ticketId).update({
        data: {
          ...filteredUpdates,
          updateTime: db.serverDate()
        }
      });
      
      console.log(`[CLOUD] 票据更新成功，ID: ${ticketId}`);
      return { success: true };
    } catch (err) {
      console.error('[CLOUD] 更新票据失败', err);
      return { success: false, error: err.message || '更新失败' };
    }
  }, '更新排队票据', 3);
};

/**
 * 获取所有排队中的票据（分页）
 */
export const getWaitingTickets = async (page = 1, pageSize = 20) => {
  return await executeWithMonitoring('获取等待票据', async () => {
    const db = getDB();
    if (!db) return { data: [], totalCount: 0 };
    
    try {
      // 先获取总数
      const countResult = await db.collection(COLLECTIONS.TICKETS)
        .where({
          status: 'waiting'
        })
        .count();
      
      // 获取分页数据
      const res = await db.collection(COLLECTIONS.TICKETS)
        .where({
          status: 'waiting'
        })
        .orderBy('timestamp', 'asc')
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .get();
        
      console.log(`[CLOUD] 成功获取排队列表，共${res.data.length}条记录`);
      return {
        data: res.data,
        totalCount: countResult.total
      };
    } catch (err) {
      console.error('[CLOUD] 获取排队列表失败', err);
      return { data: [], totalCount: 0 };
    }
  }, `waiting_tickets_page_${page}_size_${pageSize}`);
};

/**
 * 获取今日完成的票据（分页）
 */
export const getTodayCompletedTickets = async (page = 1, pageSize = 20) => {
  return await executeWithMonitoring('获取今日完成票据', async () => {
    const db = getDB();
    if (!db) return { data: [], totalCount: 0 };
    
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // 先获取总数
      const countResult = await db.collection(COLLECTIONS.TICKETS)
        .where({
          status: 'completed',
          timestamp: db.command.gte(today.getTime())
        })
        .count();
      
      // 获取分页数据
      const res = await db.collection(COLLECTIONS.TICKETS)
        .where({
          status: 'completed',
          timestamp: db.command.gte(today.getTime())
        })
        .orderBy('completeTime', 'desc')
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .get();
        
      console.log(`[CLOUD] 成功获取今日完成列表，共${res.data.length}条记录`);
      return {
        data: res.data,
        totalCount: countResult.total
      };
    } catch (err) {
      console.error('[CLOUD] 获取今日完成列表失败', err);
      return { data: [], totalCount: 0 };
    }
  }, `today_completed_tickets_page_${page}_size_${pageSize}`);
};

/**
 * 获取半小时内的过号票据（分页）
 */
export const getRecentOverdueTickets = async (page = 1, pageSize = 20) => {
  return await executeWithMonitoring('获取近期过号票据', async () => {
    const db = getDB();
    if (!db) return { data: [], totalCount: 0 };
    
    try {
      // 计算半小时前的时间戳
      const halfHourAgo = Date.now() - 30 * 60 * 1000;
      
      // 先获取总数
      const countResult = await db.collection(COLLECTIONS.TICKETS)
        .where({
          status: db.command.in(['overdue', 'skipped']),
          overdueTime: db.command.gte(halfHourAgo)
        })
        .count();
      
      // 获取分页数据
      const res = await db.collection(COLLECTIONS.TICKETS)
        .where({
          status: db.command.in(['overdue', 'skipped']),
          overdueTime: db.command.gte(halfHourAgo)
        })
        .orderBy('overdueTime', 'desc')
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .get();
        
      console.log(`[CLOUD] 成功获取近期过号列表，共${res.data.length}条记录`);
      return {
        data: res.data,
        totalCount: countResult.total
      };
    } catch (err) {
      console.error('[CLOUD] 获取近期过号列表失败', err);
      return { data: [], totalCount: 0 };
    }
  }, `recent_overdue_tickets_page_${page}_size_${pageSize}`);
};

/**
 * 监听票据变化（实时数据库）
 */
export const watchTickets = (callback: (tickets: any[]) => void) => {
  const db = getDB();
  if (!db) return null;
  
  const watcher = db.collection(COLLECTIONS.TICKETS)
    .where({
      status: db.command.in(['waiting', 'called'])
    })
    .watch({
      onChange: (snapshot: any) => {
        if (snapshot.docs) {
          console.log(`[CLOUD] 监听到票据变化，共${snapshot.docs.length}条记录`);
          callback(snapshot.docs);
        }
      },
      onError: (err: any) => {
        console.error('[CLOUD] 监听票据变化失败', err);
      }
    });
  
  return watcher;
};

/**
 * 删除票据
 */
export const deleteTicket = async (ticketId: string) => {
  const db = getDB();
  if (!db) return false;
  
  try {
    await db.collection(COLLECTIONS.TICKETS).doc(ticketId).remove();
    return true;
  } catch (err) {
    console.error('删除票据失败', err);
    return false;
  }
};

/**
 * 发送微信订阅消息通知
 */
export const sendNotification = async (ticket: any) => {
  // 输入验证
  if (!ticket || !ticket.id || !ticket.userId) {
    console.error('[CLOUD] 发送通知失败：无效的票据数据');
    return { success: false, message: '无效的票据数据' };
  }
  
  // 数据脱敏
  const sanitizedTicket = sanitizeData(ticket, ['userId']);
  console.log('[CLOUD] 发送通知前的数据（已脱敏）:', sanitizedTicket);
  
  // 如果未启用云开发，直接返回成功
  if (!initCloud()) {
    console.log('[CLOUD] 云开发未启用，跳过通知发送');
    return Promise.resolve({ success: true });
  }
  
  return await executeWithMonitoring('发送通知', async () => {
    try {
      // 优先使用微信原生云开发调用云函数
      if (typeof wx !== 'undefined' && wx.cloud) {
        // 调用微信原生云函数发送通知
        const res = await wx.cloud.callFunction({
          name: 'sendNotification',
          data: {
            ticketId: ticket.id,
            userId: ticket.userId,
            ticketNumber: ticket.id,
            serviceName: ticket.serviceName,
            storeName: ticket.storeName,
            templateId: 'YOUR_TEMPLATE_ID_HERE' // 需要在实际使用时替换为真实的模板ID
          }
        });
        
        console.log(`[CLOUD] 通知发送结果，票据ID: ${ticket.id}`, res);
        return res.result;
      }
      
      // 如果没有微信云开发环境，返回失败
      return { success: false, message: '未找到可用的云开发环境' };
    } catch (err) {
      console.error('[CLOUD] 发送通知失败:', err);
      // 返回失败结果而不是抛出异常，避免影响主流程
      return { success: false, message: '通知发送失败' };
    }
  });
};