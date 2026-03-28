// 测试数据清理功能的云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

exports.main = async (event, context) => {
  try {
    const db = cloud.database()
    const ticketsCollection = db.collection('tickets')
    
    // 添加一些测试数据用于清理测试
    const testData = []
    const now = Date.now()
    
    // 添加一些过期的测试数据（70天前创建的已完成票据）
    for (let i = 0; i < 5; i++) {
      testData.push({
        id: `TEST${Math.floor(Math.random() * 9000) + 1000}`,
        serviceName: '测试服务',
        peopleAhead: 0,
        estimatedWaitTime: 0,
        status: 'completed',
        timestamp: now - 70 * 24 * 60 * 60 * 1000, // 70天前
        storeId: 's1',
        storeName: '测试门店',
        userId: 'test_user',
        completeTime: now - 69 * 24 * 60 * 60 * 1000, // 69天前完成
        expireAt: new Date(now - 40 * 24 * 60 * 60 * 1000) // 40天前过期
      })
    }
    
    // 添加一些不过期的测试数据（10天前创建的等待中票据）
    for (let i = 0; i < 3; i++) {
      testData.push({
        id: `TEST${Math.floor(Math.random() * 9000) + 1000}`,
        serviceName: '测试服务',
        peopleAhead: 3,
        estimatedWaitTime: 60,
        status: 'waiting',
        timestamp: now - 10 * 24 * 60 * 60 * 1000, // 10天前
        storeId: 's1',
        storeName: '测试门店',
        userId: 'test_user',
        expireAt: new Date(now + 80 * 24 * 60 * 60 * 1000) // 80天后过期
      })
    }
    
    // 插入测试数据
    const batch = db.command.batch()
    for (const data of testData) {
      batch.add(ticketsCollection, data)
    }
    
    await batch.commit()
    
    console.log(`[TEST_CLEANUP] 成功添加${testData.length}条测试数据`)
    
    return {
      success: true,
      message: `成功添加${testData.length}条测试数据`,
      testData: testData
    }
  } catch (error) {
    console.error('[TEST_CLEANUP] 添加测试数据失败:', error)
    return {
      success: false,
      message: '添加测试数据失败',
      error: error.message
    }
  }
}