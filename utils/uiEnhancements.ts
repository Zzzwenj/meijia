/**
 * UI增强工具集
 * 提供统一的UI反馈、动画效果和用户体验优化
 */

// 声明全局uni对象
declare const uni: any;

// 显示加载提示
export const showLoading = (title: string = '加载中...', mask: boolean = true) => {
  uni.showLoading({
    title,
    mask
  });
};
// 隐藏加载提示
export const hideLoading = () => {
  uni.hideLoading();
};

// 显示成功提示
export const showSuccess = (title: string = '操作成功', duration: number = 2000) => {
  uni.showToast({
    title,
    icon: 'success',
    duration
  });
};

// 显示错误提示
export const showError = (title: string = '操作失败', duration: number = 2000) => {
  uni.showToast({
    title,
    icon: 'none',
    duration
  });
};

// 显示信息提示
export const showInfo = (title: string, duration: number = 2000) => {
  uni.showToast({
    title,
    icon: 'none',
    duration
  });
};

// 显示模态框
export const showModal = (options: {
  title?: string;
  content: string;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
}) => {
  return new Promise((resolve) => {
    uni.showModal({
      title: options.title || '提示',
      content: options.content,
      confirmText: options.confirmText || '确定',
      cancelText: options.cancelText || '取消',
      showCancel: options.showCancel !== undefined ? options.showCancel : true,
      success: (res: any) => {
        resolve(res.confirm);
      }
    });
  });
};

// 页面跳转增强
export const navigateTo = (url: string, successCallback?: () => void, errorCallback?: () => void) => {
  uni.navigateTo({
    url,
    success: () => {
      successCallback && successCallback();
    },
    fail: () => {
      showError('页面跳转失败');
      errorCallback && errorCallback();
    }
  });
};

// 带动画的页面跳转
export const navigateToWithAnimation = (url: string, animationType: string = 'pop-in', animationDuration: number = 300) => {
  uni.navigateTo({
    url,
    animationType,
    animationDuration
  });
};

// 返回上一页
export const navigateBack = (delta: number = 1) => {
  uni.navigateBack({ delta });
};

// 设置导航栏标题
export const setNavigationBarTitle = (title: string) => {
  uni.setNavigationBarTitle({ title });
};

// 设置导航栏颜色
export const setNavigationBarColor = (frontColor: string, backgroundColor: string) => {
  uni.setNavigationBarColor({
    frontColor,
    backgroundColor
  });
};

// 下拉刷新增强
export const startPullDownRefresh = () => {
  uni.startPullDownRefresh();
};

// 停止下拉刷新
export const stopPullDownRefresh = () => {
  uni.stopPullDownRefresh();
};

// 滚动到页面顶部
export const scrollToTop = () => {
  uni.pageScrollTo({
    scrollTop: 0,
    duration: 300
  });
};

// 振动反馈
export const vibrateShort = () => {
  // #ifdef APP-PLUS
  uni.vibrateShort();
  // #endif
};

// 长振动反馈
export const vibrateLong = () => {
  // #ifdef APP-PLUS
  uni.vibrateLong();
  // #endif
};

// 复制文本到剪贴板
export const copyToClipboard = (text: string, successMessage: string = '复制成功') => {
  uni.setClipboardData({
    data: text,
    success: () => {
      showSuccess(successMessage);
    },
    fail: () => {
      showError('复制失败');
    }
  });
};

// 打电话
export const makePhoneCall = (phoneNumber: string) => {
  uni.makePhoneCall({
    phoneNumber
  });
};

// 预览图片
export const previewImage = (urls: string[], current: string) => {
  uni.previewImage({
    urls,
    current
  });
};

export default {
  showLoading,
  hideLoading,
  showSuccess,
  showError,
  showInfo,
  showModal,
  navigateTo,
  navigateToWithAnimation,
  navigateBack,
  setNavigationBarTitle,
  setNavigationBarColor,
  startPullDownRefresh,
  stopPullDownRefresh,
  scrollToTop,
  vibrateShort,
  vibrateLong,
  copyToClipboard,
  makePhoneCall,
  previewImage
};