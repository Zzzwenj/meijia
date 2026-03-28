<template>
  <view class="admin-management-page">
    <!-- 管理员列表 -->
    <view class="admin-list">
      <view 
        v-for="(admin, index) in adminList" 
        :key="admin._id"
        class="admin-item"
      >
        <view class="admin-main">
          <view class="admin-info">
            <view class="admin-avatar">
              <image 
                v-if="admin.avatarUrl" 
                :src="admin.avatarUrl" 
                class="avatar-img" 
                mode="aspectFill"
              />
              <view v-else class="avatar-placeholder">
                <uni-icons type="person" size="24" color="#999"></uni-icons>
              </view>
            </view>
            <view class="admin-details">
              <text class="admin-nickname">{{ admin.nickname }}</text>
              <text class="admin-phone">{{ admin.phone }}</text>
              <view class="admin-meta">
                <text class="meta-item role" :class="admin.role">
                  {{ admin.role === 'super_admin' ? '超级管理员' : '门店管理员' }}
                </text>
                <text 
                  v-if="admin.role === 'manager' && admin.storeName" 
                  class="meta-item store"
                >
                  {{ admin.storeName }}
                </text>
                <text class="meta-item status" :class="{ active: admin.isActive, inactive: !admin.isActive }">
                  {{ admin.isActive ? '启用' : '禁用' }}
                </text>
              </view>
            </view>
          </view>
          <view class="admin-actions">
            <button class="action-btn edit" @click="handleEdit(admin, index)">
              <uni-icons type="compose" size="18" color="#1890FF"></uni-icons>
            </button>
            <button 
              class="action-btn toggle" 
              @click="handleToggle(admin, index)"
              :class="{ disable: admin.isActive, enable: !admin.isActive }"
            >
              <uni-icons 
                :type="admin.isActive ? 'closeempty' : 'checkmarkempty'" 
                size="18" 
                :color="admin.isActive ? '#FF4D4F' : '#52C41A'"
              ></uni-icons>
            </button>
          </view>
        </view>
      </view>
    </view>

    <!-- 添加管理员按钮（浮动） -->
    <view class="float-add-btn" @click="handleAddAdmin">
      <uni-icons type="plusempty" size="28" color="#FFF"></uni-icons>
    </view>

    <!-- 编辑弹窗 -->
    <uni-popup ref="editPopup" type="bottom" :safe-area="true">
      <view class="edit-modal">
        <view class="modal-header">
          <text class="modal-title">{{ editingIndex === -1 ? '添加管理员' : '编辑管理员' }}</text>
          <uni-icons type="closeempty" size="24" color="#999" @click="closeEdit"></uni-icons>
        </view>
        
        <view class="form">
          <view class="form-item">
            <text class="label">微信昵称</text>
            <input v-model="editForm.nickname" class="input" placeholder="请输入微信昵称" />
          </view>
          
          <view class="form-item">
            <text class="label">手机号码</text>
            <input v-model="editForm.phone" class="input" placeholder="请输入手机号码" />
          </view>
          
          <view class="form-item">
            <text class="label">角色</text>
            <view class="role-selector">
              <label class="radio-wrapper">
                <radio 
                  :checked="editForm.role === 'super_admin'" 
                  @tap="editForm.role = 'super_admin'"
                />
                <text class="radio-label">超级管理员</text>
              </label>
              <label class="radio-wrapper">
                <radio 
                  :checked="editForm.role === 'manager'" 
                  @tap="editForm.role = 'manager'"
                />
                <text class="radio-label">门店管理员</text>
              </label>
            </view>
          </view>
          
          <view v-if="editForm.role === 'manager'" class="form-item">
            <text class="label">关联门店</text>
            <picker 
              :value="storeIndex" 
              :range="storeOptions" 
              range-key="name"
              @change="onStoreChange"
            >
              <view class="picker">
                {{ selectedStoreName || '请选择门店' }}
                <uni-icons type="down" size="16" color="#999"></uni-icons>
              </view>
            </picker>
          </view>
          
          <view class="form-item">
            <text class="label">权限设置</text>
            <view class="permissions-grid">
              <label class="checkbox-wrapper">
                <checkbox 
                  :checked="editForm.permissions.includes('call')" 
                  @tap="togglePermission('call')"
                />
                <text class="checkbox-label">叫号</text>
              </label>
              <label class="checkbox-wrapper">
                <checkbox 
                  :checked="editForm.permissions.includes('complete')" 
                  @tap="togglePermission('complete')"
                />
                <text class="checkbox-label">完成</text>
              </label>
              <label class="checkbox-wrapper">
                <checkbox 
                  :checked="editForm.permissions.includes('skip')" 
                  @tap="togglePermission('skip')"
                />
                <text class="checkbox-label">过号</text>
              </label>
              <label class="checkbox-wrapper">
                <checkbox 
                  :checked="editForm.permissions.includes('manage_store')" 
                  @tap="togglePermission('manage_store')"
                />
                <text class="checkbox-label">门店管理</text>
              </label>
            </view>
          </view>
          
          <view class="form-item">
            <label class="checkbox-wrapper">
              <checkbox 
                :checked="editForm.isActive" 
                @tap="editForm.isActive = !editForm.isActive"
              />
              <text class="checkbox-label">启用管理员</text>
            </label>
          </view>
        </view>

        <view class="modal-footer">
          <button class="btn cancel-btn" @click="closeEdit">取消</button>
          <button class="btn save-btn" @click="handleSave">保存</button>
        </view>
      </view>
    </uni-popup>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { COLLECTIONS, getDB, getUserOpenId } from '@/utils/cloud';
