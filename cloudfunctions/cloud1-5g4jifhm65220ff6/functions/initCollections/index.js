// 云数据库集合初始化云函数
let cloud;
if (typeof uniCloud !== 'undefined') {
  cloud = uniCloud;
} else {
  cloud = require('wx-server-sdk');
}

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 从db_init.json读取集合配置
const fs = require('fs');
const path = require('path');

exports.main = async (event, context) => {
  try {
    console.log('开始初始化数据库集合...');
    
    // 读取db_init.json配置文件
    const configPath = path.join(__dirname, '..', 'db_init.json');
    const configContent = fs.readFileSync(configPath, 'utf8');
    const dbConfig = JSON.parse(configContent);
    
    // 遍历所有集合配置
    for (const collection of dbConfig.collections) {
      console.log(`处理集合: ${collection.name}`);
      
      // 输出配置信息供参考
      console.log(`集合 ${collection.name} 的索引配置:`, collection.indexes);
      
      // 输出权限配置信息
      if (collection.permissions) {
        console.log(`集合 ${collection.name} 的权限配置:`, collection.permissions);
      }
    }
    
    console.log('数据库集合配置读取完成，请在云开发控制台手动更新集合权限配置');
    
    return {
      success: true,
      message: '数据库集合配置读取完成，请在云开发控制台手动更新集合权限配置',
      configs: dbConfig.collections
    }
  } catch (err) {
    console.error('读取数据库集合配置失败:', err);
    return {
      success: false,
      error: err.message
    }
  }
}