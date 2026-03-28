import { getDB, getUserOpenId } from './cloud';
import { COLLECTIONS } from './cloud';

/**
 * 管理员操作审计日志工具
 */

// 操作类型枚举
export enum AdminOperationType {
  ADD_ADMIN = 'add_admin',
  UPDATE_ADMIN = 'update_admin',
  TOGGLE_ADMIN_STATUS = 'toggle_admin_status',
  LOGIN = 'login',
  LOGOUT = 'logout'
}

// 审计日志接口
export interface AuditLog {
  _id?: string;
  operatorOpenId: string;
  operatorNickname: string;
  operationType: AdminOperationType;
  targetAdminId?: string;
  targetAdminNickname?: string;
  details: any;
  timestamp: Date;
  ip?: string;
}

/**
 * 记录管理员操作日志
 * @param operationType 操作类型
 * @param details 操作详情
 * @param targetAdminId 目标管理员ID（可选）
 * @param targetAdminNickname 目标管理员昵称（可选）
 */
export const logAdminOperation = async (
  operationType: AdminOperationType,
  details: any,
  targetAdminId?: string,
  targetAdminNickname?: string
): Promise<void> => {
  try {
    const db = getDB();
    if (!db) {
      console.error('[ADMIN_AUDIT] 数据库未初始化，无法记录操作日志');
      return;
    }

    // 获取操作者信息
    const operatorOpenId = await getUserOpenId();
    if (!operatorOpenId) {
      console.error('[ADMIN_AUDIT] 无法获取操作者openid，无法记录操作日志');
      return;
    }

    // 创建审计日志记录
    const auditLog: AuditLog = {
      operatorOpenId,
      operatorNickname: 'Unknown', // 实际项目中应该从用户信息中获取
      operationType,
      targetAdminId,
      targetAdminNickname,
      details,
      timestamp: new Date(),
      // ip: getClientIP() // 实际项目中可以获取客户端IP
    };

    // 保存到数据库
    await db.collection(COLLECTIONS.AUDIT_LOGS).add({
      data: auditLog
    });

    console.log('[ADMIN_AUDIT] 操作日志记录成功:', operationType);
  } catch (error) {
    console.error('[ADMIN_AUDIT] 记录操作日志失败:', error);
  }
};

/**
 * 获取管理员操作日志
 * @param limit 限制返回的记录数
 * @param offset 偏移量
 */
export const getAdminOperationLogs = async (
  limit: number = 50,
  offset: number = 0
): Promise<AuditLog[]> => {
  try {
    const db = getDB();
    if (!db) {
      console.error('[ADMIN_AUDIT] 数据库未初始化，无法获取操作日志');
      return [];
    }

    // 查询审计日志
    const res = await db.collection(COLLECTIONS.AUDIT_LOGS)
      .orderBy('timestamp', 'desc')
      .skip(offset)
      .limit(limit)
      .get();

    return res.data || [];
  } catch (error) {
    console.error('[ADMIN_AUDIT] 获取操作日志失败:', error);
    return [];
  }
};