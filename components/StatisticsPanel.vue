<template>
  <view class="statistics-panel">
    <view class="stats-grid">
      <!-- 当前等待人数 -->
      <view class="stat-card waiting">
        <text class="stat-value">{{ waitingCount }}</text>
        <text class="stat-label">当前等待</text>
      </view>
      
      <!-- 当前服务中人数 -->
      <view class="stat-card serving">
        <text class="stat-value">{{ calledCount }}</text>
        <text class="stat-label">服务中</text>
      </view>
      
      <!-- 今日完成数 -->
      <view class="stat-card completed">
        <text class="stat-value">{{ todayStats.completed }}</text>
        <text class="stat-label">今日完成</text>
      </view>
      
      <!-- 今日过号数 -->
      <view class="stat-card overdue">
        <text class="stat-value">{{ todayStats.overdue }}</text>
        <text class="stat-label">今日过号</text>
      </view>
    </view>
    
    <!-- 实时刷新按钮 -->
    <button class="refresh-btn" @click="refreshStatistics">
      <uni-icons type="refresh" size="16" color="#666"></uni-icons>
      <text>刷新数据</text>
    </button>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { getTodayStatistics, getWaitingCount, getCalledCount } from '@/utils/businessLogic';

// 定义响应式数据
const waitingCount = ref(0);
const calledCount = ref(0);
const todayStats = ref({
  completed: 0,
  cancelled: 0,
  overdue: 0
});

// 刷新统计数据
const refreshStatistics = async () => {
  try {
    // 并行获取统计数据
    const [waiting, called, today] = await Promise.all([
      getWaitingCount(),
      getCalledCount(),
      getTodayStatistics()
    ]);
    
    waitingCount.value = waiting;
    calledCount.value = called;
    todayStats.value = today;
    
    console.log('[STATS] 统计数据刷新完成');
  } catch (error) {
    console.error('[STATS] 刷新统计数据失败:', error);
  }
};

// 组件挂载时加载统计数据
onMounted(() => {
  refreshStatistics();
  
  // 定时刷新统计数据（每5分钟）
  const interval = setInterval(() => {
    refreshStatistics();
  }, 5 * 60 * 1000);
  
  // 组件卸载时清除定时器
  onBeforeUnmount(() => {
    clearInterval(interval);
  });
});
</script>

<style scoped>
.statistics-panel {
  background: #FFF;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 32rpx;
  margin-bottom: 32rpx;
}

.stat-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24rpx;
  border-radius: 16rpx;
  background: #F8F8F8;
}

.stat-card.waiting {
  background: #FFF5F9;
  border: 2rpx solid #FF69B4;
}

.stat-card.serving {
  background: #F5FFF5;
  border: 2rpx solid #52C41A;
}

.stat-card.completed {
  background: #F0F8FF;
  border: 2rpx solid #1890FF;
}

.stat-card.overdue {
  background: #FFF5F5;
  border: 2rpx solid #FF4D4F;
}

.stat-value {
  font-size: 48rpx;
  font-weight: bold;
  margin-bottom: 8rpx;
}

.stat-card.waiting .stat-value {
  color: #FF69B4;
}

.stat-card.serving .stat-value {
  color: #52C41A;
}

.stat-card.completed .stat-value {
  color: #1890FF;
}

.stat-card.overdue .stat-value {
  color: #FF4D4F;
}

.stat-label {
  font-size: 24rpx;
  color: #999;
}

.refresh-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  width: 100%;
  padding: 24rpx;
  border-radius: 16rpx;
  background: #F0F0F0;
  color: #666;
  font-size: 28rpx;
  border: none;
}

.refresh-btn:active {
  background: #E0E0E0;
}
</style>