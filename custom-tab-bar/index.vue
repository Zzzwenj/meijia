<template>
  <view class="custom-tab-bar">
    <view 
      v-for="(item, index) in list" 
      :key="index"
      class="tab-bar-item"
      :class="{ active: selectedIndex === index }"
      @click="switchTab(index, item.pagePath)"
    >
      <uni-icons 
        :type="item.icon" 
        :size="24" 
        :color="selectedIndex === index ? selectedColor : color"
      />
      <text 
        class="tab-bar-text"
        :style="{ color: selectedIndex === index ? selectedColor : color }"
      >
        {{ item.text }}
      </text>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      selectedIndex: 0,
      color: '#999999',
      selectedColor: '#FF69B4',
      list: [
        {
          pagePath: '/pages/home/index',
          text: '服务',
          icon: 'home'
        },
        {
          pagePath: '/pages/queue/index',
          text: '排队',
          icon: 'personadd'
        },
        {
          pagePath: '/pages/profile/index',
          text: '我的',
          icon: 'person'
        }
      ]
    }
  },
  created() {
    // 获取当前页面路径，设置选中状态
    const pages = getCurrentPages()
    const currentPage = pages[pages.length - 1]
    const currentPath = '/' + currentPage.route
    
    this.list.forEach((item, index) => {
      if (currentPath === item.pagePath) {
        this.selectedIndex = index
      }
    })
  },
  methods: {
    switchTab(index, pagePath) {
      if (this.selectedIndex === index) return
      
      this.selectedIndex = index
      uni.switchTab({
        url: pagePath
      })
    }
  }
}
</script>

<style scoped>
.custom-tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 50px;
  background-color: #ffffff;
  display: flex;
  justify-content: space-around;
  align-items: center;
  border-top: 1px solid #f0f0f0;
  box-shadow: 0 -2px 10px rgba(0,0,0,0.05);
}

.tab-bar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  flex: 1;
}

.tab-bar-text {
  font-size: 10px;
  margin-top: 4px;
}

.active {
  font-weight: bold;
}
</style>