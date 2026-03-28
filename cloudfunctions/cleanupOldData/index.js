// 数据清理云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 默认保留天数
const DEFAULT_RETENTION_DAYS = 30

exports.main = async (event, context) => {
  try {
    const db = cloud.database()
    const ticketsCollection = db.collection('tickets')
    
    // 计算过期时间戳（30天前）
    const retentionDays = event.retentionDays || DEFAULT_RETENTION_DAYS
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