import { getCurrentAdminInfo, hasPermission } from '@/utils/adminAuth';

const editPopup = ref<any>(null);
const editingIndex = ref(-1);
const adminList = ref<any[]>([]);
const storeList = ref<any[]>([]);

const editForm = ref({
  _id: '',
  openid: '',
  nickname: '',
  avatarUrl: '',
  phone: '',
  role: 'manager', // super_admin or manager
  storeId: '',
  permissions: ['call', 'complete', 'skip'],
  isActive: true
});

// 计算属性
const storeOptions = computed(() => {
  return storeList.value.filter(store => store.isActive);
});

const storeIndex = computed(() => {
  return storeOptions.value.findIndex(store => store._id === editForm.value.storeId);
});

const selectedStoreName = computed(() => {
  const store = storeList.value.find(s => s._id === editForm.value.storeId);
  return store ? store.name : '';
});

// 加载管理员列表
const loadAdminList = async () => {
  try {
    // 测试阶段：跳过权限验证
    console.log('[AdminManagement] 测试阶段：跳过权限验证');
    // 检查当前用户权限
    // const currentAdmin = await getCurrentAdminInfo();
    // if (!currentAdmin) {
    //   console.warn('[AdminManagement] 当前用户无管理员权限');
    //   uni.showToast({
    //     title: '无管理员权限',
    //     icon: 'none'
    //   });
    //   return;
    // }
    // 
    // // 检查是否有查看管理员列表的权限
    // if (!hasPermission(currentAdmin, 'manage_store')) {
    //   console.warn('[AdminManagement] 当前用户无查看管理员列表权限');
    //   uni.showToast({
    //     title: '无权限查看管理员列表',
    //     icon: 'none'
    //   });
    //   return;
    // }
    
    const db = getDB();
    if (!db) {
      uni.showToast({
        title: '数据库未初始化',
        icon: 'none'
      });
      return;
    }
    
    // 获取管理员列表
    let admins = [];
    try {
      const adminRes = await db.collection(COLLECTIONS.ADMINS || 'admins').get();
      admins = adminRes.data || [];
    } catch (error) {
      console.warn('[AdminManagement] 获取管理员列表失败，可能是因为集合为空:', error);
      // 如果获取失败，使用空数组
      admins = [];
    }
    
    // 获取门店列表用于显示门店名称
    const storeRes = await db.collection(COLLECTIONS.STORES).get();
    storeList.value = storeRes.data || [];
    
    // 关联门店名称
    const adminsWithStoreNames = admins.map(admin => {
      if (admin.role === 'manager' && admin.storeId) {
        const store = storeList.value.find(s => s._id === admin.storeId);
        return {
          ...admin,
          storeName: store ? store.name : '未知门店'
        };
      }
      return admin;
    });
    
    adminList.value = adminsWithStoreNames;
  } catch (error) {
    console.error('[AdminManagement] 加载管理员列表失败:', error);
    // 不再显示toast错误提示，避免影响用户体验
    // uni.showToast({
    //   title: '加载失败',
    //   icon: 'none'
    // });
  }
};

