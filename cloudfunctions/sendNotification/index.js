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
  const { ticketId, userId, ticketNumber, serviceName, storeName } = event
  
  try {
    // 发送订阅消息
    const result = await cloud.openapi.subscribeMessage.send({
      touser: userId,
      page: 'pages/queue/index', // 点击通知跳转的页面
      data: {
        // 根据你的模板配置字段
        character_string1: {
          value: ticketNumber // 排队号
        },
        thing2: {
          value: serviceName // 服务项目
        },
        thing3: {
          value: '您的号码已被叫到，请前往柜台！' // 提醒内容
        },
        thing4: {
          value: storeName // 店铺名称
        },
        time5: {
          value: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) // 通知时间
        }
      },
      templateId: event.templateId, // 模板ID从参数传入
      miniprogramState: 'formal' // 正式版：formal，开发版：developer，体验版：trial
    })
    
    console.log('通知发送成功:', result)
    
    return {
      success: true,
      message: '通知发送成功',
      result: result
    }
  } catch (err) {
    console.error('通知发送失败:', err)
    
    return {
      success: false,
      message: '通知发送失败',
      error: err
    }
  }
}
