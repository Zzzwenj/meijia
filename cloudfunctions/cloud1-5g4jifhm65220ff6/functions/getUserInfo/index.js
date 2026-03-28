// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 云函数入口函数
exports.main = async (event, context) => {
  const { code } = event
  
  try {
    // 获取 openid
    const result = await cloud.openapi.auth.getCode2Session({
      js_code: code,
      grant_type: 'authorization_code'
    })
    
    console.log('获取用户信息结果:', result)
    
    if (result.errcode === 0) {
      return {
        success: true,
        openid: result.openid,
        session_key: result.session_key
      }
    } else {
      throw new Error(`获取 openid 失败: ${result.errmsg}`)
    }
  } catch (err) {
    console.error('获取用户信息失败:', err)
    return {
      success: false,
      error: err.message
    }
  }
}