// 云数据库一键初始化云函数
// 兼容 uniCloud
let cloud;
if (typeof uniCloud !== 'undefined') {
  cloud = uniCloud;
} else {
  cloud = require('wx-server-sdk');
}

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database();

// 默认门店数据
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

// 默认服务项目数据
const DEFAULT_SERVICES = [
  {
    "id": "1",
    "name": "经典单色凝胶",
    "price": 128,
    "duration": 60,
    "category": "美甲",
    "imageUrl": "https://picsum.photos/400/400?random=1",
    "description": "采用进口植物凝胶，色泽饱满，持久度高。含基础修手。"
  },
  {
    "id": "2",
    "name": "极光猫眼系列",
    "price": 188,
    "duration": 75,
    "category": "美甲",
    "imageUrl": "https://picsum.photos/400/400?random=2",
    "description": "当下最流行的极光猫眼，不同角度折射不同光芒，仙气十足。"
  },
  {
    "id": "3",
    "name": "手工法式/渐变",
    "price": 228,
    "duration": 90,
    "category": "美甲",
    "imageUrl": "https://picsum.photos/400/400?random=3",
    "description": "高级简约，适合职场与日常，拉长手指线条。"
  },
  {
    "id": "4",
    "name": "日式自然款美睫",
    "price": 298,
    "duration": 90,
    "category": "美睫",
    "imageUrl": "https://picsum.photos/400/400?random=4",
    "description": "单根嫁接，根根分明，打造伪素颜双眼。"
  },
  {
    "id": "5",
    "name": "山茶花浓密款",
    "price": 398,
    "duration": 120,
    "category": "美睫",
    "imageUrl": "https://picsum.photos/400/400?random=5",
    "description": "多根开花嫁接，浓密卷翘，自带眼线效果。"
  }
];

exports.main = async (event, context) => {
  try {
    // 1. 检查并创建 tickets 集合
    console.log('检查 tickets 集合...');
    // 注意：集合创建需要在控制台手动完成
    
    // 2. 检查并创建 stores 集合
    console.log('检查 stores 集合...');
    // 注意：集合创建需要在控制台手动完成
    
    // 3. 检查并创建 users 集合
    console.log('检查 users 集合...');
    // 注意：集合创建需要在控制台手动完成
    
    // 4. 检查并创建 services 集合
    console.log('检查 services 集合...');
    // 注意：集合创建需要在控制台手动完成
    
    // 5. 初始化默认门店数据
    console.log('初始化默认门店数据...');
    const storesCollection = db.collection('stores');
    
    // 检查是否已有数据
    const storeCount = await storesCollection.count();
    if (storeCount.total === 0) {
      // 添加默认门店数据
      for (const store of DEFAULT_STORES) {
        await storesCollection.add({
          data: store
        });
        console.log(`添加门店: ${store.name}`);
      }
      console.log('默认门店数据初始化完成');
    } else {
      console.log('门店数据已存在，跳过初始化');
    }
    
    // 6. 初始化默认服务项目数据
    console.log('初始化默认服务项目数据...');
    const servicesCollection = db.collection('services');
    
    // 检查是否已有数据
    const serviceCount = await servicesCollection.count();
    if (serviceCount.total === 0) {
      // 添加默认服务项目数据
      for (const service of DEFAULT_SERVICES) {
        await servicesCollection.add({
          data: service
        });
        console.log(`添加服务项目: ${service.name}`);
      }
      console.log('默认服务项目数据初始化完成');
    } else {
      console.log('服务项目数据已存在，跳过初始化');
    }
    
    return {
      success: true,
      message: '数据库初始化完成'
    };
  } catch (error) {
    console.error('数据库初始化失败:', error);
    return {
      success: false,
      message: '数据库初始化失败',
      error: error.message
    };
  }
}