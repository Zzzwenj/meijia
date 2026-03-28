<template>
  <view class="store-management-page">
    <!-- 门店列表 -->
    <view class="store-list">
      <view 
        v-for="(store, index) in storeList" 
        :key="store._id"
        class="store-item"
      >
        <view class="store-main">
          <view class="store-info">
            <text class="store-name">{{ store.name }}</text>
            <text class="store-address">{{ store.address }}</text>
            <view class="store-meta">
              <!-- 已移除地理位置信息显示 -->
              <text class="meta-item status" :class="{ active: store.isActive, inactive: !store.isActive }">
                {{ store.isActive ? '启用' : '禁用' }}
              </text>
            </view>
          </view>
          <view class="store-actions">
            <button class="action-btn edit" @click="handleEdit(store, index)">
              <uni-icons type="compose" size="18" color="#1890FF"></uni-icons>
            </button>
            <button 
              class="action-btn toggle" 
              @click="handleToggle(store, index)"
              :class="{ disable: store.isActive, enable: !store.isActive }"
            >
              <uni-icons 
                :type="store.isActive ? 'closeempty' : 'checkmarkempty'" 
                size="18" 
                :color="store.isActive ? '#FF4D4F' : '#52C41A'"
              ></uni-icons>
            </button>
          </view>
        </view>
      </view>
    </view>

    <!-- 添加门店按钮（浮动） -->
    <view class="float-add-btn" @click="handleAddStore">
      <uni-icons type="plusempty" size="28" color="#FFF"></uni-icons>
    </view>

    <!-- 编辑弹窗 -->
    <uni-popup ref="editPopup" type="bottom" :safe-area="true">
      <view class="edit-modal">
        <view class="modal-header">
          <text class="modal-title">{{ editingIndex === -1 ? '添加门店' : '编辑门店' }}</text>
          <uni-icons type="closeempty" size="24" color="#999" @click="closeEdit"></uni-icons>
        </view>
        
        <view class="form">
          <view class="form-item">
            <text class="label">门店名称</text>
            <input v-model="editForm.name" class="input" placeholder="请输入门店名称" />
          </view>
          
          <view class="form-item">
            <text class="label">门店地址</text>
            <input v-model="editForm.address" class="input" placeholder="请输入门店地址" />
          </view>
          
          <view class="form-item">
            <text class="label">联系电话</text>
            <input v-model="editForm.phone" class="input" placeholder="请输入联系电话" />
          </view>
          
          <view class="form-item">
            <text class="label">营业时间</text>
            <input v-model="editForm.businessHours" class="input" placeholder="例如: 9:00-21:00" />
          </view>
          
          <!-- 已移除地理位置输入字段 -->
          
          <view class="form-item">
            <label class="checkbox-wrapper">
              <checkbox 
                :checked="editForm.isActive" 
                @tap="editForm.isActive = !editForm.isActive"
              />
              <text class="checkbox-label">启用门店</text>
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
import { ref, onMounted } from 'vue';
import { COLLECTIONS, getDB } from '@/utils/cloud';

const editPopup = ref<any>(null);
const editingIndex = ref(-1);
const storeList = ref<any[]>([]);

const editForm = ref({
  _id: '',
  name: '',
  address: '',
  phone: '',
  businessHours: '',
  // latitude: 0,  // 已移除地理位置功能
  // longitude: 0, // 已移除地理位置功能
  isActive: true
});

// 加载门店列表
const loadStoreList = async () => {
  try {
    console.log('[StoreManagement] 开始加载门店列表');
    const db = getDB();
    if (!db) {
      uni.showToast({
        title: '数据库未初始化',
        icon: 'none'
      });
      return;
    }
    
    const res = await db.collection(COLLECTIONS.STORES).get();
    console.log('[StoreManagement] 从数据库获取门店数据:', res.data?.length || 0, '条记录');
    storeList.value = res.data || [];
    console.log('[StoreManagement] 门店列表加载完成，总数量:', storeList.value.length);
  } catch (error) {
    console.error('[StoreManagement] 加载门店列表失败:', error);
    uni.showToast({
      title: '加载失败',
      icon: 'none'
    });
  }
};

// 添加门店
const handleAddStore = () => {
  editingIndex.value = -1;
  editForm.value = {
    _id: '',
    name: '',
    address: '',
    phone: '',
    businessHours: '',
    // latitude: 0,  // 已移除地理位置功能
    // longitude: 0, // 已移除地理位置功能
    isActive: true
  };
  editPopup.value?.open();
};

// 编辑门店
const handleEdit = (store: any, index: number) => {
  editingIndex.value = index;
  editForm.value = { ...store };
  editPopup.value?.open();
};

