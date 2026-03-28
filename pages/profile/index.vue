<template>
  <view class="profile-page">
    <!-- 用户信息卡片 -->
    <view class="user-card">
      <view class="user-info">
        <button class="avatar-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
          <image :src="userProfile.avatarUrl" class="avatar" mode="aspectFill"></image>
        </button>
        <view class="user-status"></view>
      </view>
      <view class="user-detail">
        <view class="user-header">
          <input 
            class="username-input" 
            :value="userProfile.nickname" 
            @input="onNicknameInput" 
            placeholder="点击输入昵称"
          />
        </view>
        <!-- 添加一个设置指引，帮助用户了解如何设置头像和昵称 -->
        <view class="setting-guide" v-if="isMockUser">
          <text class="guide-text">点击上方头像和昵称框设置真实信息</text>
        </view>
      </view>
    </view>

    <!-- 管理员入口（根据环境显示） -->
    <!-- 正式环境：只有管理员才显示 -->
    <!-- 测试环境：始终显示 -->
    <view v-if="showAdminEntry" class="admin-entry" @click="goToAdmin">
      <view class="entry-left">
        <uni-icons type="gear" size="24" color="#FF69B4"></uni-icons>
        <text class="entry-title">管理后台</text>
      </view>
      <uni-icons type="forward" size="20" color="#999"></uni-icons>
    </view>
    
    <!-- 直接进入管理页面（测试用） -->
    <view class="admin-entry" @click="goToAdminDirect">
      <view class="entry-left">
        <uni-icons type="paperplane" size="24" color="#FF69B4"></uni-icons>
        <text class="entry-title">直接进入管理页面（测试）</text>
      </view>
      <uni-icons type="forward" size="20" color="#999"></uni-icons>
    </view>

    <!-- 历史记录 -->
    <view class="section">
      <view class="section-header">
        <uni-icons type="clock" size="20" color="#999"></uni-icons>
        <text class="section-title">历史记录</text>
      </view>

      <view v-if="history.length === 0" class="empty-history">
        <text class="empty-text">暂无历史订单</text>
      </view>

      <view v-else class="history-list">
        <view 
          v-for="(item, idx) in history" 
          :key="idx"
          class="history-item"
        >
          <view class="history-content">
            <view class="history-header">
              <text class="service-name">{{ item.serviceName }}</text>
              <view class="store-tag">{{ item.storeName }}</view>
            </view>
            <text class="history-time">{{ formatTime(item.timestamp) }}</text>
          </view>
          <view class="history-status" :class="getStatusClass(item.status)">
            {{ getStatusText(item.status) }}
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { useMainStore } from '@/store';
import { unifiedAuthorization } from '@/utils/auth';
import { getCurrentAdminInfo } from '@/utils/adminAuth';
import { formatFriendlyTime } from '@/utils/timeFormat';
import { showLoading, hideLoading, showSuccess, showError } from '@/utils/uiEnhancements';

// 在页面加载时显示设置指引
onMounted(() => {
  // 检查是否为Mock用户，如果是则显示设置指引
  if (isMockUser.value) {
    setTimeout(() => {
      uni.showModal({
        title: '设置真实信息',
        content: '根据微信最新政策，请点击头像设置真实头像，并在昵称输入框中输入您的昵称。',
        showCancel: false,
        confirmText: '知道了'
      });
    }, 1000);
  }
});

const store = useMainStore();

const userProfile = computed(() => store.userProfile);
const history = computed(() => store.history);

// 判断是否为Mock用户
const isMockUser = computed(() => {
  // 检查是否为未授权的Mock用户
  // 真实的微信用户即使昵称包含"微信用户"也不应被视为Mock用户
  const isDefaultNickname = userProfile.value.nickname.includes('微信用户');
  const isDicebearAvatar = userProfile.value.avatarUrl.includes('dicebear.com');
  const isDefaultWechatAvatar = userProfile.value.avatarUrl.includes('thirdwx.qlogo.cn');
  
  // 如果是默认昵称且使用默认头像（包括dicebear或微信默认头像），则认为是Mock用户
  const isMock = isDefaultNickname && (isDicebearAvatar || isDefaultWechatAvatar);
  
  console.log('[PROFILE] 检查是否为Mock用户:', {
    nickname: userProfile.value.nickname,
    avatarUrl: userProfile.value.avatarUrl,
    isDefaultNickname,
    isDicebearAvatar,
    isDefaultWechatAvatar,
    isMock
  });
  return isMock;
});

