// 统一授权工具函数

// 声明全局对象
declare const uni: any;

export const unifiedAuthorization = async (store: any) => {
  console.log('[AUTH] 开始用户授权流程');
  console.log('[AUTH] 注意：根据微信最新政策，自2023年起无法通过此方式获取真实用户信息');
  try {
    console.log('[AUTH] 准备调用uni.getUserProfile');
    // 1. 获取用户基本信息
    const userInfoRes: any = await uni.getUserProfile({
      desc: '用于完善用户资料'
    });
    
    console.log('[AUTH] 获取用户信息结果:', userInfoRes);
    
    if (userInfoRes[1] && userInfoRes[1].userInfo) {
      const { nickName, avatarUrl } = userInfoRes[1].userInfo;
      
      console.log('[AUTH] 获取到的用户信息:', { nickName, avatarUrl });
      
      // 检查是否获取到了真实的用户信息
      const isDefaultNickname = nickName.includes('微信用户');
      const isDefaultAvatar = avatarUrl.includes('thirdwx.qlogo.cn');
      
      if (isDefaultNickname && isDefaultAvatar) {
        console.log('[AUTH] 警告：获取到的可能是默认用户信息，用户可能未真正授权');
        console.log('[AUTH] 根据微信最新政策，自2023年起无法通过此方式获取真实用户信息');
      } else {
        console.log('[AUTH] 成功获取到真实用户信息');
      }
      
      // 更新 store
      store.userProfile = {
        ...store.userProfile,
        nickname: nickName,
        avatarUrl: avatarUrl
      };
      
      // 获取并设置用户ID
      uni.login({
        success: (loginRes) => {
          console.log('[AUTH] 登录成功，获取到code:', loginRes.code);
          store.userProfile = {
            ...store.userProfile,
            userId: loginRes.code
          };
          // 不再保存到本地存储
        },
        fail: (err) => {
          console.log('[AUTH] 获取用户ID失败', err);
        }
      });
      
      console.log('[AUTH] 用户信息更新成功，准备显示提示');
      
      // 根据是否获取到真实信息显示不同的提示
      if (isDefaultNickname && isDefaultAvatar) {
        uni.showToast({
          title: '已更新为默认信息',
          icon: 'none',
          duration: 3000
        });
        // 显示提示信息，指导用户如何设置真实信息
        setTimeout(() => {
          uni.showModal({
            title: '设置真实信息',
            content: '根据微信最新政策，您需要在个人页面点击头像设置真实头像，并在昵称输入框中输入您的昵称。',
            showCancel: false,
            confirmText: '知道了'
          });
        }, 3000);
      } else {
        uni.showToast({
          title: '基本信息授权成功',
          icon: 'success'
        });
      }
      
      // 2. 提示用户设置头像（拍照或选择）
      setTimeout(() => {
        console.log('[AUTH] 准备提示用户设置头像');
        promptAvatarSetting(store);
      }, 1000);
    }
  } catch (err) {
    console.log('[AUTH] 用户基本信息授权失败', err);
    // 检查是否是因为用户未主动触发导致的错误
    if (err.errMsg && err.errMsg.includes('fail')) {
      console.log('[AUTH] 错误详情：可能是用户未主动触发授权或已拒绝授权');
      uni.showToast({
        title: '授权失败，请在个人页面设置头像和昵称',
        icon: 'none',
        duration: 3000
      });
      // 显示提示信息，指导用户如何设置真实信息
      setTimeout(() => {
        uni.showModal({
          title: '设置真实信息',
          content: '根据微信最新政策，您需要在个人页面点击头像设置真实头像，并在昵称输入框中输入您的昵称。',
          showCancel: false,
          confirmText: '知道了'
        });
      }, 3000);
    }
  }
  console.log('[AUTH] 授权流程结束');
};

// 提示设置头像
const promptAvatarSetting = async (store: any) => {
  console.log('[AUTH] 开始头像设置流程');
  try {
    uni.showActionSheet({
      itemList: ['拍照', '从相册选择', '使用默认头像'],
      success: (res) => {
        console.log('[AUTH] 用户选择了头像设置方式:', res.tapIndex);
        if (res.tapIndex === 0) {
          // 拍照
          chooseImage('camera', store);
        } else if (res.tapIndex === 1) {
          // 从相册选择
          chooseImage('album', store);
        } else {
          // 使用默认头像（不做处理）
          console.log('[AUTH] 用户选择使用默认头像');
          uni.showToast({
            title: '头像设置完成',
            icon: 'success'
          });
        }
      }
    });
  } catch (err) {
    console.log('[AUTH] 头像设置取消', err);
  }
  console.log('[AUTH] 头像设置流程结束');
};

// 选择图片
const chooseImage = (sourceType: 'camera' | 'album', store: any) => {
  console.log('[AUTH] 开始选择图片，来源类型:', sourceType);
  uni.chooseImage({
    count: 1,
    sourceType: [sourceType],
    success: (res: any) => {
      console.log('[AUTH] 选择图片成功，结果:', res);
      const tempFilePath = res.tempFilePaths[0];
      
      console.log('[AUTH] 选中的图片路径:', tempFilePath);
      // 更新头像（实际项目中这里应该上传到服务器）
      store.userProfile = {
        ...store.userProfile,
        avatarUrl: tempFilePath
      };
      
      console.log('[AUTH] 头像更新成功，新的头像URL:', tempFilePath);
      // 不再保存到本地存储
      
      uni.showToast({
        title: '头像设置成功',
        icon: 'success'
      });
      
      // 提示手机号授权
      setTimeout(() => {
        console.log('[AUTH] 准备提示手机号授权');
        promptPhoneAuthorization(store);
      }, 1000);
    },
    fail: (err: any) => {
      console.log('[AUTH] 选择图片失败:', err);
    }
  });
};

// 提示手机号授权
const promptPhoneAuthorization = async (store: any) => {
  console.log('[AUTH] 开始手机号授权提示');
  try {
    uni.showModal({
      title: '手机号授权',
      content: '为了更好的服务体验，建议授权您的手机号',
      confirmText: '授权手机号',
      cancelText: '跳过',
      success: async (res) => {
        console.log('[AUTH] 用户手机号授权选择结果:', res);
        if (res.confirm) {
          // 这里提示用户点击页面上的手机号授权按钮
          uni.showToast({
            title: '请在"我的"页面点击手机号授权',
            icon: 'none',
            duration: 3000
          });
        }
      }
    });
  } catch (err) {
    console.log('[AUTH] 用户取消手机号授权', err);
  }
  console.log('[AUTH] 手机号授权提示流程结束');
};