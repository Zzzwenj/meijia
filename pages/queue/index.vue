<template>
  <view class="queue-page">
    <view v-if="!activeTicket" class="empty-state">
      <view class="empty-icon">
        <uni-icons type="wallet" size="80" color="#E0E0E0"></uni-icons>
      </view>
      <text class="empty-title">当前没有排队</text>
      <text class="empty-subtitle">快去首页选择心仪的服务吧</text>
    </view>

    <view v-else class="ticket-container">
      <view class="ticket-card">
        <view class="ticket-header"></view>
        <view class="ticket-content">
          <text class="ticket-label">排队号码</text>
          <text class="ticket-number">{{ activeTicket.id }}</text>
          <view class="store-badge">
            <uni-icons type="location-filled" size="14" color="#999"></uni-icons>
            <text class="store-text">{{ activeTicket.storeName }}</text>
          </view>

          <view class="service-info">
            <text class="service-name">{{ activeTicket.serviceName }}</text>
            <text class="wait-time">
              预计等待时间大约需要: 
              <text class="time-value">{{ formatEstimatedTime(isCalled ? 0 : activeTicket.estimatedWaitTime) }}</text>
            </text>
          </view>

          <!-- 过号状态显示 -->
          <view v-if="isOverdue" class="overdue-alert">
            <text class="overdue-title">号码已过号</text>
            <text class="overdue-subtitle">请重新排队</text>
            <button class="requeue-btn" @click="handleRequeue">重新排队</button>
          </view>

          <view v-else-if="isCalled" class="called-alert">
            <text class="called-title">请前往柜台!</text>
            <text class="called-subtitle">您的号码已被叫到</text>
          </view>

          <view v-else class="queue-status">
            <view class="status-item">
              <text class="status-number">{{ activeTicket.peopleAhead }}</text>
              <text class="status-label">前方人数</text>
            </view>
            <view class="divider"></view>
            <view class="status-item">
              <text class="status-number">等待中</text>
              <text class="status-label">当前状态</text>
            </view>
          </view>

          <!-- 倒计时提醒 -->
          <view v-if="showCountdown" class="countdown-alert">
            <text class="countdown-text">您的号码即将被叫到，请做好准备</text>
          </view>

          <button v-if="!isOverdue" class="cancel-btn" @click="handleCancel">取消排队</button>
        </view>
      </view>
      <text class="tip-text">过号请重新取号，谢谢配合</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app'; // 从 uni-app 导入 onShow
import { useMainStore } from '@/store';
import { TicketStatus } from '@/types';
import { formatEstimatedWaitTime } from '@/utils/timeFormat';
import { showLoading, hideLoading, showSuccess, showError, showModal, showInfo } from '@/utils/uiEnhancements';
// 用户端与管理端数据同步说明：
// 1. 用户端定期从云数据库中加载最新数据
// 2. 当检测到票据状态变化时，更新界面显示
// 3. 用户操作（如取消排队、重新排队）会更新云数据库
// 4. 通过activeTicket响应式变量驱动界面更新

// 声明全局对象
declare const uni: any;

const store = useMainStore();
let timer: number | null = null;
let countdownTimer: number | null = null;

const activeTicket = computed(() => store.activeTicket);
const isCalled = computed(() => activeTicket.value?.status === TicketStatus.CALLED);
const isOverdue = computed(() => activeTicket.value?.status === TicketStatus.OVERDUE || activeTicket.value?.status === TicketStatus.SKIPPED);

// 倒计时相关
const showCountdown = ref(false);
const countdownText = ref('');

// 监听票据状态变化
watch(activeTicket, (newTicket, oldTicket) => {
  // 如果状态从未叫号变为叫号状态，显示提醒
  if (oldTicket && oldTicket.status !== TicketStatus.CALLED && newTicket && newTicket.status === TicketStatus.CALLED) {
    showInfo('您的号码已被叫到，请前往柜台!', 3000);
  }  // 如果状态变为过号或跳过，不显示弹窗提醒，只在界面显示状态
});

// 监听排队进度变化
watch(() => activeTicket.value?.peopleAhead, (newPeopleAhead, oldPeopleAhead) => {
  // 当用户前面的人数变为0时，显示提醒
  if (newPeopleAhead === 0 && activeTicket.value && activeTicket.value.status === TicketStatus.WAITING) {
    showInfo('您前面没人了，请前往柜台准备服务!', 3000);
  }
});

