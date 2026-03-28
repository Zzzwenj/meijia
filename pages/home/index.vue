<template>
  <view class="home-page">
    <!-- 顶部门店选择器 -->
    <view class="top-bar">
      <view class="store-selector" @click="openStoreModal">
        <uni-icons type="location-filled" size="18" color="#FF69B4"></uni-icons>
        <view class="store-info">
          <text class="store-name">{{ currentStore?.name || '选择门店' }}</text>
        </view>
        <uni-icons type="down" size="16" color="#999"></uni-icons>
      </view>
    </view>

    <!-- 横幅 -->
    <view class="banner">
      <view class="banner-content">
        <image src="/static/logo/logo.jpg" class="shop-logo" mode="aspectFit"></image>
        <view class="banner-text">
          <text class="title">小花样美甲美睫</text>
          <text class="subtitle">发现你的指尖魔法 ✨</text>
        </view>
      </view>
    </view>

    <!-- 分类标签 -->
    <scroll-view scroll-x class="category-scroll">
      <view class="category-list">
        <view 
          v-for="cat in categories" 
          :key="cat.value"
          class="category-item"
          :class="{ active: selectedCategory === cat.value }"
          @click="selectedCategory = cat.value"
        >
          {{ cat.label }}
        </view>
      </view>
    </scroll-view>

    <!-- 服务列表 -->
    <view class="service-list">
      <view 
        v-for="service in filteredServices" 
        :key="service.id"
        class="service-card"
      >
        <image :src="service.imageUrl" class="service-image" mode="aspectFill"></image>
        <view class="service-content">
          <view class="service-header">
            <text class="service-name">{{ service.name }}</text>
            <text class="service-desc">{{ service.description }}</text>
          </view>
          <view class="service-footer">
            <text class="price">¥{{ service.price }}</text>
            <button class="book-btn" @click="handleBook(service)">取号排队</button>
          </view>
        </view>
      </view>
    </view>

    <!-- 门店选择弹窗 -->
    <uni-popup ref="storePopup" type="bottom" :safe-area="true">
      <view class="store-modal">
        <view class="modal-header">
          <text class="modal-title">选择门店</text>
          <uni-icons type="closeempty" size="24" color="#999" @click="closeStoreModal"></uni-icons>
        </view>
        <scroll-view scroll-y class="store-list">
          <view 
            v-for="store in sortedStores" 
            :key="store.id"
            class="store-item"
            :class="{ selected: currentStore?.id === store.id }"
            @click="selectStore(store)"
          >
            <view class="store-detail">
              <text class="store-name">{{ store.name }}</text>
              <text class="store-address">{{ store.address }}</text>
            </view>

          </view>
        </scroll-view>
      </view>
    </uni-popup>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { onShow } from '@dcloudio/uni-app'; // 从 uni-app 导入 onShow
import { useMainStore } from '@/store';
import type { ServiceItem, Store } from '@/types';

const store = useMainStore();
const selectedCategory = ref<string>('ALL');
const storePopup = ref<any>(null);

const categories = [
  { label: '全部', value: 'ALL' },
  { label: '美甲', value: '美甲' },
  { label: '美睫', value: '美睫' }
];

const currentStore = computed(() => store.currentStore);
const sortedStores = computed(() => store.sortedStores);

const filteredServices = computed(() => {
  if (selectedCategory.value === 'ALL') return store.serviceMenu;
  return store.serviceMenu.filter(s => s.category === selectedCategory.value);
});

const handleBook = (service: ServiceItem) => {
  if (store.activeTicket) {
    uni.showToast({
      title: '您当前已有正在进行的排队',
      icon: 'none'
    });
    return;
  }

  uni.showModal({
    title: '确认排队',
    content: `确定在 "${currentStore.value?.name}" 预约排队 "${service.name}" 吗?`,
    success: async (res) => {
      if (res.confirm) {
        // 请求订阅消息权限
        try {
          await uni.requestSubscribeMessage({
            tmplIds: ['YOUR_TEMPLATE_ID_HERE'], // 替换为你的模板ID
            success: (subRes: any) => {
              console.log('[Home] 订阅消息成功', subRes);
            },
            fail: (subErr: any) => {
              console.log('[Home] 用户拒绝订阅消息', subErr);
            }
          });
        } catch (e) {
          console.error('[Home] 请求订阅消息失败', e);
        }
        
        // 排队
        await store.joinQueue(service.name, service.price);
        uni.switchTab({
          url: '/pages/queue/index'
        });
      }
    }
  });
};

const selectStore = (selectedStore: Store) => {
  store.setCurrentStore(selectedStore);
  closeStoreModal();
};

const openStoreModal = () => {
  storePopup.value?.open();
};

const closeStoreModal = () => {
  storePopup.value?.close();
};

