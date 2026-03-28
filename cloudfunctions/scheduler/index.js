// 调度云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

exports.main = async (event, context) => {
  try {
    // 调用数据清理函数
    const result = await cloud.callFunction({
      name: 'cleanupOldData',
      data: {
        retentionDays: 30
      }
    })
    
    console.log('[SCHEDULER] 数据清理函数调用成功:', result)
    return {
      success: true,
      message: '调度任务执行成功'
    }
  } catch (error) {
    console.error('[SCHEDULER] 调度任务执行失败:', error)
    return {
      success: false,
      message: '调度任务执行失败',
      error: error.message
    }
  }
}