// 启动倒计时
const startCountdown = () => {
  if (activeTicket.value && activeTicket.value.peopleAhead <= 3) {
    showCountdown.value = true;
    
    // 清除之前的倒计时
    if (countdownTimer) {
      clearInterval(countdownTimer);
    }
    
    // 设置新的倒计时（模拟倒计时，实际应根据预计等待时间计算）
    let timeLeft = activeTicket.value.estimatedWaitTime * 60; // 转换为秒
    
    countdownTimer = setInterval(() => {
      if (timeLeft <= 0) {
        clearInterval(countdownTimer!);
        countdownText.value = '即将叫到您的号码';
        return;
      }
      
      timeLeft--;
      const hours = Math.floor(timeLeft / 3600);
      const minutes = Math.floor((timeLeft % 3600) / 60);
      
      // 根据规范优化显示格式
      if (hours > 0) {
        if (minutes > 0) {
          countdownText.value = `${hours}小时${minutes}分钟`;
        } else {
          countdownText.value = `${hours}小时`;
        }
      } else {
        countdownText.value = `${minutes}分钟`;
      }
    }, 1000) as unknown as number;
  } else {
    showCountdown.value = false;
    
    // 清除倒计时
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }
};

const handleCancel = async () => {
  const confirm = await showModal({
    title: '确认取消',
    content: '确定要取消当前排队吗？'
  });
  
  if (confirm) {
    showLoading('正在取消排队...');
    try {
      await store.cancelQueue();
      hideLoading();
      showSuccess('已取消排队');
    } catch (error) {
      hideLoading();
      showError('取消排队失败');
    }
  }
};
const handleRequeue = async () => {
  showLoading('正在重新排队...');
  try {
    // 使用store中的重新排队方法
    // 会生成新的排队号码并更新本地存储
    await store.requeue();
    hideLoading();
    showSuccess('已重新排队');
  } catch (error) {
    hideLoading();
    showError('重新排队失败');
  }
};// 格式化预计等待时间
const formatEstimatedTime = (minutes: number) => {
  // 根据规范优化显示格式
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (remainingMinutes > 0) {
      return `${hours}小时${remainingMinutes}分钟`;
    } else {
      return `${hours}小时`;
    }
  } else {
    return `${minutes}分钟`;
  }
};

// 模拟排队进度更新
// 定期更新排队进度并同步管理端数据
onMounted(() => {
  console.log('[QueuePage] 页面挂载，开始初始化数据');
  // 立即加载最新数据
  store.loadFromStorage();
  
  // 定时更新任务，每10秒刷新一次
  timer = setInterval(async () => {
    // 检查票据状态变化
    if (store.activeTicket) {
      // 无论什么状态都重新加载数据以确保同步
      await store.loadFromStorage();
    } else {
      // 即使没有活动票据也定期刷新，确保数据同步
      await store.loadFromStorage();
    }
    
    // 只有当状态为waiting时才更新进度
    if (store.activeTicket && store.activeTicket.status === TicketStatus.WAITING) {
      await store.updateQueueProgress();
      // 更新倒计时
      startCountdown();
    }
    
    // 定期刷新用户资料和历史记录（每5分钟一次）
    if (Date.now() % (5 * 60 * 1000) < 30000) { // 每5分钟检查一次
      await store.loadHistory();
    }
  }, 10000) as unknown as number;
  
  console.log('[QueuePage] 页面初始化完成');
});

onUnmounted(() => {
  if (timer) {
    clearInterval(timer);
  }
  
  // 清除倒计时
  if (countdownTimer) {
    clearInterval(countdownTimer);
  }
});

// 设置tabbar选中状态
onShow(() => {
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  if (currentPage && typeof currentPage.getTabBar === 'function') {
    const tabBar = currentPage.getTabBar();
    if (tabBar) {
      tabBar.setActiveIndex('/pages/queue/index');
    }
  }
  
  // 页面显示时重新加载数据以确保状态同步
  store.loadFromStorage();
  
  // 更新倒计时
  if (activeTicket.value && activeTicket.value.status === TicketStatus.WAITING) {
    startCountdown();
  }
  
  // 延迟再次加载以确保数据同步
  setTimeout(() => {
    store.loadFromStorage();
  }, 2000);
});

