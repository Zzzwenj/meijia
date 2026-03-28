import { defineStore } from 'pinia';
import type { QueueTicket, Store, UserProfile, ServiceItem } from '../types';
import { TicketStatus } from '../types';
import { INITIAL_QUEUE_COUNT, MOCK_STORES, MOCK_USER_PROFILE, SERVICE_MENU } from '../constants';
import { initCloud, addTicket as cloudAddTicket, updateTicketWithTransaction, sendNotification, getDB, COLLECTIONS, getUserOpenId } from '../utils/cloud';
import { formatDateTime } from '../utils/timeFormat';
import { showLoading, hideLoading, showSuccess, showError } from '../utils/uiEnhancements';
import { createTicketStateManager, globalStateEventManager } from '../utils/stateManager';
import { createTicketStateMachine } from '../utils/ticketStateMachine';
// import { isAdmin } from '../config/admin'; // 已弃用
import { getCurrentAdminInfo } from '../utils/adminAuth';

// 声明全局对象
declare const uni: any;
declare const wx: any;

// 项目已简化，不启用地理位置获取功能
// 移除了距离计算相关代码以简化实现

export const useMainStore = defineStore('main', {
  state: () => ({
    activeTicket: null as QueueTicket | null,
    history: [] as QueueTicket[],
    // 确保初始门店对象有正确的id属性
    currentStore: (() => {
      const initialStore = MOCK_STORES[0];
      if (initialStore && !initialStore.id) {
        // 检查是否有_id属性（来自数据库的对象）
        const storeWithId = initialStore as Store & { _id?: string };
        if (storeWithId._id) {
          // 如果使用的是_id字段，创建一个带id字段的副本
          return { ...initialStore, id: storeWithId._id } as Store;
        }
      }
      return initialStore as Store;
    })(),
    // userLocation: null as { lat: number; lng: number } | null, // 已移除地理位置功能
    userProfile: MOCK_USER_PROFILE as UserProfile,
    availableStores: MOCK_STORES as Store[],
    useCloud: true, // 项目已完全基于云开发实现
    cloudTicketId: null as string | null, // 云数据库票据ID
    serviceMenu: SERVICE_MENU as ServiceItem[], // 服务列表（可配置）
    userPhone: '' as string, // 用户手机号
    isAdminUser: false as boolean, // 是否为管理员
    // 过号提醒时间（毫秒）
    overdueWarningTime: 5 * 60 * 1000, // 5分钟
  }),

  getters: {
    hasActiveTicket: (state) => {
      return !!state.activeTicket && state.activeTicket.status === TicketStatus.WAITING;
    },
    
    // sortedStores 已简化，不按距离排序
    sortedStores: (state) => {
      // 返回原始门店列表，不进行距离排序
      return state.availableStores;
    }
  },

  actions: {
    // setUserLocation 已移除，不启用地理位置功能
    // setUserLocation(location: { lat: number; lng: number }) {
    //   this.userLocation = location;
    //   // 自动选择最近的门店
    //   const sorted = this.sortedStores;
    //   if (sorted.length > 0) {
    //     this.currentStore = sorted[0];
    //   }
    // },

    setCurrentStore(store: Store) {
      this.currentStore = store;
    },

    async joinQueue(serviceName: string, servicePrice: number) {
      // 检查用户是否已经有活动的排队票据
      if (this.activeTicket && (this.activeTicket.status === TicketStatus.WAITING || this.activeTicket.status === TicketStatus.CALLED)) {
        showError('您已有正在进行的排队');
        return;
      }
      
      // 获取用户openid用于发送通知
      let userId = '';
      try {
        // 使用云函数获取用户 openid
        const openid = await getUserOpenId();
        if (openid) {
          userId = openid;
        } else {
          // 如果获取 openid 失败，回退到设备标识
          throw new Error('无法获取 openid');
        }
      } catch (e) {
        // 对于未登录用户，使用设备标识作为userId（保持一致性）
        try {
          // 使用新的API替代废弃的getSystemInfoSync
          const systemInfo = uni.getDeviceInfo ? uni.getDeviceInfo() : uni.getSystemInfoSync();
          // 不再添加时间戳，确保ID的一致性
          userId = `device_${systemInfo.brand}_${systemInfo.model}_${systemInfo.system}`.replace(/\s+/g, '_');
        } catch (sysError) {
          // 最后备选方案：使用固定标识
          userId = 'guest_user';
        }
      }
      
      // 同时更新userProfile中的userId，保持一致性
      this.userProfile = {
        ...this.userProfile,
        userId: userId
      };

      // 生成唯一的排队号码
      // 云开发环境下使用更简单的ID生成方式
      let newId = await this.generateUniqueQueueNumber(this.currentStore.id);

      console.log(`[QUEUE] 当前门店信息: ID=${this.currentStore.id}, 名称=${this.currentStore.name}`);
      console.log(`[QUEUE] 当前门店完整信息:`, this.currentStore);
      const newTicket: QueueTicket = {
        id: newId!,
        serviceName: serviceName,
        peopleAhead: INITIAL_QUEUE_COUNT,
        estimatedWaitTime: INITIAL_QUEUE_COUNT * 20,
        status: TicketStatus.WAITING,
        timestamp: Date.now(),
        storeId: this.currentStore.id, // 使用门店ID
        storeName: this.currentStore.name, // 保留门店名称兼容性
        userId: userId // 保存用户ID
      };
      this.activeTicket = newTicket;
      
      // 记录关键业务日志
      console.log(`[QUEUE] 用户${userId}取号成功，票据ID: ${newTicket.id}，服务: ${serviceName}`);
      console.log(`[QUEUE] 准备创建的票据详情:`, newTicket);
      
      // 确保云开发已初始化
      const db = getDB();
      if (!db) {
        console.error('[QUEUE] 云数据库未初始化');
        showError('云服务初始化失败');
        return;
      }
      
      console.log(`[QUEUE] 准备添加票据到云数据库:`, newTicket);
      const cloudId = await cloudAddTicket(newTicket);
      if (cloudId) {
        this.cloudTicketId = cloudId;
        console.log(`[QUEUE] 票据成功添加到云数据库，云ID: ${cloudId}`);
        // 显示成功提示
        showSuccess(`取号成功，您的号码是 ${newTicket.id}`);
        
        // 立即重新加载数据以验证保存成功
        setTimeout(async () => {
          await this.loadFromStorage();
        }, 1000);
        
        return;
      } else {
        console.error('[QUEUE] 保存票据到云数据库失败');
        showError('取号失败，请重试');
      }
    },

    async updateQueueProgress() {
      // 检查票据状态，如果已完成或已叫号则跳过更新
      if (!this.activeTicket) {
        return;
      }
      
      // 检查票据状态
      if (this.activeTicket.status !== TicketStatus.WAITING) {
        return;
      }
      
      // 检查是否过号（超过设定时间未响应）
      const currentTime = Date.now();
      const ticketTime = this.activeTicket.timestamp;
      
      // 过号时间应该是：取号时间 + 预计等待时间 + 过号宽限时间
      // 预计等待时间是 activeTicket.estimatedWaitTime（分钟），需要转换为毫秒
      const estimatedWaitTimeMs = this.activeTicket.estimatedWaitTime * 60 * 1000;
      const overdueTime = ticketTime + estimatedWaitTimeMs + this.overdueWarningTime;
      
      // 如果当前时间已经超过过号时间，则标记为过号
      if (currentTime > overdueTime) {
        console.log(`[QUEUE] 票据${this.activeTicket.id}已过号`);
        this.handleOverdue();
        return;
      }
      
      // 检查是否已过号超过半小时，如果是则自动清理
      if (this.activeTicket.status === TicketStatus.OVERDUE || this.activeTicket.status === TicketStatus.SKIPPED) {
        if (this.activeTicket.overdueTime) {
          const halfHourAgo = currentTime - 30 * 60 * 1000; // 半小时前的时间戳
          if (this.activeTicket.overdueTime < halfHourAgo) {
            // 过号超过半小时，自动清理
            this.activeTicket = null;
            this.cloudTicketId = null;
            console.log(`[QUEUE] 票据过号超过半小时，已自动清理`);
            return;
          }
        }
      }
      
      // 如果剩余时间小于10分钟且大于5分钟，显示提醒（根据规范提前10分钟提醒）
      const timeUntilOverdue = overdueTime - currentTime;
      
      if (timeUntilOverdue <= 10 * 60 * 1000 && timeUntilOverdue > 5 * 60 * 1000) {
        // 显示一次性的提醒，避免重复弹窗
        if (!this.activeTicket.warningShown) {
          uni.showToast({
            title: '您的排号快到了',
            icon: 'none',
            duration: 3000
          });
          // 标记已显示提醒
          this.activeTicket.warningShown = true;
          console.log(`[QUEUE] 已向用户显示过号提醒，票据ID: ${this.activeTicket.id}`);
        }
      }
      
      if (this.activeTicket.peopleAhead > 0) {
        this.activeTicket.peopleAhead -= 1;
        this.activeTicket.estimatedWaitTime = Math.max(0, this.activeTicket.peopleAhead * 20);
        
        // 如果用户前面没人了，提醒用户可以去服务了，但不自动更新状态
        if (this.activeTicket.peopleAhead === 0 && this.activeTicket.status === TicketStatus.WAITING) {
          // 不再自动更新状态为 CALLED，而是提醒用户
          console.log(`[QUEUE] 票据${this.activeTicket.id}前方无人，请前往服务`);
        }
        
        // 同步到存储
        await this.syncTicketToStorage(this.activeTicket);
      }
    },

    async syncTicketToStorage(ticket: QueueTicket) {
      try {
        // 使用云开发同步
        const db = getDB();
        if (db) {
          // 如果有云数据库票据ID，则更新；否则添加新票据
          if (this.cloudTicketId) {
            const result = await updateTicketWithTransaction(this.cloudTicketId, ticket);
            if (!result.success) {
              console.error(`[SYNC] 票据更新失败: ${result.error}`);
            }
            console.log(`[SYNC] 票据更新成功，ID: ${this.cloudTicketId}`);
          } else {
            // 添加新票据到云数据库
            const cloudId = await cloudAddTicket(ticket);
            if (cloudId) {
              this.cloudTicketId = cloudId;
              console.log(`[SYNC] 新票据添加成功，ID: ${cloudId}`);
            } else {
              console.error(`[SYNC] 新票据添加失败`);
            }
          }
        }
      } catch (error) {
        console.error('[SYNC] 票据同步失败:', error);
        showError('数据同步失败');
      }
    },

    async cancelQueue() {
      if (this.activeTicket && this.cloudTicketId) {
        showLoading('正在取消排队...');
        // 使用事务性更新确保状态变更的原子性
        const result = await updateTicketWithTransaction(
          this.cloudTicketId, 
          { status: TicketStatus.CANCELLED },
          this.activeTicket.status // 确保当前状态匹配
        );
        
        hideLoading();
        if (result.success) {
          // 使用状态机验证状态变更
          if (this.activeTicket) {
            const stateMachine = createTicketStateMachine(this.activeTicket.id, this.activeTicket.status);
            if (stateMachine.transitionTo(TicketStatus.CANCELLED)) {
              // 触发状态变更事件
              globalStateEventManager.emitStateChange({
                ticketId: this.activeTicket.id,
                fromState: this.activeTicket.status,
                toState: TicketStatus.CANCELLED,
                timestamp: Date.now(),
                userId: this.activeTicket.userId
              });
              
              const cancelledTicket = { ...this.activeTicket, status: TicketStatus.CANCELLED };
              // 将取消的票据添加到历史记录开头
              this.history.unshift(cancelledTicket);
              // 同步到存储（虽然已经通过事务更新了，但为了保持一致性再调用一次）
              await this.syncTicketToStorage(cancelledTicket);
              this.activeTicket = null;
              this.cloudTicketId = null;
              
              showSuccess('已取消排队');
              console.log(`[QUEUE] 用户取消排队，票据ID: ${cancelledTicket.id}`);
            } else {
              console.error(`[QUEUE] 状态变更验证失败: 从 ${this.activeTicket.status} 到 ${TicketStatus.CANCELLED}`);
              showError('取消排队失败');
              return;
            }
          }
        } else {
          console.error(`[QUEUE] 取消排队失败: ${result.error}`);
          showError('取消排队失败');
        }
      }
    },

    async completeQueue() {
      if (this.activeTicket && this.cloudTicketId) {
        showLoading('正在完成服务...');
        // 使用事务性更新确保状态变更的原子性
        const result = await updateTicketWithTransaction(
          this.cloudTicketId, 
          { status: TicketStatus.COMPLETED, completeTime: Date.now() },
          this.activeTicket.status // 确保当前状态匹配
        );
        
        hideLoading();
        if (result.success) {
          // 使用状态机验证状态变更
          if (this.activeTicket) {
            const stateMachine = createTicketStateMachine(this.activeTicket.id, this.activeTicket.status);
            if (stateMachine.transitionTo(TicketStatus.COMPLETED)) {
              // 触发状态变更事件
              globalStateEventManager.emitStateChange({
                ticketId: this.activeTicket.id,
                fromState: this.activeTicket.status,
                toState: TicketStatus.COMPLETED,
                timestamp: Date.now(),
                userId: this.activeTicket.userId
              });
              
              const completedTicket = { ...this.activeTicket, status: TicketStatus.COMPLETED, completeTime: Date.now() };
              // 将完成的票据添加到历史记录开头
              this.history.unshift(completedTicket);
              // 同步到存储（虽然已经通过事务更新了，但为了保持一致性再调用一次）
              await this.syncTicketToStorage(completedTicket);
              this.activeTicket = null;
              this.cloudTicketId = null;
              
              showSuccess('服务完成');
              console.log(`[QUEUE] 服务完成，票据ID: ${completedTicket.id}`);
            } else {
              console.error(`[QUEUE] 状态变更验证失败: 从 ${this.activeTicket.status} 到 ${TicketStatus.COMPLETED}`);
              showError('完成服务失败');
              return;
            }
          }
        } else {
          console.error(`[QUEUE] 完成服务失败: ${result.error}`);
          showError('完成服务失败');
        }
      }
    },

    // 处理过号
    async handleOverdue() {
      if (this.activeTicket && this.cloudTicketId) {
        showLoading('正在处理过号...');
        // 使用事务性更新确保状态变更的原子性
        const result = await updateTicketWithTransaction(
          this.cloudTicketId, 
          { status: TicketStatus.OVERDUE, overdueTime: Date.now() },
          this.activeTicket.status // 确保当前状态匹配
        );
        
        hideLoading();
        if (result.success) {
          // 使用状态机验证状态变更
          if (this.activeTicket) {
            const stateMachine = createTicketStateMachine(this.activeTicket.id, this.activeTicket.status);
            if (stateMachine.transitionTo(TicketStatus.OVERDUE)) {
              // 触发状态变更事件
              globalStateEventManager.emitStateChange({
                ticketId: this.activeTicket.id,
                fromState: this.activeTicket.status,
                toState: TicketStatus.OVERDUE,
                timestamp: Date.now(),
                userId: this.activeTicket.userId
              });
              
              const overdueTicket = { ...this.activeTicket, status: TicketStatus.OVERDUE, overdueTime: Date.now() };
              // 将过号的票据添加到历史记录开头
              this.history.unshift(overdueTicket);
              // 同步到存储（虽然已经通过事务更新了，但为了保持一致性再调用一次）
              await this.syncTicketToStorage(overdueTicket);
              this.activeTicket = overdueTicket;
              
              showSuccess('您的号码已过号，请重新排队');
              console.log(`[QUEUE] 票据过号处理完成，票据ID: ${overdueTicket.id}`);
            } else {
              console.error(`[QUEUE] 状态变更验证失败: 从 ${this.activeTicket.status} 到 ${TicketStatus.OVERDUE}`);
              showError('过号处理失败');
              return;
            }
          }
        } else {
          console.error(`[QUEUE] 过号处理失败: ${result.error}`);
          showError('过号处理失败');
        }
      }
    },

    // 处理用户重新排队
    async requeue() {
      if (this.activeTicket && (this.activeTicket.status === TicketStatus.OVERDUE || this.activeTicket.status === TicketStatus.SKIPPED)) {
        showLoading('正在重新排队...');
        
        try {
          // 创建一个新的排队票据，状态为waiting
          // 生成唯一的排队号码
          // 云开发环境下使用更简单的ID生成方式
          let newId = `A${Math.floor(Math.random() * 90) + 10}`;

          const newTicket: QueueTicket = {
            id: newId!,
            serviceName: this.activeTicket.serviceName,
            peopleAhead: INITIAL_QUEUE_COUNT,
            estimatedWaitTime: INITIAL_QUEUE_COUNT * 20,
            status: TicketStatus.WAITING,
            timestamp: Date.now(),
            storeId: this.activeTicket.storeId, // 使用原票据的门店ID
            storeName: this.activeTicket.storeName, // 保留门店名称兼容性
            userId: this.activeTicket.userId
          };
          
          // 将原来的过号票据加入历史记录
          this.history.unshift(this.activeTicket);
          await this.syncTicketToStorage(this.activeTicket);
          
          // 设置新的票据为活动票据
          this.activeTicket = newTicket;
          await this.syncTicketToStorage(newTicket);
          
          hideLoading();
          
          // 显示重新排队成功提醒
          showSuccess(`重新排队成功，您的新号码是 ${newTicket.id}`);
          
          console.log(`[QUEUE] 用户重新排队成功，旧票据ID: ${this.activeTicket.id}，新票据ID: ${newTicket.id}`);
        } catch (error) {
          // 隐藏加载提示
          hideLoading();
          
          // 显示错误提示
          showError('重新排队失败，请重试');
          
          console.error('[QUEUE] 重新排队失败:', error);
        }
      }
    },

    // 从存储加载活动票据（仅使用云开发）
    async loadFromStorage() {
      try {
        // 使用云开发
        const db = getDB();
        if (db) {
          // 获取用户ID
          let userId = '';
          try {
            // 优先使用真实的openid
            const openid = await getUserOpenId();
            if (openid) {
              userId = openid;
            } else {
              // 使用设备标识作为userId（保持一致性）
              const systemInfo = uni.getDeviceInfo ? uni.getDeviceInfo() : uni.getSystemInfoSync();
              userId = `device_${systemInfo.brand}_${systemInfo.model}_${systemInfo.system}`.replace(/\s+/g, '_');
            }
          } catch (e) {
            // 最后备选方案：使用固定标识
            userId = 'guest_user';
          }
          
          // 查询用户的活动票据（只查询WAITING和CALLED状态的票据）
          const ticketRes = await db.collection(COLLECTIONS.TICKETS)
            .where({
              userId: userId,
              status: db.command.in(['waiting', 'called'])  // 只查询等待中和已叫号的票据
            })
            .orderBy('timestamp', 'desc')
            .limit(1) // 最多只取一条记录
            .get();
          
          if (ticketRes.data && ticketRes.data.length > 0) {
            // 过滤掉可能包含_openid字段的敏感数据
            const ticketData = ticketRes.data[0];
            if (ticketData._openid) {
              delete ticketData._openid;
            }
            
            this.activeTicket = ticketData as QueueTicket;
            // 更新云数据库票据ID
            this.cloudTicketId = ticketData._id;
            console.log(`[LOAD] 成功加载活动票据，票据ID: ${this.activeTicket.id}`);
          } else {
            this.activeTicket = null;
            this.cloudTicketId = null;
            console.log('[LOAD] 未找到活动票据');
          }
        }
      } catch (error) {
        console.error('[LOAD] 从云数据库加载数据失败', error);
        showError('数据加载失败');
      }
    },

    // 加载服务配置
    async loadServiceConfig() {
      // 使用云开发加载服务配置
      const db = getDB();
      if (db) {
        try {
          // 查询服务配置
          const res = await db.collection('services').get();
          if (res.data && res.data.length > 0) {
            this.serviceMenu = res.data;
            return;
          }
        } catch (error) {
          console.error('从云数据库加载服务配置失败:', error);
        }
      }
      
      // 如果云开发不可用，使用默认配置
      this.serviceMenu = SERVICE_MENU;
    },

    // 加载门店数据
    async loadStoreData() {
      try {
        console.log('[STORE] 开始加载门店数据');
        const db = getDB();
        if (db) {
          const res = await db.collection(COLLECTIONS.STORES).get();
          console.log('[STORE] 从数据库获取门店数据:', res.data?.length || 0, '条记录');
          if (res.data) {
            // 只显示启用的门店
            // 确保所有门店对象都有id属性（处理数据库返回的_id字段）
            const filteredStores = res.data.map(store => ({
              ...store,
              id: store.id || store._id  // 如果没有id字段，使用_id字段
            })).filter(store => store.isActive !== false);
            console.log('[STORE] 过滤后启用门店数量:', filteredStores.length);
            this.availableStores = filteredStores;
            // 如果当前门店不在可用门店列表中，或者当前门店ID为undefined，设置第一个门店为当前门店
            if (!this.currentStore.id || !this.availableStores.some(store => store.id === this.currentStore.id)) {
              if (this.availableStores.length > 0) {
                this.currentStore = this.availableStores[0];
                console.log('[STORE] 当前门店已更新为:', this.currentStore.name);
              }
            }
            console.log('[STORE] 门店数据加载成功，总数量:', this.availableStores.length);
          }
        }
      } catch (error) {
        console.error('[STORE] 加载门店数据失败:', error);
      }
    },

    // 生成唯一的排队号码
    async generateUniqueQueueNumber(storeId: string): Promise<string> {
      const db = getDB();
      if (!db) {
        // 如果无法连接数据库，使用简单方式生成
        return `A${Math.floor(Math.random() * 90) + 10}`;
      }
      
      let newId: string;
      let isUnique = false;
      let attempts = 0;
      const maxAttempts = 100; // 最大尝试次数，防止无限循环
      
      while (!isUnique && attempts < maxAttempts) {
        // 生成类似 A01, A02, ..., A99 的号码
        const num = Math.floor(Math.random() * 90) + 10;
        newId = `A${num}`;
        
        // 检查数据库中是否已存在相同门店的相同号码
        try {
          const res = await db.collection(COLLECTIONS.TICKETS)
            .where({
              id: newId,
              storeId: storeId
            })
            .get();
          
          // 如果没有找到相同号码的票据，则认为是唯一的
          if (!res.data || res.data.length === 0) {
            isUnique = true;
          }
        } catch (error) {
          console.error('[QUEUE] 检查票据号码唯一性失败:', error);
          // 如果查询失败，假设生成的号码是唯一的
          isUnique = true;
        }
        
        attempts++;
      }
      
      if (!isUnique) {
        // 如果达到最大尝试次数仍未生成唯一号码，抛出错误
        throw new Error('无法生成唯一的排队号码，请稍后再试');
      }
      
      return newId!;
    },

    // 保存服务配置
    async saveServiceConfig(services: ServiceItem[]) {
      this.serviceMenu = services;
      
      // 保存到云数据库
      const db = getDB();
      if (db) {
        try {
          // 清空现有服务配置
          await db.collection('services').where({}).remove();
          
          // 添加新的服务配置
          for (const service of services) {
            await db.collection('services').add({
              data: service
            });
          }
          
          console.log('服务配置已同步到云数据库');
        } catch (error) {
          console.error('同步服务配置到云数据库失败:', error);
        }
      }
    },

    // 设置用户手机号并检查管理员权限
    async setUserPhone(phoneNumber: string) {
      this.userPhone = phoneNumber;
      
      // 基于真实用户身份验证管理员权限
      const adminInfo = await getCurrentAdminInfo();
      this.isAdminUser = !!adminInfo;
      
      // 保存到云数据库
      const db = getDB();
      if (db) {
        // 可以在这里添加云数据库保存逻辑
        console.log('用户手机号已设置:', phoneNumber);
      }
      
      console.log('手机号:', phoneNumber, '是否管理员:', this.isAdminUser);
    },

    // 加载手机号
    loadUserPhone() {
      // 从云数据库加载
      const db = getDB();
      if (db) {
        // 可以在这里添加云数据库加载逻辑
        console.log('从云数据库加载用户手机号');
      }
      
      // 如果云开发不可用，使用默认值
      this.userPhone = '';
      this.isAdminUser = false;
    },

    // 清理历史记录（保留最近30条）
    cleanupHistory() {
      if (this.history.length > 30) {
        this.history = this.history.slice(0, 30);
      }
    },

    // 从存储加载历史记录（仅使用云开发）
    async loadHistory() {
      try {
        // 使用云开发
        const db = getDB();
        if (db) {
          // 获取用户ID
          let userId = '';
          try {
            // 检查是否已经有缓存的openid
            if (this.userProfile.userId) {
              userId = this.userProfile.userId;
            } else {
              // 优先使用真实的openid
              const openid = await getUserOpenId();
              if (openid) {
                userId = openid;
                // 缓存openid到userProfile
                this.userProfile = {
                  ...this.userProfile,
                  userId: openid
                };
              } else {
                // 使用设备标识作为userId（保持一致性）
                const systemInfo = uni.getDeviceInfo ? uni.getDeviceInfo() : uni.getSystemInfoSync();
                userId = `device_${systemInfo.brand}_${systemInfo.model}_${systemInfo.system}`.replace(/\s+/g, '_');
              }
            }
          } catch (e) {
            // 最后备选方案：使用固定标识
            userId = 'guest_user';
          }
          
          // 查询用户的历史记录（已完成、取消、过号的票据）
          const historyRes = await db.collection(COLLECTIONS.TICKETS)
            .where({
              userId: userId,
              status: db.command.in(['completed', 'cancelled', 'overdue', 'skipped'])
            })
            .orderBy('timestamp', 'desc')
            .limit(20) // 限制历史记录数量
            .get();
          
          if (historyRes.data) {
            this.history = historyRes.data;
            console.log(`[LOAD] 成功加载历史记录，共${this.history.length}条`);
          } else {
            this.history = [];
            console.log('[LOAD] 未找到历史记录');
          }
        }
      } catch (error) {
        console.error('[LOAD] 从云数据库加载历史记录失败', error);
        uni.showToast({
          title: '历史记录加载失败',
          icon: 'none'
        });
      }
    },

    // 保存用户信息到云数据库
    async saveUserProfile() {
      try {
        const db = getDB();
        if (db) {
          // 获取用户ID
          let userId = '';
          try {
            // 检查是否已经有缓存的openid
            if (this.userProfile.userId) {
              userId = this.userProfile.userId;
            } else {
              // 优先使用真实的openid
              const openid = await getUserOpenId();
              if (openid) {
                userId = openid;
                // 缓存openid到userProfile
                this.userProfile = {
                  ...this.userProfile,
                  userId: openid
                };
              } else {
                // 使用设备标识作为userId（保持一致性）
                const systemInfo = uni.getDeviceInfo ? uni.getDeviceInfo() : uni.getSystemInfoSync();
                userId = `device_${systemInfo.brand}_${systemInfo.model}_${systemInfo.system}`.replace(/\s+/g, '_');
              }
            }
          } catch (e) {
            // 最后备选方案：使用固定标识
            userId = 'guest_user';
          }

          // 查找是否已存在用户记录
          const userRes = await db.collection(COLLECTIONS.USERS)
            .where({
              openid: userId
            })
            .get();

          // 准备用户数据
          const userData: any = {
            openid: userId,
            nickname: this.userProfile.nickname,
            avatarUrl: this.userProfile.avatarUrl,
            updatedAt: db.serverDate()
          };

          if (userRes.data && userRes.data.length > 0) {
            // 更新现有记录
            await db.collection(COLLECTIONS.USERS)
              .doc(userRes.data[0]._id)
              .update({
                data: userData
              });
          } else {
            // 创建新记录
            userData.createdAt = db.serverDate();
            userData.owner = userId; // 设置owner为当前用户
            await db.collection(COLLECTIONS.USERS)
              .add({
                data: userData
              });
          }

          console.log('[SAVE] 用户信息保存成功');
        }
      } catch (error) {
        console.error('[SAVE] 保存用户信息失败', error);
        uni.showToast({
          title: '信息保存失败',
          icon: 'none'
        });
      }
    },

  }
});