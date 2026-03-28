<template>
  <view class="management-page">
    <!-- 管理主界面 -->
    <view class="management-content">
      <!-- 自定义 TabBar -->
      <view class="custom-tabbar">
        <view 
          class="tab-item" 
          :class="{ active: activeTab === 'queue' }"
          @click="switchTab('queue')"
        >
          <uni-icons type="personadd" size="24" :color="activeTab === 'queue' ? '#FF69B4' : '#999'"></uni-icons>
          <text class="tab-text" :class="{ active: activeTab === 'queue' }">排队叫号</text>
        </view>
        
        <view 
          class="tab-item" 
          :class="{ active: activeTab === 'service' }"
          @click="switchTab('service')"
        >
          <uni-icons type="compose" size="24" :color="activeTab === 'service' ? '#FF69B4' : '#999'"></uni-icons>
          <text class="tab-text" :class="{ active: activeTab === 'service' }">套餐管理</text>
        </view>
        
        <view 
          class="tab-item" 
          :class="{ active: activeTab === 'store' }"
          @click="switchTab('store')"
        >
          <uni-icons type="shop" size="24" :color="activeTab === 'store' ? '#FF69B4' : '#999'"></uni-icons>
          <text class="tab-text" :class="{ active: activeTab === 'store' }">门店管理</text>
        </view>
        
        <view 
          class="tab-item" 
          :class="{ active: activeTab === 'admin' }"
          @click="switchTab('admin')"
        >
          <uni-icons type="person" size="24" :color="activeTab === 'admin' ? '#FF69B4' : '#999'"></uni-icons>
          <text class="tab-text" :class="{ active: activeTab === 'admin' }">管理员</text>
        </view>
      </view>

      <!-- Tab 内容区域 -->
      <view class="tab-content">
        <!-- 排队叫号页面 -->
        <view v-show="activeTab === 'queue'" class="tab-panel">
          <queue-management></queue-management>
        </view>
        
        <!-- 套餐管理页面 -->
        <view v-show="activeTab === 'service'" class="tab-panel">
          <service-management></service-management>
        </view>
        
        <!-- 门店管理页面 -->
        <view v-show="activeTab === 'store'" class="tab-panel">
          <store-management></store-management>
        </view>
        
        <!-- 管理员管理页面 -->
        <view v-show="activeTab === 'admin'" class="tab-panel">
          <admin-management></admin-management>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useMainStore } from '@/store';
import QueueManagement from './queue-management.vue';
import ServiceManagement from './service-management.vue';
import StoreManagement from './store-management.vue';
import AdminManagement from './admin-management.vue';

// 声明全局对象
declare const wx: any;
declare const uniCloud: any;

const store = useMainStore();
const activeTab = ref('queue'); // 默认显示排队叫号页面

// 切换 Tab
const switchTab = (tab: string) => {
  activeTab.value = tab;
};

onMounted(() => {
  console.log('管理页面挂载');
  // 加载门店数据
  store.loadStoreData();
});
</script>

<style scoped>
.management-page {
  min-height: 100vh;
  background: #F5F5F5;
}

/* 管理主界面 */
.management-content {
  min-height: 100vh;
  padding-bottom: 120rpx;
}

/* 自定义 TabBar */
.management-content {
  min-height: 100vh;
  padding-bottom: 120rpx;
}

/* 自定义 TabBar */
.custom-tabbar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 100rpx;
  background: #FFF;
  display: flex;
  border-top: 1rpx solid #F0F0F0;
  z-index: 999;
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
}

.tab-item.active {
  color: #FF69B4;
}

.tab-text {
  font-size: 24rpx;
  color: #999;
}

.tab-text.active {
  color: #FF69B4;
}

/* Tab 内容区域 */
.tab-content {
  padding: 24rpx;
  padding-top: 35rpx; /* 为顶部标题栏留出空间 */
  padding-bottom: 120rpx;
}

.tab-panel {
  min-height: calc(100vh - 200rpx);
}
</style>