</script>

<style scoped>
.queue-page {
  min-height: 100vh;
  background: #F8F8F8;
  padding: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-bottom: 120rpx; /* 为 tabbar 留出空间 */
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64rpx;
}

.empty-icon {
  width: 160rpx;
  height: 160rpx;
  background: #F5F5F5;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32rpx;
}

.empty-title {
  font-size: 40rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 16rpx;
}

.empty-subtitle {
  font-size: 28rpx;
  color: #999;
}

.ticket-container {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.ticket-card {
  background: #FFF;
  border-radius: 48rpx;
  overflow: hidden;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.1);
  width: 100%;
}

.ticket-header {
  height: 24rpx;
  background: #FF69B4;
}

.ticket-content {
  padding: 64rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.ticket-label {
  font-size: 24rpx;
  color: #999;
  text-transform: uppercase;
  letter-spacing: 4rpx;
  margin-bottom: 16rpx;
}

.ticket-number {
  font-size: 120rpx;
  font-weight: bold;
  color: #FF69B4;
  line-height: 1;
  margin-bottom: 16rpx;
}

.store-badge {
  display: flex;
  align-items: center;
  background: #F5F5F5;
  padding: 8rpx 24rpx;
  border-radius: 50rpx;
  margin-bottom: 48rpx;
}

.store-text {
  font-size: 24rpx;
  color: #999;
  margin-left: 8rpx;
}

.service-info {
  background: #F8F8F8;
  border-radius: 24rpx;
  padding: 32rpx;
  width: 100%;
  margin-bottom: 48rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.service-name {
  font-size: 32rpx;
  font-weight: 500;
  color: #333;
  margin-bottom: 8rpx;
}

.wait-time {
  font-size: 24rpx;
  color: #999;
}

.time-value {
  color: #FF69B4;
  font-weight: bold;
}

.called-alert {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 64rpx;
  animation: pulse 1.5s ease-in-out infinite;
}

.called-title {
  font-size: 40rpx;
  font-weight: bold;
  color: #52C41A;
  margin-bottom: 8rpx;
}

.called-subtitle {
  font-size: 24rpx;
  color: #999;
}

.overdue-alert {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 64rpx;
  background: #FFF5F5;
  border-radius: 24rpx;
  padding: 32rpx;
  width: 100%;
}

.overdue-title {
  font-size: 40rpx;
  font-weight: bold;
  color: #FF4D4F;
  margin-bottom: 8rpx;
}

.overdue-subtitle {
  font-size: 24rpx;
  color: #999;
}

.queue-status {
  display: flex;
  align-items: center;
  gap: 32rpx;
  margin-bottom: 64rpx;
  width: 100%;
}

.status-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.divider {
  width: 2rpx;
  height: 80rpx;
  background: #F0F0F0;
}

.status-number {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 8rpx;
}

.status-label {
  font-size: 24rpx;
  color: #999;
}

.cancel-btn {
  width: 100%;
  padding: 24rpx;
  border-radius: 24rpx;
  border: 4rpx solid #F0F0F0;
  background: transparent;
  color: #999;
  font-size: 28rpx;
  font-weight: 500;
}

.cancel-btn:active {
  border-color: #FFE5E5;
  background: #FFF5F5;
  color: #FF4D4F;
}

.requeue-btn {
  margin-top: 32rpx;
  padding: 16rpx 48rpx;
  border-radius: 50rpx;
  background: #FF69B4;
  color: #FFF;
  font-size: 28rpx;
  border: none;
}

.requeue-btn:active {
  background: #ff5aa7;
}

.tip-text {
  font-size: 24rpx;
  color: #999;
  margin-top: 64rpx;
  text-align: center;
}

.countdown-alert {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 32rpx;
  background: #FFFBE6;
  border-radius: 24rpx;
  padding: 32rpx;
  width: 100%;
  border: 2rpx solid #FFE58F;
}

.countdown-text {
  font-size: 28rpx;
  color: #FFC53D;
  margin-bottom: 16rpx;
  font-weight: 500;
}

.countdown-timer {
  font-size: 36rpx;
  font-weight: bold;
  color: #FF7A45;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}
</style>