// 启用/禁用门店
const handleToggle = async (store: any, index: number) => {
  try {
    const db = getDB();
    if (!db) {
      uni.showToast({
        title: '数据库未初始化',
        icon: 'none'
      });
      return;
    }
    
    const newStatus = !store.isActive;
    await db.collection(COLLECTIONS.STORES).doc(store._id).update({
      data: {
        isActive: newStatus,
        updatedAt: db.serverDate()
      }
    });
    
    storeList.value[index].isActive = newStatus;
    
    uni.showToast({
      title: `${newStatus ? '启用' : '禁用'}成功`,
      icon: 'success'
    });
    
    // 通知其他组件更新门店数据
    console.log('[StoreManagement] 发送门店数据更新事件 (状态切换)');
    uni.$emit('storeDataUpdated');
    console.log('[StoreManagement] 门店数据更新事件发送完成 (状态切换)');
  } catch (error) {
    console.error('[StoreManagement] 更新门店状态失败:', error);
    uni.showToast({
      title: '操作失败',
      icon: 'none'
    });
  }
};

// 保存
const handleSave = async () => {
  console.log('[StoreManagement] 开始保存门店:', editForm.value);
  if (!editForm.value.name) {
    uni.showToast({
      title: '请输入门店名称',
      icon: 'none'
    });
    return;
  }
  
  if (!editForm.value.address) {
    uni.showToast({
      title: '请输入门店地址',
      icon: 'none'
    });
    return;
  }
  
  if (editForm.value.latitude === 0 || editForm.value.longitude === 0) {
    uni.showToast({
      title: '请输入正确的经纬度',
      icon: 'none'
    });
    return;
  }
  
  try {
    const db = getDB();
    if (!db) {
      uni.showToast({
        title: '数据库未初始化',
        icon: 'none'
      });
      return;
    }
    
    const storeData = {
      name: editForm.value.name,
      address: editForm.value.address,
      phone: editForm.value.phone,
      businessHours: editForm.value.businessHours,
      latitude: editForm.value.latitude,
      longitude: editForm.value.longitude,
      isActive: editForm.value.isActive,
      updatedAt: db.serverDate()
    };
    console.log('[StoreManagement] 准备保存的门店数据:', storeData);
    
    if (editingIndex.value === -1) {
      // 添加
      console.log('[StoreManagement] 新增门店');
      storeData.createdAt = db.serverDate();
      await db.collection(COLLECTIONS.STORES).add({
        data: storeData
      });
    } else {
      // 编辑
      console.log('[StoreManagement] 更新现有门店:', editForm.value._id);
      await db.collection(COLLECTIONS.STORES).doc(editForm.value._id).update({
        data: storeData
      });
      storeList.value[editingIndex.value] = { ...editForm.value, ...storeData };
    }
    
    uni.showToast({
      title: '保存成功',
      icon: 'success'
    });
    
    closeEdit();
    console.log('[StoreManagement] 重新加载门店列表');
    await loadStoreList();
    
    // 通知其他组件更新门店数据
    console.log('[StoreManagement] 发送门店数据更新事件');
    uni.$emit('storeDataUpdated');
    console.log('[StoreManagement] 门店数据更新事件发送完成');
  } catch (error) {
    console.error('[StoreManagement] 保存门店失败:', error);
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

// 页面加载时初始化数据
onMounted(() => {
  loadStoreList();
});
</script>

<style scoped>
.store-management-page {
  min-height: 100vh;
  background: #F5F5F5;
  padding: 0 32rpx 140rpx;
}

.store-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.store-item {
  background: #FFF;
  border-radius: 24rpx;
  padding: 32rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.store-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.store-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.store-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.store-address {
  font-size: 24rpx;
  color: #666;
  line-height: 1.6;
}

.store-meta {
  display: flex;
  gap: 24rpx;
  margin-top: 8rpx;
}

.meta-item {
  font-size: 24rpx;
  color: #999;
  padding: 4rpx 16rpx;
  background: #F5F5F5;
  border-radius: 8rpx;
}

.meta-item.status.active {
  background: #F6FFED;
  color: #52C41A;
}

.meta-item.status.inactive {
  background: #FFF2F0;
  color: #FF4D4F;
}

.store-actions {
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

.form-item.double {
  display: flex;
  gap: 24rpx;
}

.form-item-half {
  flex: 1;
}

.label {
  display: block;
  font-size: 28rpx;
  color: #333;
  margin-bottom: 16rpx;
  font-weight: 500;
}

.input {
  width: 100%;
  background: #F5F5F5;
  border-radius: 16rpx;
  padding: 24rpx;
  font-size: 28rpx;
  color: #333;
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