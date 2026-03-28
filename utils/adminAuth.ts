import { getDB, getUserOpenId } from './cloud';
import { COLLECTIONS } from './cloud';

/**
 * 管理员权限验证服务
 */

// 管理员权限类型定义
export interface AdminPermission {
  call: boolean;        // 叫号权限
  complete: boolean;    // 完成权限
  skip: boolean;        // 过号权限
  manage_store: boolean; // 门店管理权限
}

// 管理员角色类型
export type AdminRole = 'super_admin' | 'manager';

// 管理员信息接口
export interface AdminInfo {
  _id: string;
  openid: string;
  nickname: string;
  avatarUrl: string;
  phone: string;
  role: AdminRole;
  storeId?: string;
  permissions: string[];
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * 检查用户是否为管理员
 * @param openid 用户openid
 * @returns Promise<AdminInfo | null>
 */
export const checkAdminPermission = async (openid: string): Promise<AdminInfo | null> => {
  // 测试阶段：返回模拟的管理员信息，以便完整测试
  console.log('[ADMIN_AUTH] 测试阶段：返回模拟管理员权限');
  return {
    _id: 'test-admin-id',
    openid: openid,
    nickname: '测试管理员',
    avatarUrl: '',
    phone: '',
    role: 'super_admin',
    permissions: ['call', 'complete', 'skip', 'manage_store'],
    isActive: true
  };
  
  /*
  // 正式环境代码（测试完成后恢复）
  try {
    const db = getDB();
    if (!db) {
      console.error('[ADMIN_AUTH] 数据库未初始化');
      return null;
    }

    // 查询管理员信息
    const adminRes = await db.collection(COLLECTIONS.ADMINS)
      .where({
        openid: openid,
        isActive: true
      })
      .get();

    if (adminRes.data && adminRes.data.length > 0) {
      const adminInfo = adminRes.data[0] as AdminInfo;
      console.log('[ADMIN_AUTH] 管理员权限验证成功:', adminInfo.nickname);
      return adminInfo;
    } else {
      console.log('[ADMIN_AUTH] 用户不是管理员或管理员已被禁用');
      return null;
    }
  } catch (error) {
    console.error('[ADMIN_AUTH] 管理员权限验证失败:', error);
    return null;
  }
  */
};

/**
 * 获取当前用户的管理员信息
 * @returns Promise<AdminInfo | null>
 */
export const getCurrentAdminInfo = async (): Promise<AdminInfo | null> => {
  try {
    console.log('[ADMIN_AUTH] 开始获取当前用户openid');
    // 获取当前用户openid
    const openid = await getUserOpenId();
    console.log('[ADMIN_AUTH] 获取到的openid:', openid);
    if (!openid) {
      console.error('[ADMIN_AUTH] 无法获取用户openid');
      return null;
    }

    console.log('[ADMIN_AUTH] 开始验证管理员权限');
    // 验证管理员权限
    const adminInfo = await checkAdminPermission(openid);
    console.log('[ADMIN_AUTH] 管理员权限验证结果:', adminInfo);
    return adminInfo;
  } catch (error) {
    console.error('[ADMIN_AUTH] 获取当前管理员信息失败:', error);
    return null;
  }
};

/**
 * 检查管理员是否具有特定权限
 * @param adminInfo 管理员信息
 * @param permission 权限名称
 * @returns boolean
 */
export const hasPermission = (adminInfo: AdminInfo, permission: string): boolean => {
  // 超级管理员拥有所有权限
  if (adminInfo.role === 'super_admin') {
    return true;
  }
  
  // 检查是否具有特定权限
  return adminInfo.permissions.includes(permission);
};

/**
 * 检查管理员是否可以管理指定门店
 * @param adminInfo 管理员信息
 * @param storeId 门店ID
 * @returns boolean
 */
export const canManageStore = (adminInfo: AdminInfo, storeId: string): boolean => {
  // 超级管理员可以管理所有门店
  if (adminInfo.role === 'super_admin') {
    return true;
  }
  
  // 门店管理员只能管理关联的门店
  if (adminInfo.role === 'manager' && adminInfo.storeId === storeId) {
    return hasPermission(adminInfo, 'manage_store');
  }
  
  return false;
};

/**
 * 获取管理员可管理的门店列表
 * @param adminInfo 管理员信息
 * @returns string[] 门店ID列表
 */
export const getManagedStoreIds = (adminInfo: AdminInfo): string[] => {
  // 超级管理员可以管理所有门店
  if (adminInfo.role === 'super_admin') {
    return []; // 返回空数组表示可以管理所有门店
  }
  
  // 门店管理员只能管理关联的门店
  if (adminInfo.role === 'manager' && adminInfo.storeId) {
    return [adminInfo.storeId];
  }
  
  return [];
};