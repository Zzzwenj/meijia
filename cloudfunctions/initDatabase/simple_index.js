// 简化版初始化云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 默认门店数据 (简化版，不含地理位置信息)
const DEFAULT_STORES = [
  {
    _id: "s1",
    name: "小花样 (市中心旗舰店)",
    address: "黄浦区南京东路888号"
    // latitude: 31.2304,  // 已移除地理位置功能
    // longitude: 121.4737 // 已移除地理位置功能
  },
  {
    _id: "s2",
    name: "小花样 (静安嘉里店)",
    address: "静安区南京西路1515号"
    // latitude: 31.2250,  // 已移除地理位置功能
    // longitude: 121.4550 // 已移除地理位置功能
  },
  {
    _id: "s3",
    name: "小花样 (徐家汇店)",
    address: "徐汇区虹桥路1号"
    // latitude: 31.1900,  // 已移除地理位置功能
    // longitude: 121.4300 // 已移除地理位置功能
  },
  {
    _id: "s4",
    name: "小花样 (五角场店)",
    address: "杨浦区淞沪路77号"
    // latitude: 31.3000,  // 已移除地理位置功能
    // longitude: 121.5100 // 已移除地理位置功能
  }
];

exports.main = async (event, context) => {
  try {
    const db = cloud.database();
    const storesCollection = db.collection('stores');
    
    // 检查是否已有数据
    const storeCount = await storesCollection.count();
    console.log('当前门店数量:', storeCount.total);
    
    if (storeCount.total === 0) {
      // 添加默认门店数据
      const batch = db.command.batch();
      for (const store of DEFAULT_STORES) {
        batch.add(storesCollection, store);
      }
      
      await batch.commit();
      console.log('默认门店数据初始化完成');
      
      return {
        success: true,
        message: '默认门店数据初始化完成',
        added: DEFAULT_STORES.length
      };
    } else {
      console.log('门店数据已存在，跳过初始化');
      return {
        success: true,
        message: '门店数据已存在，跳过初始化',
        count: storeCount.total
      };
    }
  } catch (error) {
    console.error('数据库初始化失败:', error);
    return {
      success: false,
      message: '数据库初始化失败',
      error: error.message
    };
  }
}