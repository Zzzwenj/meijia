/**
 * 云数据库初始化脚本
 * 运行方式：
 * 1. 在微信开发者工具中打开云开发控制台
 * 2. 进入数据库页面
 * 3. 按照以下步骤手动创建集合和数据
 */

// 1. 创建 tickets 集合
// 集合名：tickets
// 权限：读取(doc.userId == auth.openid || doc.owner == auth.uid)，写入(doc.userId == auth.openid || doc.owner == auth.uid)

// 2. 创建 stores 集合  
// 集合名：stores
// 权限：读取(true)，写入(false)
// 默认数据：
const storesData = [
  {
    _id: "s1",
    name: "小花样 (市中心旗舰店)",
    address: "黄浦区南京东路888号",
    latitude: 31.2304,
    longitude: 121.4737
  },
  {
    _id: "s2", 
    name: "小花样 (静安嘉里店)",
    address: "静安区南京西路1515号",
    latitude: 31.2250,
    longitude: 121.4550
  },
  {
    _id: "s3",
    name: "小花样 (徐家汇店)",
    address: "徐汇区虹桥路1号",
    latitude: 31.1900,
    longitude: 121.4300
  },
  {
    _id: "s4",
    name: "小花样 (五角场店)",
    address: "杨浦区淞沪路77号",
    latitude: 31.3000,
    longitude: 121.5100
  }
];

// 3. 创建 users 集合
// 集合名：users
// 权限：读取(doc.openid == auth.openid || doc.owner == auth.uid)，写入(doc.openid == auth.openid || doc.owner == auth.uid)

// 4. 创建 services 集合
// 集合名：services
// 权限：读取(true)，写入(false)

console.log("数据库初始化完成！");
console.log("请按以下步骤操作：");
console.log("1. 在云开发控制台创建上述四个集合");
console.log("2. 为每个集合设置对应的权限规则");
console.log("3. 在 stores 集合中添加默认门店数据");
console.log("4. 在 services 集合中添加默认服务项目数据");
