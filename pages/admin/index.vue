<template>
  <view class="admin-page">
    <!-- 管理员登录验证 -->
    <view class="login-container">
      <view class="login-card">
        <image src="/static/logo/logo.jpg" class="admin-logo" mode="aspectFit"></image>
        <text class="login-title">管理员登录</text>
        <input 
          v-model="adminPassword" 
          type="password" 
          class="password-input" 
          placeholder="请输入管理员密码"
          @confirm="handleLogin"
        />
        <button class="login-btn" @click="handleLogin">登录</button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ADMIN_PASSWORD } from '@/config/admin';
import { checkAdminPermission, getCurrentAdminInfo } from '@/utils/adminAuth';
import { getUserOpenId } from '@/utils/cloud';

const adminPassword = ref('');

// 登录
const handleLogin = async () => {
  console.log('[AdminLogin] 开始后台登录验证');
  
  if (!adminPassword.value) {
    uni.showToast({
      title: '请输入密码',
      icon: 'none'
    });
    console.warn('[AdminLogin] 密码为空，登录失败');
    return;
  }
  
  // 临时屏蔽权限验证（测试阶段）
  // 首先检查密码
  // if (adminPassword.value !== ADMIN_PASSWORD) {
  //   console.warn('[AdminLogin] 密码错误，登录失败');
  //   uni.showToast({
  //     title: '密码错误',
  //     icon: 'none'
  //   });
  //   return;
  // }
  // 
  // // 获取用户openid
  // const openid = await getUserOpenId();
  // if (!openid) {
  //   console.warn('[AdminLogin] 无法获取用户openid');
  //   uni.showToast({
  //     title: '登录失败，请重试',
  //     icon: 'none'
  //   });
  //   return;
  // }
  // 
  // // 验证管理员权限
  // const adminInfo = await checkAdminPermission(openid);
  // if (!adminInfo) {
  //   console.warn('[AdminLogin] 用户无管理员权限');
  //   uni.showToast({
  //     title: '无管理员权限',
  //     icon: 'none'
  //   });
  //   return;
  // }
  
  console.log('[AdminLogin] 管理员验证成功，登录成功');
  adminPassword.value = '';
  
  // 登录成功后跳转到管理页面（使用redirectTo防止返回）
  console.log('[AdminLogin] 跳转到管理页面');
  uni.redirectTo({
    url: '/pages/admin/management'
  });
  
  uni.showToast({
    title: '登录成功',
    icon: 'success'
  });
};
</script>

<style scoped>
.admin-page {
  min-height: 100vh;
  background: #F5F5F5;
}

/* 登录页面 */
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48rpx;
}

.login-card {
  background: #FFF;
  border-radius: 32rpx;
  padding: 64rpx 48rpx;
  width: 100%;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.admin-logo {
  width: 120rpx;
  height: 120rpx;
  border-radius: 24rpx;
  margin-bottom: 32rpx;
}

.login-title {
  font-size: 40rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 48rpx;
}

.password-input {
  width: 100%;
  height: 88rpx;
  background: #F5F5F5;
  border-radius: 16rpx;
  padding: 0 32rpx;
  font-size: 28rpx;
  margin-bottom: 32rpx;
}

.login-btn {
  width: 100%;
  height: 88rpx;
  background: #FF69B4;
  color: #FFF;
  border-radius: 16rpx;
  font-size: 32rpx;
  font-weight: bold;
  border: none;
}
</style>