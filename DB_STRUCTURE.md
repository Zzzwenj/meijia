# 📂 数据库结构说明

## 📋 集合列表

### 1. tickets (排队票据)
**用途：** 存储用户的排队信息

**字段说明：**
```javascript
{
  _id: "自动生成的唯一ID",
  id: "A05",                    // 排队号码
  serviceName: "经典单色凝胶",     // 服务项目名称
  peopleAhead: 3,              // 前面等待人数
  estimatedWaitTime: 60,       // 预计等待时间(分钟)
  status: "waiting",           // 状态: waiting/called/completed/cancelled
  timestamp: 1700000000000,    // 创建时间戳
  storeName: "小花样 (市中心旗舰店)", // 门店名称
  userId: "用户的openid",        // 用户标识(用于发送通知)
  owner: "创建者的uid"           // 创建者标识(权限控制)
}
```

**权限设置：**
- 读取权限：`true` (所有人可读)
- 写入权限：`doc.owner == auth.uid` (仅创建者可写)

---

### 2. stores (门店信息)
**用途：** 存储门店基本信息

**字段说明：**
```javascript
{
  _id: "s1",                   // 门店ID
  name: "小花样 (市中心旗舰店)",    // 门店名称
  address: "黄浦区南京东路888号"  // 门店地址
  // latitude: 31.2304,          // 纬度 (已移除地理位置功能)
  // longitude: 121.4737         // 经度 (已移除地理位置功能)
}
```

**权限设置：**
- 读取权限：`true` (所有人可读)
- 写入权限：`true` (所有人可写，生产环境建议限制)

**默认数据：**
```json
[
  {
    "_id": "s1",
    "name": "小花样 (市中心旗舰店)",
    "address": "黄浦区南京东路888号"
    // "latitude": 31.2304,  // 已移除地理位置功能
    // "longitude": 121.4737 // 已移除地理位置功能
  },
  {
    "_id": "s2",
    "name": "小花样 (静安嘉里店)",
    "address": "静安区南京西路1515号"
    // "latitude": 31.2250,  // 已移除地理位置功能
    // "longitude": 121.4550 // 已移除地理位置功能
  },
  {
    "_id": "s3",
    "name": "小花样 (徐家汇店)",
    "address": "徐汇区虹桥路1号"
    // "latitude": 31.1900,  // 已移除地理位置功能
    // "longitude": 121.4300 // 已移除地理位置功能
  },
  {
    "_id": "s4",
    "name": "小花样 (五角场店)",
    "address": "杨浦区淞沪路77号"
    // "latitude": 31.3000,  // 已移除地理位置功能
    // "longitude": 121.5100 // 已移除地理位置功能
  }
]
```

---

### 3. users (用户信息)
**用途：** 存储用户个人信息

**字段说明：**
```javascript
{
  _id: "自动生成的唯一ID",
  openid: "用户的微信openid",
  nickname: "默认昵称",     // 用户昵称
  avatarUrl: "头像URL",        // 头像地址
  phone: "18188372087",       // 手机号
  memberLevel: "黄金会员",      // 会员等级
  points: 880,               // 积分
  owner: "创建者的uid"          // 创建者标识(权限控制)
}
```

**权限设置：**
- 读取权限：`doc.owner == auth.uid` (仅创建者可读)
- 写入权限：`doc.owner == auth.uid` (仅创建者可写)

---

## 🛠️ 创建步骤

### 第一步：创建集合

在云开发控制台依次创建以下集合：

1. **创建 tickets 集合**
   - 集合名称：`tickets`
   - 权限：自定义安全规则

2. **创建 stores 集合**
   - 集合名称：`stores`
   - 权限：自定义安全规则

3. **创建 users 集合**
   - 集合名称：`users`
   - 权限：自定义安全规则

---

### 第二步：设置权限规则

#### tickets 集合权限规则：
```json
{
  "read": true,
  "write": "doc.owner == auth.uid"
}
```

#### stores 集合权限规则：
```json
{
  "read": true,
  "write": true
}
```

#### users 集合权限规则：
```json
{
  "read": "doc.owner == auth.uid",
  "write": "doc.owner == auth.uid"
}
```

---

### 第三步：添加默认数据

在 stores 集合中添加默认的4个门店数据（如上方所示）。

---

## ✅ 验证创建结果

创建完成后，数据库应该显示：

```
📁 tickets     ← 用于存储排队信息
📁 stores      ← 用于存储门店信息  
📁 users       ← 用于存储用户信息
```

每个集合都有正确的权限设置，stores 集合包含默认的4个门店数据。

---