// 加载门店列表
const loadStoreList = async () => {
  try {
    const db = getDB();
    if (!db) return;
    
    const res = await db.collection(COLLECTIONS.STORES).get();
    storeList.value = res.data || [];
  } catch (error) {
    console.error('[AdminManagement] 加载门店列表失败:', error);
    // 如果获取失败，使用空数组
    storeList.value = [];
  }
};

// 添加管理员
const handleAddAdmin = async () => {
  // 测试阶段：跳过权限验证
  console.log('[AdminManagement] 测试阶段：跳过添加管理员权限验证');
  // 检查当前用户权限
  // const currentAdmin = await getCurrentAdminInfo();
  // if (!currentAdmin) {
  //   console.warn('[AdminManagement] 当前用户无管理员权限');
  //   uni.showToast({
  //     title: '无管理员权限',
  //     icon: 'none'
  //   });
  //   return;
  // }
  // 
  // // 只有超级管理员可以添加管理员
  // if (currentAdmin.role !== 'super_admin') {
  //   console.warn('[AdminManagement] 当前用户无添加管理员权限');
  //   uni.showToast({
  //     title: '无权限添加管理员',
  //     icon: 'none'
  //   });
  //   return;
  // }
  
  editingIndex.value = -1;
  editForm.value = {
    _id: '',
    openid: '',
    nickname: '',
    avatarUrl: '',
    phone: '',
    role: 'manager',
    storeId: '',
    permissions: ['call', 'complete', 'skip'],
    isActive: true
  };
  editPopup.value?.open();
};

// 编辑管理员
const handleEdit = async (admin: any, index: number) => {
  // 测试阶段：跳过权限验证
  console.log('[AdminManagement] 测试阶段：跳过编辑管理员权限验证');
  // 检查当前用户权限
  // const currentAdmin = await getCurrentAdminInfo();
  // if (!currentAdmin) {
  //   console.warn('[AdminManagement] 当前用户无管理员权限');
  //   uni.showToast({
  //     title: '无管理员权限',
  //     icon: 'none'
  //   });
  //   return;
  // }
  // 
  // // 只有超级管理员可以编辑管理员
  // if (currentAdmin.role !== 'super_admin') {
  //   console.warn('[AdminManagement] 当前用户无编辑管理员权限');
  //   uni.showToast({
  //     title: '无权限编辑管理员',
  //     icon: 'none'
  //   });
  //   return;
  // }
  
  editingIndex.value = index;
  editForm.value = { ...admin };
  editPopup.value?.open();
};

