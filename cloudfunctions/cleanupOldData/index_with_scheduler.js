// 数据清理云函数（带定时调度功能）
const cloud = require('wx-server-sdk')
const schedule = require('node-schedule')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 默认保留天数
const DEFAULT_RETENTION_DAYS = 30

// 清理数据的核心函数
async function cleanupOldData(retentionDays = DEFAULT_RETENTION_DAYS) {
  try {
    const db = cloud.database()
    const ticketsCollection = db.collection('tickets')
    
    // 计算过期时间戳（30天前）
    const expireTime = Date.now() - retentionDays * 24 * 60 * 60 * 1000
    
    console.log(`[CLEANUP] 开始清理${retentionDays}天前的数据，过期时间戳: ${expireTime}`)
    
    // 查询过期的已完成或已取消的票据
    const expiredTickets = await ticketsCollection
      .where({
        status: db.command.in(['completed', 'cancelled', 'skipped', 'overdue']),
        timestamp: db.command.lt(expireTime)
      })
      .get()
    
    console.log(`[CLEANUP] 找到${expiredTickets.data.length}条过期数据`)
    
    // 如果没有过期数据，直接返回
    if (expiredTickets.data.length === 0) {
      return {
        success: true,
        message: '没有需要清理的过期数据',
        cleanedCount: 0
      }
    }
    
    // 批量删除过期数据
    const batch = db.command.batch()
    let deleteCount = 0
    
    for (const ticket of expiredTickets.data) {
      batch.remove(ticketsCollection.doc(ticket._id))
      deleteCount++
      
      // 每100条执行一次批处理，避免超出限制
      if (deleteCount % 100 === 0) {
        await batch.commit()
        console.log(`[CLEANUP] 已清理${deleteCount}条数据`)
      }
    }
    
    // 提交剩余的删除操作
    if (deleteCount % 100 !== 0) {
      await batch.commit()
    }
    
    console.log(`[CLEANUP] 数据清理完成，共清理${deleteCount}条数据`)
    
    return {
      success: true,
      message: `成功清理${deleteCount}条过期数据`,
      cleanedCount: deleteCount
    }
  } catch (error) {
    console.error('[CLEANUP] 数据清理失败:', error)
    return {
      success: false,
      message: '数据清理失败',
      error: error.message
    }
  }
}

// 主函数入口
exports.main = async (event, context) => {
  // 如果是手动触发（通过API调用），则直接执行清理
  if (event.triggerType !== 'timer') {
    const retentionDays = event.retentionDays || DEFAULT_RETENTION_DAYS
    return await cleanupOldData(retentionDays)
  }
  
  // 如果是定时触发，也执行清理
  return await cleanupOldData(DEFAULT_RETENTION_DAYS)
}

// 设置每日凌晨2点执行的定时任务
// 注意：在云函数环境下，这种定时方式可能不会持久化
// 更推荐使用云开发控制台的触发器功能
const job = schedule.scheduleJob('0 0 2 * * *', async function(){
  console.log('[SCHEDULER] 定时任务触发，开始执行数据清理')
  await cleanupOldData()
})