// 判断是否显示管理入口
// 测试环境始终显示，正式环境只在管理员时显示
const showAdminEntry = computed(() => {
  // 检查是否为测试环境（可以根据需要调整判断条件）
  const isTestEnvironment = process.env.NODE_ENV === 'development' || 
                           window.location.hostname.includes('localhost') ||
                           window.location.hostname.includes('test');
  
  // 如果是测试环境，始终显示管理入口
  if (isTestEnvironment) {
    return true;
  }
      
  // 正式环境基于真实用户身份验证管理员权限
  return store.isAdminUser;
});

const goToAdmin = () => {
  uni.navigateTo({
    url: '/pages/admin/index'
  });
};

// 直接进入管理页面（测试用）
const goToAdminDirect = () => {
  uni.navigateTo({
    url: '/pages/admin/management'
  });
};

const formatTime = (timestamp: number) => {
  return formatFriendlyTime(timestamp);
};

const getStatusText = (status: string) => {
  switch (status) {
    case 'completed':
      return '已完成';
    case 'cancelled':
      return '已取消';
    case 'waiting':
      return '等待中';
    case 'called':
      return '已叫号';
    case 'overdue':
      return '已过号';
    case 'skipped':
      return '已跳过';
    default:
      return status;
  }
};

const getStatusClass = (status: string) => {
  return status;
};

// 处理头像选择事件
const onChooseAvatar = async (e) => {
  console.log('[PROFILE] 用户选择头像:', e.detail);
  const { avatarUrl } = e.detail;
  
  // 更新用户头像
  store.userProfile = {
    ...store.userProfile,
    avatarUrl: avatarUrl
  };
  
  // 保存到云数据库
  await store.saveUserProfile();
  
  uni.showToast({
    title: '头像设置成功',
    icon: 'success'
  });
};

// 处理昵称输入事件
const onNicknameInput = async (e) => {
  console.log('[PROFILE] 用户输入昵称:', e.detail.value);
  const nickname = e.detail.value;
  
  // 更新用户昵称
  store.userProfile = {
    ...store.userProfile,
    nickname: nickname
  };
  
  // 保存到云数据库
  await store.saveUserProfile();
};

// 处理头像点击事件（保持原有逻辑，但不再用于触发授权）
const handleAvatarClick = () => {
  console.log('[PROFILE] 头像被点击');
  // 由于微信政策变更，不再使用此方式触发授权
  console.log('[PROFILE] 根据微信最新政策，用户需要通过chooseAvatar按钮选择头像');
};

// 显示设置引导
const showSettingGuide = () => {
  uni.showModal({
    title: '设置头像和昵称',
    content: '请点击头像设置真实头像，并在昵称输入框中输入您的昵称。',
    showCancel: false,
    confirmText: '知道了'
  });
};

// 设置tabbar选中状态
onShow(() => {
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  if (currentPage && typeof currentPage.getTabBar === 'function') {
    const tabBar = currentPage.getTabBar();
    if (tabBar) {
      tabBar.setActiveIndex('/pages/profile/index');
    }
  }
  
  // 页面显示时重新加载门店数据
  console.log('[PROFILE] 页面显示，重新加载门店数据');
  store.loadStoreData();
  // 页面显示时重新加载历史记录以确保数据同步
  store.loadHistory();
});

let refreshTimer: NodeJS.Timeout | null = null;

// 定义门店数据更新的回调函数
const handleStoreDataUpdated = () => {
  console.log('[PROFILE] 收到门店数据更新事件');
  // 重新加载门店数据
  store.loadStoreData();
  console.log('[PROFILE] 门店数据更新处理完成');
};

onMounted(() => {
  console.log('[Profile] 页面挂载，初始化数据');
  // 页面加载时获取用户信息和历史记录
  store.loadHistory();
  // 加载门店数据
  store.loadStoreData();
  
  // 设置定时刷新，但增加检查避免频繁调用
  refreshTimer = setInterval(() => {
    // 检查页面是否可见，避免在后台时也刷新
    if (document && document.visibilityState === 'visible') {
      store.loadHistory();
    }
  }, 60000); // 每60秒刷新一次，减少频率
  
  console.log('[PROFILE] 添加门店数据更新事件监听器');
  // 监听门店数据更新事件
  uni.$on('storeDataUpdated', handleStoreDataUpdated);
  console.log('[PROFILE] 门店数据更新事件监听器添加完成');
  
  console.log('[Profile] 页面初始化完成');
});

onUnmounted(() => {
  console.log('[PROFILE] 移除门店数据更新事件监听器');
  // 移除事件监听
  uni.$off('storeDataUpdated', handleStoreDataUpdated);
  console.log('[PROFILE] 门店数据更新事件监听器移除完成');
  
  // 清除定时器
  if (refreshTimer) {
    clearInterval(refreshTimer);
  }
});

