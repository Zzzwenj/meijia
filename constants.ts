import { ServiceCategory, ServiceItem, Store, UserProfile } from './types';

export const SERVICE_MENU: ServiceItem[] = [
  {
    id: '1',
    name: '经典单色凝胶',
    price: 128,
    duration: 60,
    category: ServiceCategory.NAILS,
    imageUrl: 'https://picsum.photos/400/400?random=1',
    description: '采用进口植物凝胶，色泽饱满，持久度高。含基础修手。'
  },
  {
    id: '2',
    name: '极光猫眼系列',
    price: 188,
    duration: 75,
    category: ServiceCategory.NAILS,
    imageUrl: 'https://picsum.photos/400/400?random=2',
    description: '当下最流行的极光猫眼，不同角度折射不同光芒，仙气十足。'
  },
  {
    id: '3',
    name: '手工法式/渐变',
    price: 228,
    duration: 90,
    category: ServiceCategory.NAILS,
    imageUrl: 'https://picsum.photos/400/400?random=3',
    description: '高级简约，适合职场与日常，拉长手指线条。'
  },
  {
    id: '4',
    name: '日式自然款美睫',
    price: 298,
    duration: 90,
    category: ServiceCategory.LASHES,
    imageUrl: 'https://picsum.photos/400/400?random=4',
    description: '单根嫁接，根根分明，打造伪素颜双眼。'
  },
  {
    id: '5',
    name: '山茶花浓密款',
    price: 398,
    duration: 120,
    category: ServiceCategory.LASHES,
    imageUrl: 'https://picsum.photos/400/400?random=5',
    description: '多根开花嫁接，浓密卷翘，自带眼线效果。'
  }
];

export const INITIAL_QUEUE_COUNT = 3; // Initial people ahead

// Mock User Data (Simulating WeChat Info)
export const MOCK_USER_PROFILE: UserProfile = {
  nickname: "默认昵称",
  avatarUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=Felix",
  userId: undefined
};

// Mock Stores (简化版，不含地理位置信息)
export const MOCK_STORES: Store[] = [
  {
    id: 's1',
    name: '小花样 (市中心旗舰店)',
    address: '黄浦区南京东路888号'
    // latitude: 31.2304,  // 已移除地理位置功能
    // longitude: 121.4737 // 已移除地理位置功能
  },
  {
    id: 's2',
    name: '小花样 (静安嘉里店)',
    address: '静安区南京西路1515号'
    // latitude: 31.2250,  // 已移除地理位置功能
    // longitude: 121.4550 // 已移除地理位置功能
  },
  {
    id: 's3',
    name: '小花样 (徐家汇店)',
    address: '徐汇区虹桥路1号'
    // latitude: 31.1900,  // 已移除地理位置功能
    // longitude: 121.4300 // 已移除地理位置功能
  },
  {
    id: 's4',
    name: '小花样 (五角场店)',
    address: '杨浦区淞沪路77号'
    // latitude: 31.3000,  // 已移除地理位置功能
    // longitude: 121.5100 // 已移除地理位置功能
  }
];