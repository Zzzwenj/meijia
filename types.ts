export enum ServiceCategory {
  NAILS = '美甲',
  LASHES = '美睫'
}

export interface ServiceItem {
  id: string;
  name: string;
  price: number;
  duration: number; // in minutes
  category: ServiceCategory;
  imageUrl: string;
  description: string;
}

export interface Store {
  id: string;
  name: string;
  address: string;
  // latitude: number;  // 已移除地理位置功能
  // longitude: number; // 已移除地理位置功能
  // distance?: number; // Distance in km from user // 已移除地理位置功能
}

export interface UserProfile {
  nickname: string;
  avatarUrl: string;
  userId?: string;
}

export interface QueueTicket {
  id: string; // e.g., A05
  serviceName: string;
  peopleAhead: number;
  estimatedWaitTime: number; // in minutes
  status: 'waiting' | 'called' | 'completed' | 'cancelled' | 'overdue' | 'skipped';
  timestamp: number;
  storeId?: string; // 门店ID（新增）
  storeName: string; // 门店名称（保留兼容性）
  userId?: string; // 用户openid，用于发送通知
  formId?: string; // 订阅消息formId
  overdueTime?: number; // 过号时间
  calledTime?: number; // 叫号时间
  completeTime?: number; // 完成时间（新增）
  warningShown?: boolean; // 是否已显示过号提醒
}

// 票据状态枚举
export enum TicketStatus {
  WAITING = 'waiting',
  CALLED = 'called',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  OVERDUE = 'overdue',
  SKIPPED = 'skipped'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

// Simulating Pinia State Structure
export interface AppState {
  currentTab: 'home' | 'queue' | 'ai' | 'profile';
  activeTicket: QueueTicket | null;
  history: QueueTicket[];
  currentStore: Store | null;
  // userLocation: { lat: number; lng: number } | null; // 已移除地理位置功能
  userProfile: UserProfile;
}