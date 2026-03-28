// 云函数入口文件
const cloud = require('wx-server-sdk')

// 兼容 uniCloud
if (typeof uniCloud !== 'undefined') {
  cloud = uniCloud;
}

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    // 获取用户手机号
    const { cloudID } = event
    
    if (cloudID) {
      // 解密云ID获取手机号
      const res = await cloud.getOpenData({
        list: [cloudID]
      })
      
      const phoneNumber = res.list[0].data.phoneNumber
      
      return {
        success: true,
        phoneNumber: phoneNumber,
        openid: wxContext.OPENID,
        appid: wxContext.APPID,
        unionid: wxContext.UNIONID
      }
    }
    
    // 直接返回 openid
    return {
      success: true,
      openid: wxContext.OPENID,
      appid: wxContext.APPID,
      unionid: wxContext.UNIONID
    }
  } catch (err) {
    console.error('获取用户信息失败:', err)
    return {
      success: false,
      error: err
    }
  }
}