// 首页组件已简化，不启用地理位置获取功能
// 移除了地理位置相关代码以简化实现

// 定义门店数据更新的回调函数
const handleStoreDataUpdated = () => {
  console.log('[HOME] 收到门店数据更新事件');
  // 重新加载门店数据
  store.loadStoreData();
  console.log('[HOME] 门店数据更新处理完成');
};

// 页面加载时初始化数据
onMounted(() => {
  console.log('[HOME] 添加门店数据更新事件监听器');
  // 监听门店数据更新事件
  uni.$on('storeDataUpdated', handleStoreDataUpdated);
  console.log('[HOME] 门店数据更新事件监听器添加完成');
});

// 设置tabbar选中状态
onShow(() => {
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  if (currentPage && typeof currentPage.getTabBar === 'function') {
    const tabBar = currentPage.getTabBar();
    if (tabBar) {
      tabBar.setActiveIndex('/pages/home/index');
    }
  }
  
  // 页面显示时重新加载门店数据
  console.log('[HOME] 页面显示，重新加载门店数据');
  store.loadStoreData();
});

onUnmounted(() => {
  console.log('[HOME] 移除门店数据更新事件监听器');
  // 移除事件监听
  uni.$off('storeDataUpdated', handleStoreDataUpdated);
  console.log('[HOME] 门店数据更新事件监听器移除完成');
});
</script>

<style scoped>
.home-page {
  background: #F8F8F8;
  min-height: 100vh;
  padding-bottom: 120rpx; /* 为 tabbar 留出空间 */
}

.top-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  padding: 24rpx 32rpx;
  border-bottom: 1px solid #F0F0F0;
}

.store-selector {
  display: flex;
  align-items: center;
  background: #F5F5F5;
  padding: 16rpx 24rpx;
  border-radius: 50rpx;
}

.store-info {
  flex: 1;
  margin: 0 16rpx;
  display: flex;
  flex-direction: column;
}

.store-name {
  font-size: 28rpx;
  font-weight: bold;
  color: #333;
}

.distance {
  font-size: 20rpx;
  color: #999;
  margin-top: 4rpx;
}

.banner {
  background: linear-gradient(135deg, #FFE5F0 0%, #FFFFFF 100%);
  padding: 48rpx;
}

.banner-content {
  display: flex;
  align-items: center;
  gap: 32rpx;
}

.shop-logo {
  width: 120rpx;
  height: 120rpx;
  border-radius: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
}

.banner-text {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.title {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 8rpx;
}

.subtitle {
  font-size: 28rpx;
  color: #999;
}

.category-scroll {
  white-space: nowrap;
  padding: 32rpx 0;
}

.category-list {
  display: inline-flex;
  padding: 0 32rpx;
  gap: 24rpx;
}

.category-item {
  padding: 16rpx 32rpx;
  border-radius: 50rpx;
  font-size: 28rpx;
  background: #FFF;
  border: 1px solid #F0F0F0;
  color: #666;
  white-space: nowrap;
}

.category-item.active {
  background: #FF69B4;
  color: #FFF;
  border-color: #FF69B4;
  box-shadow: 0 4rpx 12rpx rgba(255, 105, 180, 0.3);
}

.service-list {
  padding: 0 32rpx 32rpx;
}

.service-card {
  display: flex;
  background: #FFF;
  border-radius: 32rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.service-image {
  width: 180rpx;
  height: 180rpx;
  border-radius: 24rpx;
  margin-right: 24rpx;
  flex-shrink: 0;
}

.service-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 8rpx 0;
}

.service-header {
  display: flex;
  flex-direction: column;
}

.service-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 8rpx;
}

.service-desc {
  font-size: 24rpx;
  color: #999;
  line-height: 1.6;
}

.service-footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}

.price {
  font-size: 36rpx;
  font-weight: bold;
  color: #FF69B4;
}

.book-btn {
  background: #000;
  color: #FFF;
  font-size: 24rpx;
  padding: 12rpx 32rpx;
  border-radius: 50rpx;
  border: none;
}

.store-modal {
  background: #FFF;
  border-radius: 32rpx 32rpx 0 0;
  padding: 32rpx;
  height: 70vh;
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

.store-list {
  flex: 1;
}

.store-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 32rpx;
  border-radius: 24rpx;
  border: 2rpx solid #F0F0F0;
  margin-bottom: 24rpx;
}

.store-item.selected {
  border-color: #FF69B4;
  background: #FFF5F9;
}

.store-detail {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.store-item .store-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 8rpx;
}

.store-address {
  font-size: 24rpx;
  color: #999;
}

.store-distance {
  font-size: 24rpx;
  color: #FF69B4;
  font-weight: bold;
  background: #FFE5F0;
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  white-space: nowrap;
}
</style>