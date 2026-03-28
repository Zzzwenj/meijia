<template>
  <view class="permission-test-page">
    <view class="header">
      <text class="title">管理员权限测试</text>
    </view>
    
    <view class="content">
      <view class="section">
        <text class="section-title">当前用户信息</text>
        <view class="info-item">
          <text class="label">OpenID:</text>
          <text class="value">{{ currentUserOpenId || '未获取' }}</text>
        </view>
        <view class="info-item">
          <text class="label">是否管理员:</text>
          <text class="value">{{ isAdmin ? '是' : '否' }}</text>
        </view>
        <view v-if="adminInfo" class="info-item">
          <text class="label">管理员角色:</text>
          <text class="value">{{ adminInfo.role === 'super_admin' ? '超级管理员' : '门店管理员' }}</text>
        </view>
      </view>
      
      <view class="section">
        <text class="section-title">权限测试</text>
        <view class="test-item">
          <text class="test-name">查看管理员列表</text>
          <button class="test-btn" @click="testViewAdminList">测试</button>
          <text class="test-result" :class="{ success: testResults.viewAdminList, error: testResults.viewAdminList === false }">
            {{ getTestResultText(testResults.viewAdminList) }}
          </text>
        </view>
        
        <view class="test-item">
          <text class="test-name">添加管理员</text>
          <button class="test-btn" @click="testAddAdmin">测试</button>
          <text class="test-result" :class="{ success: testResults.addAdmin, error: testResults.addAdmin === false }">
            {{ getTestResultText(testResults.addAdmin) }}
          </text>
        </view>
        
        <view class="test-item">
          <text class="test-name">编辑管理员</text>
          <button class="test-btn" @click="testEditAdmin">测试</button>
          <text class="test-result" :class="{ success: testResults.editAdmin, error: testResults.editAdmin === false }">
            {{ getTestResultText(testResults.editAdmin) }}
          </text>
        </view>
        
        <view class="test-item">
          <text class="test-name">启用/禁用管理员</text>
          <button class="test-btn" @click="testToggleAdmin">测试</button>
          <text class="test-result" :class="{ success: testResults.toggleAdmin, error: testResults.toggleAdmin === false }">
            {{ getTestResultText(testResults.toggleAdmin) }}
          </text>
        </view>
      </view>
      
      <view class="section">
        <text class="section-title">测试操作</text>
        <button class="action-btn" @click="runAllTests">运行所有测试</button>
        <button class="action-btn secondary" @click="clearTestResults">清空测试结果</button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getDB, getUserOpenId } from '@/utils/cloud';
import { getCurrentAdminInfo, hasPermission } from '@/utils/adminAuth';
import { COLLECTIONS } from '@/utils/cloud';

const currentUserOpenId = ref<string>('');
const isAdmin = ref<boolean>(false);
const adminInfo = ref<any>(null);

// 测试结果
const testResults = ref({
  viewAdminList: null as boolean | null,
  addAdmin: null as boolean | null,
  editAdmin: null as boolean | null,
  toggleAdmin: null as boolean | null
});

// 获取当前用户信息
const getCurrentUserInfo = async () => {
  try {
    const openid = await getUserOpenId();
    if (openid) {
      currentUserOpenId.value = openid;
      
      const adminInfoResult = await getCurrentAdminInfo();
      if (adminInfoResult) {
        isAdmin.value = true;
        adminInfo.value = adminInfoResult;
      } else {
        isAdmin.value = false;
        adminInfo.value = null;
      }
    }
  } catch (error) {
    console.error('[PermissionTest] 获取当前用户信息失败:', error);
  }
};

// 测试查看管理员列表权限
const testViewAdminList = async () => {
  try {
    const db = getDB();
    if (!db) {
      testResults.value.viewAdminList = false;
      return;
    }
    
    // 尝试获取管理员列表
    const adminRes = await db.collection(COLLECTIONS.ADMINS).get();
    testResults.value.viewAdminList = adminRes.data && adminRes.data.length >= 0;
  } catch (error) {
    console.error('[PermissionTest] 测试查看管理员列表权限失败:', error);
    testResults.value.viewAdminList = false;
  }
};