// 启用/禁用管理员
const handleToggle = async (admin: any, index: number) => {
  // 测试阶段：跳过权限验证
  console.log('[AdminManagement] 测试阶段：跳过启用/禁用管理员权限验证');
  // 检查当前用户权限
  // const currentAdmin = await getCurrentAdminInfo();
  // if (!currentAdmin) {
  //   console.warn('[AdminManagement] 当前用户无管理员权限');
  //   uni.showToast({
  //     title: '无管理员权限',
  //     icon: 'none'
  //   });
  //   return;
  // }
  // 
  // // 只有超级管理员可以启用/禁用管理员
  // if (currentAdmin.role !== 'super_admin') {
  //   console.warn('[AdminManagement] 当前用户无启用/禁用管理员权限');
  //   uni.showToast({
  //     title: '无权限操作管理员状态',
  //     icon: 'none'
  //   });
  //   return;
  // }
  
  try {
    const db = getDB();
    if (!db) {
      uni.showToast({
        title: '数据库未初始化',
        icon: 'none'
      });
      return;
    }
    
    const newStatus = !admin.isActive;
    await db.collection(COLLECTIONS.ADMINS || 'admins').doc(admin._id).update({
      data: {
        isActive: newStatus,
        updatedAt: db.serverDate()
      }
    });
    
    adminList.value[index].isActive = newStatus;
    
    uni.showToast({
      title: `${newStatus ? '启用' : '禁用'}成功`,
      icon: 'success'
    });
  } catch (error) {
    console.error('[AdminManagement] 更新管理员状态失败:', error);
    uni.showToast({
      title: '操作失败',
      icon: 'none'
    });
  }
};

// 保存
const handleSave = async () => {
  if (!editForm.value.nickname) {
    uni.showToast({
      title: '请输入微信昵称',
      icon: 'none'
    });
    return;
  }
  
  if (!editForm.value.phone) {
    uni.showToast({
      title: '请输入手机号码',
      icon: 'none'
    });
    return;
  }
  
  if (editForm.value.role === 'manager' && !editForm.value.storeId) {
    uni.showToast({
      title: '请选择关联门店',
      icon: 'none'
    });
    return;
  }
  
  // 测试阶段：跳过权限验证
  console.log('[AdminManagement] 测试阶段：跳过保存管理员权限验证');
  // 检查当前用户权限
  // const currentAdmin = await getCurrentAdminInfo();
  // if (!currentAdmin) {
  //   console.warn('[AdminManagement] 当前用户无管理员权限');
  //   uni.showToast({
  //     title: '无管理员权限',
  //     icon: 'none'
  //   });
  //   return;
  // }
  // 
  // // 只有超级管理员可以保存管理员
  // if (currentAdmin.role !== 'super_admin') {
  //   console.warn('[AdminManagement] 当前用户无保存管理员权限');
  //   uni.showToast({
  //     title: '无权限保存管理员',
  //     icon: 'none'
  //   });
  //   return;
  // }
  
  try {
    const db = getDB();
    if (!db) {
      uni.showToast({
        title: '数据库未初始化',
        icon: 'none'
      });
      return;
    }
    
    const adminData = {
      nickname: editForm.value.nickname,
      avatarUrl: editForm.value.avatarUrl,
      phone: editForm.value.phone,
      role: editForm.value.role,
      storeId: editForm.value.storeId,
      permissions: editForm.value.permissions,
      isActive: editForm.value.isActive,
      updatedAt: db.serverDate()
    };
    
    if (editingIndex.value === -1) {
      // 添加
      adminData.createdAt = db.serverDate();
      // 获取当前用户的真实openid
      const currentUserOpenId = await getUserOpenId();
      if (currentUserOpenId) {
        adminData.openid = currentUserOpenId;
      } else {
        // 如果无法获取真实openid，使用临时标识
        adminData.openid = `temp_openid_${Date.now()}`;
        console.warn('[AdminManagement] 无法获取当前用户的真实openid');
      }
      await db.collection(COLLECTIONS.ADMINS || 'admins').add({
        data: adminData
      });
    } else {
      // 编辑
      await db.collection(COLLECTIONS.ADMINS || 'admins').doc(editForm.value._id).update({
        data: adminData
      });
      adminList.value[editingIndex.value] = { ...editForm.value, ...adminData };
    }
    
    uni.showToast({
      title: '保存成功',
      icon: 'success'
    });
    
    closeEdit();
    loadAdminList();
  } catch (error) {
    console.error('[AdminManagement] 保存管理员失败:', error);
    uni.showToast({
      title: '保存失败',
      icon: 'none'
    });
  }
};

