<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";
import { useMainStore } from '@/store';
import { initCloud } from '@/utils/cloud';

const store = useMainStore();

onLaunch(() => {
  console.log('App Launch');
  
  // 初始化云开发（仅使用微信原生云开发）
  const cloudInitialized = initCloud();
  console.log('微信云开发初始化结果:', cloudInitialized);
  
  // 加载用户配置和服务列表
  store.loadServiceConfig();
  store.loadUserPhone();
  store.loadHistory();
  
  // 不再从本地存储加载用户资料，改为从云数据库加载
  console.log('App Launch completed');
});

onShow(() => {
  console.log('App Show');
});

onHide(() => {
  console.log('App Hide');
});
</script>

<style>
/* 全局样式 */
page {
  background-color: #F8F8F8;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
}

/* 通用工具类 */
.container {
  padding: 32rpx;
}

.text-center {
  text-align: center;
}

.flex {
  display: flex;
}

.flex-center {
  display: flex;
  align-items: center;
  justify-content: center;
}

.flex-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* 隐藏滚动条 */
::-webkit-scrollbar {
  display: none;
}
</style>