// 测试添加管理员权限
const testAddAdmin = async () => {
  try {
    if (!adminInfo.value) {
      testResults.value.addAdmin = false;
      return;
    }
    
    // 只有超级管理员可以添加管理员
    if (adminInfo.value.role !== 'super_admin') {
      testResults.value.addAdmin = false;
      return;
    }
    
    testResults.value.addAdmin = true;
  } catch (error) {
    console.error('[PermissionTest] 测试添加管理员权限失败:', error);
    testResults.value.addAdmin = false;
  }
};

// 测试编辑管理员权限
const testEditAdmin = async () => {
  try {
    if (!adminInfo.value) {
      testResults.value.editAdmin = false;
      return;
    }
    
    // 只有超级管理员可以编辑管理员
    if (adminInfo.value.role !== 'super_admin') {
      testResults.value.editAdmin = false;
      return;
    }
    
    testResults.value.editAdmin = true;
  } catch (error) {
    console.error('[PermissionTest] 测试编辑管理员权限失败:', error);
    testResults.value.editAdmin = false;
  }
};

// 测试启用/禁用管理员权限
const testToggleAdmin = async () => {
  try {
    if (!adminInfo.value) {
      testResults.value.toggleAdmin = false;
      return;
    }
    
    // 只有超级管理员可以启用/禁用管理员
    if (adminInfo.value.role !== 'super_admin') {
      testResults.value.toggleAdmin = false;
      return;
    }
    
    testResults.value.toggleAdmin = true;
  } catch (error) {
    console.error('[PermissionTest] 测试启用/禁用管理员权限失败:', error);
    testResults.value.toggleAdmin = false;
  }
};

// 运行所有测试
const runAllTests = async () => {
  await testViewAdminList();
  await testAddAdmin();
  await testEditAdmin();
  await testToggleAdmin();
};

// 清空测试结果
const clearTestResults = () => {
  testResults.value = {
    viewAdminList: null,
    addAdmin: null,
    editAdmin: null,
    toggleAdmin: null
  };
};

// 获取测试结果文本
const getTestResultText = (result: boolean | null) => {
  if (result === null) return '未测试';
  return result ? '通过' : '失败';
};

// 页面加载时获取用户信息
onMounted(() => {
  getCurrentUserInfo();
});
</script>

<style scoped>
.permission-test-page {
  min-height: 100vh;
  background: #F5F5F5;
  padding: 32rpx;
}

.header {
  background: #FFF;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}

.section {
  background: #FFF;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 24rpx;
  display: block;
}

.info-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16rpx;
  padding-bottom: 16rpx;
  border-bottom: 1rpx solid #F0F0F0;
}

.label {
  font-size: 28rpx;
  color: #666;
}

.value {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}

.test-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #F0F0F0;
}

.test-item:last-child {
  border-bottom: none;
}

.test-name {
  font-size: 28rpx;
  color: #333;
  flex: 1;
}

.test-btn {
  background: #FF69B4;
  color: #FFF;
  border: none;
  border-radius: 16rpx;
  padding: 16rpx 24rpx;
  font-size: 24rpx;
  margin: 0 24rpx;
}

.test-result {
  font-size: 28rpx;
  font-weight: 500;
  min-width: 120rpx;
  text-align: right;
}

.test-result.success {
  color: #52C41A;
}

.test-result.error {
  color: #FF4D4F;
}

.action-btn {
  background: #FF69B4;
  color: #FFF;
  border: none;
  border-radius: 16rpx;
  padding: 24rpx;
  font-size: 32rpx;
  font-weight: bold;
  margin-bottom: 24rpx;
  width: 100%;
}

.action-btn.secondary {
  background: #F5F5F5;
  color: #666;
}
</style>