// 刷新历史记录
const refreshHistory = async () => {
  console.log('[Profile] 开始刷新历史记录');
  showLoading('刷新中...');
  
  try {
    await store.loadHistory();
    console.log('[Profile] 历史记录刷新完成');
    showSuccess('刷新成功');
  } catch (error) {
    console.error('[Profile] 刷新历史记录失败:', error);
    showError('刷新失败');
  } finally {
    hideLoading();
  }
};

</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  background: #F8F8F8;
  padding: 32rpx;
  padding-bottom: 120rpx; /* 为 tabbar 留出空间 */
}

.user-card {
  display: flex;
  align-items: center;
  background: #FFF;
  border-radius: 32rpx;
  padding: 48rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.auth-tip {
  background: linear-gradient(135deg, #FFE5F0 0%, #FFF5F9 100%);
  border-radius: 24rpx;
  padding: 24rpx 32rpx;
  margin-bottom: 32rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
  border: 2rpx dashed #FF69B4;
}

.phone-auth-section {
  background: linear-gradient(135deg, #E6F7FF 0%, #F0F9FF 100%);
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  border: 2rpx dashed #1890FF;
}

.tip-header {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 24rpx;
}

.phone-btn {
  width: 100%;
  height: 80rpx;
  background: linear-gradient(135deg, #1890FF 0%, #40A9FF 100%);
  color: #FFF;
  border-radius: 16rpx;
  font-size: 30rpx;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  border: none;
  box-shadow: 0 4rpx 12rpx rgba(24, 144, 255, 0.3);
}

.tip-text {
  flex: 1;
  font-size: 28rpx;
  color: #FF69B4;
  font-weight: 500;
}

.user-info {
  position: relative;
  margin-right: 32rpx;
}

.avatar {
  width: 128rpx;
  height: 128rpx;
  border-radius: 50%;
  border: 4rpx solid #FFE5F0;
}

.avatar-btn {
  padding: 0;
  margin: 0;
  border: none !important; /* 强制无边框 */
  background: transparent !important; /* 强制透明背景 */
  outline: none;
  /* 移除可能的内阴影和圆角 */
  box-shadow: none !important;
  border-radius: 0;
  /* 确保没有伪元素边框 */
}
.avatar-btn::after {
  border: none !important; /* 微信小程序按钮的边框常由::after伪元素生成 */
}

.username-input {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  background: transparent;
  border: none;
  outline: none;
  width: 100%;
}

.setting-guide {
  margin-top: 20rpx;
}

.guide-text {
  font-size: 24rpx;
  color: #FF69B4;
  background-color: #FFF5F9;
  padding: 10rpx 20rpx;
  border-radius: 20rpx;
  border: 1rpx dashed #FF69B4;
}

.user-status {
  position: absolute;
  bottom: -4rpx;
  right: -4rpx;
  width: 32rpx;
  height: 32rpx;
  background: #52C41A;
  border-radius: 50%;
  border: 4rpx solid #FFF;
}

.user-header {
  width: 100%;
  display: flex;
  align-items: center;
}

.user-detail {
  flex: 1;
}

.user-header {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 12rpx;
}


.admin-entry {
  background: #FFF;
  border-radius: 32rpx;
  padding: 32rpx 48rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.entry-left {
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.entry-title {
  font-size: 30rpx;
  font-weight: 500;
  color: #333;
}

.section {
  background: #FFF;
  border-radius: 32rpx;
  padding: 32rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.section-header {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 32rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.empty-history {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 128rpx 0;
  border: 2rpx dashed #E0E0E0;
  border-radius: 24rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #999;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #F8F8F8;
  border-radius: 24rpx;
  padding: 32rpx;
}

.history-content {
  flex: 1;
}

.history-header {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 12rpx;
}

.service-name {
  font-size: 30rpx;
  font-weight: 500;
  color: #333;
}

.store-tag {
  font-size: 20rpx;
  color: #999;
  background: #F0F0F0;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.history-time {
  font-size: 24rpx;
  color: #999;
}

.history-status {
  font-size: 24rpx;
  padding: 8rpx 24rpx;
  border-radius: 50rpx;
  white-space: nowrap;
}

.history-status.completed {
  background: #F6FFED;
  color: #52C41A;
}

.history-status.cancelled {
  background: #F5F5F5;
  color: #999;
}

.history-status.waiting {
  background: #FFF7E6;
  color: #FAAD14;
}

.history-status.called {
  background: #E6F7FF;
  color: #1890FF;
}
</style>