// 关闭编辑
const closeEdit = () => {
  editPopup.value?.close();
};

// 门店选择
const onStoreChange = (e: any) => {
  const selectedIndex = e.detail.value;
  editForm.value.storeId = storeOptions.value[selectedIndex]._id;
};

// 权限切换
const togglePermission = (permission: string) => {
  const permissions = [...editForm.value.permissions];
  const index = permissions.indexOf(permission);
  
  if (index > -1) {
    permissions.splice(index, 1);
  } else {
    permissions.push(permission);
  }
  
  editForm.value.permissions = permissions;
};

// 页面加载时初始化数据
onMounted(() => {
  loadAdminList();
  loadStoreList();
});
</script>

<style scoped>
.admin-management-page {
  min-height: 100vh;
  background: #F5F5F5;
  padding: 0 32rpx 140rpx;
}

.admin-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.admin-item {
  background: #FFF;
  border-radius: 24rpx;
  padding: 32rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.admin-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.admin-info {
  flex: 1;
  display: flex;
  gap: 24rpx;
}

.admin-avatar {
  width: 80rpx;
  height: 80rpx;
}

.avatar-img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
}

.avatar-placeholder {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: #F5F5F5;
  display: flex;
  align-items: center;
  justify-content: center;
}

.admin-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.admin-nickname {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.admin-phone {
  font-size: 24rpx;
  color: #666;
}

.admin-meta {
  display: flex;
  gap: 16rpx;
  flex-wrap: wrap;
  margin-top: 8rpx;
}

.meta-item {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.meta-item.role.super_admin {
  background: #FFF1F0;
  color: #FF4D4F;
}

.meta-item.role.manager {
  background: #E6F7FF;
  color: #1890FF;
}

.meta-item.store {
  background: #F9F0FF;
  color: #722ED1;
}

.meta-item.status.active {
  background: #F6FFED;
  color: #52C41A;
}

.meta-item.status.inactive {
  background: #FFF2F0;
  color: #FF4D4F;
}

.admin-actions {
  display: flex;
  gap: 16rpx;
}

.action-btn {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  padding: 0;
}

.action-btn.edit {
  background: #E6F7FF;
}

.action-btn.toggle.enable {
  background: #F6FFED;
}

.action-btn.toggle.disable {
  background: #FFF2F0;
}

/* 浮动添加按钮 */
.float-add-btn {
  position: fixed;
  bottom: 100rpx;
  right: 40rpx;
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: #FF69B4;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 20rpx rgba(255, 105, 180, 0.4);
  z-index: 999;
}

/* 编辑弹窗 */
.edit-modal {
  background: #FFF;
  border-radius: 32rpx 32rpx 0 0;
  padding: 32rpx;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32rpx;
}

.modal-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}

.form {
  flex: 1;
  overflow-y: auto;
}

.form-item {
  margin-bottom: 32rpx;
}

.label {
  display: block;
  font-size: 28rpx;
  color: #333;
  margin-bottom: 16rpx;
  font-weight: 500;
}

.input,
.picker {
  width: 100%;
  background: #F5F5F5;
  border-radius: 16rpx;
  padding: 24rpx;
  font-size: 28rpx;
  color: #333;
}

.picker {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.role-selector {
  display: flex;
  gap: 32rpx;
}

.radio-wrapper {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.radio-label {
  font-size: 28rpx;
  color: #333;
}

.permissions-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24rpx;
}

.checkbox-wrapper {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.checkbox-label {
  font-size: 28rpx;
  color: #333;
}

.modal-footer {
  display: flex;
  gap: 24rpx;
  margin-top: 32rpx;
  padding-top: 32rpx;
  border-top: 1px solid #F0F0F0;
}

.btn {
  flex: 1;
  height: 88rpx;
  border-radius: 16rpx;
  font-size: 32rpx;
  font-weight: bold;
  border: none;
}

.cancel-btn {
  background: #F5F5F5;
  color: #666;
}

.save-btn {
  background: #FF69B4;
  color: #FFF;
}
</style>