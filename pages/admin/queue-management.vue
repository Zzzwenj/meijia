<template>
  <view class="queue-management-page">
    <!-- 门店选择 -->
    <view class="store-selector">
      <text class="selector-label">选择门店:</text>
      <picker 
        mode="selector" 
        :range="storeList" 
        range-key="name" 
        :value="storePickerIndex" 
        @change="onStoreChange"
      >
        <view class="picker-container">
          <text class="selected-store">{{ selectedStoreName || '请选择门店' }}</text>
          <uni-icons type="arrowdown" size="16" color="#999"></uni-icons>
        </view>
      </picker>
    </view>
    

    
    <!-- 统计信息 -->
    <view class="stats-card">
      <view class="stat-item">
        <text class="stat-value">{{ todayCompleted }}</text>
        <text class="stat-label">今日已完成</text>
      </view>
      <view class="stat-item">
        <text class="stat-value">{{ queueList.length }}</text>
        <text class="stat-label">当前排队</text>
      </view>
      <view class="stat-item">
        <text class="stat-value" :class="currentTicket ? 'status-serving' : 'status-idle'">{{ totalProcessed }}</text>
        <text class="stat-label">总处理数</text>
      </view>
    </view>

    <!-- 当前服务中的客户 -->
    <view class="current-ticket-card">
      <view class="card-header">
        <text class="card-title">当前服务</text>
        <text 
          class="status-badge" 
          :class="{ active: !!currentTicket, idle: !currentTicket }"
        >
          {{ currentTicket ? '服务中' : '空闲' }}
        </text>
      </view>
      
      <view v-if="currentTicket" class="current-ticket">
        <view class="ticket-info">
          <text class="ticket-number">{{ currentTicket.id }}</text>
          <text class="service-name">{{ currentTicket.serviceName }}</text>
          <text class="customer-time">{{ formatTimeDisplay(currentTicket.timestamp) }}</text>
        </view>
        <button class="complete-btn" @click="handleComplete">完成服务</button>
      </view>
      <view v-else class="no-ticket">
        <text class="no-ticket-text">暂无服务中的客户</text>
      </view>
    </view>

    <!-- 排队列表 -->
    <view class="queue-section">
      <view class="section-header">
        <text class="section-title">排队列表</text>
        <text class="queue-count">{{ queueList.length }}人</text>
      </view>
      
      <view v-if="queueList.length === 0" class="empty-queue">
        <uni-icons type="checkmarkempty" size="60" color="#E0E0E0"></uni-icons>
        <text class="empty-text">当前无人排队</text>
      </view>

      <view v-else class="queue-list">
        <view 
          v-for="(ticket, index) in queueList" 
          :key="ticket.id"
          class="queue-item"
          :class="{ next: index === 0 }"
        >
          <view class="queue-left">
            <text class="queue-number">{{ ticket.id }}</text>
            <view class="queue-info">
              <text class="queue-service">{{ ticket.serviceName }}</text>
              <text class="queue-time">等待时间: {{ getWaitTime(ticket.timestamp) }}</text>
            </view>
          </view>
          <view class="queue-right">
            <!-- // <view v-if="index === 0" class="next-badge">下一位</view> -->
            <button 
              class="call-btn" 
              :class="{ primary: index === 0 }"
              @click="handleCallNext(ticket, index)"
            >
              {{ index === 0 ? '叫号' : '跳过' }}
            </button>
            <!-- 添加过号按钮 -->
            <button 
              class="skip-btn" 
              @click="handleOverdue(ticket)"
            >
              过号
            </button>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 过号列表 -->
    <view class="queue-section">
      <view class="section-header">
        <text class="section-title">过号列表</text>
        <text class="queue-count">{{ overdueList.length }}人</text>
      </view>
      
      <view v-if="overdueList.length === 0" class="empty-queue">
        <uni-icons type="checkmarkempty" size="60" color="#E0E0E0"></uni-icons>
        <text class="empty-text">暂无过号用户</text>
      </view>

      <view v-else class="queue-list">
        <view 
          v-for="(ticket, index) in overdueList" 
          :key="ticket.id"
          class="queue-item overdue-item"
        >
          <view class="queue-left">
            <text class="queue-number">{{ ticket.id }}</text>
            <view class="queue-info">
              <text class="queue-service">{{ ticket.serviceName }}</text>
              <text class="queue-time">过号时间: {{ getOverdueTime(ticket.overdueTime) }}</text>
            </view>
          </view>
          <view class="queue-right">
            <button 
              class="recall-btn" 
              @click="handleRecall(ticket)"
            >
              重新叫号
            </button>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { onPullDownRefresh } from '@dcloudio/uni-app';
import { useMainStore } from '@/store';
import { TicketStatus } from '@/types';
import { initCloud, getDB, COLLECTIONS, updateTicketWithTransaction, sendNotification, getUserOpenId } from '@/utils/cloud';
import { formatTime, formatFriendlyTime, formatEstimatedWaitTime } from '@/utils/timeFormat';
import { showLoading, hideLoading, showSuccess, showError, showModal } from '@/utils/uiEnhancements';
import { globalStateEventManager } from '@/utils/stateManager';
import { createTicketStateMachine } from '@/utils/ticketStateMachine';
import { checkAdminPermission } from '@/utils/adminAuth';

// 声明全局对象
declare const uni: any;

const currentTicket = ref<any>(null);
const queueList = ref<any[]>([]);
const completedToday = ref<any[]>([]);
const overdueList = ref<any[]>([]); // 过号列表
const storeList = ref<any[]>([]); // 门店列表
const currentStoreId = ref<string>(''); // 当前选择的门店ID
const storePickerIndex = ref<number>(-1); // 门店选择器索引
let refreshTimer: number | null = null;

const currentNumber = computed(() => currentTicket.value?.id || '--');
// 计算今日完成数量
const todayCompleted = computed(() => completedToday.value.length);

// 计算总处理数量
const totalProcessed = computed(() => {
  const queueCount = queueList.value.length;
  const completedCount = completedToday.value.length;
  // 修复：当前服务计数逻辑
  const currentCount = currentTicket.value && currentTicket.value.status === 'called' ? 1 : 0;
  console.log('统计信息计算 - 排队:', queueCount, '完成:', completedCount, '当前服务:', currentCount);
  return completedCount + queueCount + currentCount;
});

// 计算选中的门店名称
const selectedStoreName = computed(() => {
  if (storePickerIndex.value >= 0 && storePickerIndex.value < storeList.value.length) {
    return storeList.value[storePickerIndex.value].name;
  }
  return '';
});



// 加载门店列表
const loadStoreList = async () => {
  try {
    console.log('[ADMIN] 开始加载门店列表');
    const db = getDB();
    if (!db) {
      console.error('[ADMIN] 无法获取数据库实例');
      return;
    }
    
    const res = await db.collection(COLLECTIONS.STORES).get();
    console.log('[ADMIN] 从数据库获取门店数据:', res.data?.length || 0, '条记录');
    // 只显示启用的门店
    const filteredStores = (res.data || []).filter(store => store.isActive !== false);
    console.log('[ADMIN] 过滤后启用门店数量:', filteredStores.length);
    storeList.value = filteredStores;
    
    // 如果还没有选择门店，默认选择第一个启用的门店
    if (!currentStoreId.value && storeList.value.length > 0) {
      // 优先选择isActive为true的门店
      const activeStoreIndex = storeList.value.findIndex(store => store.isActive === true);
      if (activeStoreIndex >= 0) {
        const activeStore = storeList.value[activeStoreIndex];
        currentStoreId.value = activeStore._id;
        storePickerIndex.value = activeStoreIndex;
        console.log('[ADMIN] 默认选择门店:', activeStore.name);
        // 加载数据
        loadQueueData();
      } else {
        // 如果没有明确标记为启用的门店，选择第一个门店
        const firstStore = storeList.value[0];
        currentStoreId.value = firstStore._id;
        storePickerIndex.value = 0;
        console.log('[ADMIN] 默认选择第一个门店:', firstStore.name);
        // 加载数据
        loadQueueData();
      }
    } else if (currentStoreId.value && storeList.value.length > 0) {
      // 如果已经有选择的门店，确保索引正确
      const selectedIndex = storeList.value.findIndex(store => store._id === currentStoreId.value);
      if (selectedIndex >= 0) {
        storePickerIndex.value = selectedIndex;
      }
    }
    console.log('[ADMIN] 门店列表加载完成，总数量:', storeList.value.length);
  } catch (error) {
    console.error('[ADMIN] 加载门店列表失败:', error);
    showError('门店列表加载失败');
  }
};

// 加载排队数据（仅使用云数据库）
// 从云数据库中读取当日票据数据，并按状态分类显示
const loadQueueData = async () => {
  try {
    const db = getDB();
    if (!db) {
      console.error('[ADMIN] 无法获取数据库实例');
      return;
    }
    
    // 如果没有选择门店，不加载数据
    if (!currentStoreId.value) {
      console.warn('[ADMIN] 未选择门店，跳过数据加载');
      return;
    }
    
    // 获取今天的开始时间戳
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();
    
    // 获取明天的开始时间戳
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowTimestamp = tomorrow.getTime();
    
    // 获取当日票据数据（添加过滤条件以提升性能）
    // 只查询当前门店今日的数据，避免全量加载
    // 使用新添加的复合索引 storeId_status_timestamp 提升查询性能
    console.log(`[ADMIN] 查询条件: storeId=${currentStoreId.value}, 今天开始时间=${todayTimestamp}, 今天结束时间=${tomorrowTimestamp}`);
    const res = await db.collection(COLLECTIONS.TICKETS)
      .where({
        storeId: currentStoreId.value, // 按门店过滤
        status: db.command.in(['waiting', 'called', 'completed', 'cancelled', 'overdue', 'skipped']),
        timestamp: db.command.gte(todayTimestamp).and(db.command.lt(tomorrowTimestamp)) // 只获取今日数据
      })
      .orderBy('status', 'asc')
      .orderBy('timestamp', 'desc')
      .get();
    
    // 特殊查询：查找我们刚创建的票据，验证它是否存在于数据库中
    try {
      const specificTicketRes = await db.collection(COLLECTIONS.TICKETS)
        .where({
          id: 'A79'
        })
        .get();
      console.log(`[ADMIN] 特殊查询A79票据结果:`, specificTicketRes.data);
    } catch (err) {
      console.error(`[ADMIN] 特殊查询A79票据失败:`, err);
    }
    console.log(`[ADMIN] 查询结果数量: ${res.data?.length || 0}`);
    if (res.data && res.data.length > 0) {
      console.log(`[ADMIN] 查询结果详情:`);
      res.data.forEach((ticket, index) => {
        console.log(`[ADMIN] 票据 ${index + 1}: ID=${ticket.id}, 状态=${ticket.status}, 用户ID=${ticket.userId}, 时间戳=${ticket.timestamp}`);
      });
    }
          
    const allTickets = res.data || [];
        
    console.log(`[ADMIN] 总票据数量: ${allTickets.length}`);
    // 过滤不同状态的票据
    const newQueueList = allTickets.filter((t: any) => t.status === 'waiting');
    const newCalledList = allTickets.filter((t: any) => t.status === 'called');
    
    // 输出等待中和已叫号的票据详情
    if (newQueueList.length > 0) {
      console.log(`[ADMIN] 等待中票据详情:`);
      newQueueList.forEach((ticket, index) => {
        console.log(`[ADMIN] 等待中票据 ${index + 1}: ID=${ticket.id}, 用户ID=${ticket.userId}, 时间戳=${ticket.timestamp}`);
      });
    }
    
    if (newCalledList.length > 0) {
      console.log(`[ADMIN] 已叫号票据详情:`);
      newCalledList.forEach((ticket, index) => {
        console.log(`[ADMIN] 已叫号票据 ${index + 1}: ID=${ticket.id}, 用户ID=${ticket.userId}, 时间戳=${ticket.timestamp}`);
      });
    }
    
    console.log(`[ADMIN] 等待中票据数量: ${newQueueList.length}`);
    console.log(`[ADMIN] 已叫号票据数量: ${newCalledList.length}`);
    
    // 修复：检查完成时间而不是创建时间，只获取今日的完成数据
    const newCompletedToday = allTickets.filter((t: any) => {
      if (t.status !== 'completed' && t.status !== 'skipped') return false;
          
      // 如果有完成时间，检查是否是今日完成的
      if (t.completeTime) {
        return t.completeTime >= todayTimestamp && t.completeTime < tomorrowTimestamp;
      }
          
      // 如果没有完成时间，回退到检查创建时间
      return t.timestamp >= todayTimestamp && t.timestamp < tomorrowTimestamp;
    });
        
    // 过号列表（包括overdue和skipped状态）
    // 修改：只显示半小时内的过号用户
    const newOverdueList = allTickets.filter((t: any) => {
      if (t.status !== 'overdue' && t.status !== 'skipped') return false;
      
      // 检查过号时间是否在半小时内
      if (t.overdueTime) {
        const halfHourAgo = Date.now() - 30 * 60 * 1000; // 半小时前的时间戳
        return t.overdueTime >= halfHourAgo;
      }
      
      // 如果没有过号时间，回退到检查创建时间
      return t.timestamp >= todayTimestamp && t.timestamp < tomorrowTimestamp;
    });
        
    // 更新数据（避免重复数据）
    queueList.value = newQueueList;
    completedToday.value = newCompletedToday;
    overdueList.value = newOverdueList;
        
    // 设置当前服务中的票据
    if (newCalledList.length > 0) {
      // 确保只设置一个当前服务票据
      currentTicket.value = newCalledList[0];
    } else {
      currentTicket.value = null;
    }
        
    console.log(`[ADMIN] 数据加载完成，门店:${currentStoreId.value}，排队:${newQueueList.length}，服务中:${newCalledList.length}，完成:${newCompletedToday.length}，过号:${newOverdueList.length}`);
  } catch (error) {
    console.error('[ADMIN] 加载排队数据失败:', error);
    showError('数据加载失败');
  }
};



// 切换门店
const switchStore = (storeId: string) => {
  currentStoreId.value = storeId;
  loadQueueData();
};

// 门店选择改变
const onStoreChange = (e: any) => {
  const selectedIndex = e.detail.value;
  storePickerIndex.value = selectedIndex;
  
  if (selectedIndex >= 0 && selectedIndex < storeList.value.length) {
    const selectedStore = storeList.value[selectedIndex];
    currentStoreId.value = selectedStore._id;
    loadQueueData();
  }
};

const loadTickets = async () => {
  try {
    const db = getDB();
    if (!db) {
      console.error('数据库未初始化');
      return;
    }
    
    console.log('=== 开始加载用户端排队数据 ===');
    // 获取所有等待中的票据（包括waiting和called状态）
    const res = await db.collection(COLLECTIONS.TICKETS)
      .where({
        status: db.command.in(['waiting', 'called'])
      })
      .orderBy('timestamp', 'asc')
      .get();
    
    console.log('数据库查询结果:', res);
    if (res.data) {
      tickets.value = res.data;
      console.log('加载票据数据:', tickets.value);
      console.log('票据数量:', tickets.value.length);
    }
    console.log('=== 用户端排队数据加载完成 ===');
  } catch (error) {
    console.error('加载票据失败:', error);
  }
};

// 叫下一个号
const handleCallNext = async (ticket: any, index: number) => {
  // 检查票据当前状态，如果已经是called状态则直接处理
  if (ticket.status === TicketStatus.CALLED) {
    currentTicket.value = ticket;
    
    showSuccess(`已叫号 ${ticket.id}`);
    console.log(`[ADMIN] 票据已是叫号状态，票据ID: ${ticket.id}`);
    return;
  }
  
  if (index === 0 && currentTicket.value) {
    const confirm = await showModal({
      title: '提示',
      content: '当前有正在服务的客户，是否完成当前服务？'
    });
    if (confirm) {
      await handleComplete();
      setTimeout(() => callTicket(ticket), 300);
    }
  } else if (index === 0) {
    callTicket(ticket);
  } else {
    // 处理跳过逻辑
    await skipTicket(ticket);
  }
};

// 跳过某个排队号
const skipTicket = async (ticket: any) => {
  // 使用状态机验证状态变更
  const stateMachine = createTicketStateMachine(ticket.id, ticket.status);
  if (!stateMachine.transitionTo(TicketStatus.SKIPPED)) {
    showError(`非法的状态迁移: 从 ${ticket.status} 到 ${TicketStatus.SKIPPED}`);
    return;
  }
  
  // 使用事务性更新确保状态变更的原子性
  const result = await updateTicketWithTransaction(
    ticket._id, 
    { status: TicketStatus.SKIPPED },
    ticket.status // 确保当前状态匹配
  );
  
  if (result.success) {
    ticket.status = TicketStatus.SKIPPED;
    
    // 触发状态变更事件
    globalStateEventManager.emitStateChange({
      ticketId: ticket.id,
      fromState: ticket.status,
      toState: TicketStatus.SKIPPED,
      timestamp: Date.now()
    });
    
    // 从排队列表移除
    queueList.value = queueList.value.filter(t => t.id !== ticket.id);
    
    showSuccess(`已跳过 ${ticket.id}`);
  } else {
    console.error(`[ADMIN] 跳过失败: ${result.error}`);
    showError(`跳过失败: ${result.error}`);
  }
};

// 过号处理
// 当用户未及时响应叫号时，标记为过号状态
const handleOverdue = async (ticket: any) => {
  const confirm = await showModal({
    title: '确认过号',
    content: `确定将号码 ${ticket.id} 标记为过号吗？过号后用户需要重新排队。`
  });
  if (confirm) {
    // 使用状态机验证状态变更
    const stateMachine = createTicketStateMachine(ticket.id, ticket.status);
    if (!stateMachine.transitionTo(TicketStatus.OVERDUE)) {
      showError(`非法的状态迁移: 从 ${ticket.status} 到 ${TicketStatus.OVERDUE}`);
      return;
    }
    
    // 使用事务性更新确保状态变更的原子性
    const result = await updateTicketWithTransaction(
      ticket._id, 
      { status: TicketStatus.OVERDUE, overdueTime: Date.now() },
      ticket.status // 确保当前状态匹配
    );
    
    if (result.success) {
      ticket.status = TicketStatus.OVERDUE;
      ticket.overdueTime = Date.now(); // 记录过号时间
          
      // 触发状态变更事件
      globalStateEventManager.emitStateChange({
        ticketId: ticket.id,
        fromState: ticket.status,
        toState: TicketStatus.OVERDUE,
        timestamp: Date.now()
      });
      
      // 从排队列表移除
      queueList.value = queueList.value.filter(t => t.id !== ticket.id);
      // 添加到过号列表
      overdueList.value.push(ticket);
          
      showSuccess(`已标记为过号 ${ticket.id}`);
          
      console.log(`[ADMIN] 票据标记为过号，ID: ${ticket.id}`);
    } else {
      console.error(`[ADMIN] 标记过号失败: ${result.error}`);
      showError(`标记过号失败: ${result.error}`);
    }
  }
};

// 重新排队处理（允许过号用户重新排队）
// 将过号用户重新加入排队列表，更新状态为等待
const handleRecall = async (ticket: any) => {
  const confirm = await showModal({
    title: '重新排队',
    content: `确定要让 ${ticket.id} 重新排队吗？用户将回到排队列表。`
  });
  if (confirm) {
    // 显示加载提示
    showLoading('正在重新叫号...');
        
    try {
      // 使用状态机验证状态变更
      const stateMachine = createTicketStateMachine(ticket.id, ticket.status);
      if (!stateMachine.transitionTo(TicketStatus.WAITING)) {
        showError(`非法的状态迁移: 从 ${ticket.status} 到 ${TicketStatus.WAITING}`);
        hideLoading();
        return;
      }
      
      // 使用事务性更新确保状态变更的原子性
      // 从overdue状态应该先回到waiting状态，然后再叫号
      const updates: any = { status: TicketStatus.WAITING };
      if (ticket.overdueTime) {
        updates.overdueTime = null; // 重置过号时间
      }
      
      const result = await updateTicketWithTransaction(
        ticket._id, 
        updates,
        ticket.status // 确保当前状态匹配
      );
      
      if (result.success) {
        ticket.status = TicketStatus.WAITING;
        // 如果之前是overdue状态，重置过号时间
        if (ticket.overdueTime) {
          delete ticket.overdueTime;
        }
        
        // 触发状态变更事件
        globalStateEventManager.emitStateChange({
          ticketId: ticket.id,
          fromState: ticket.status,
          toState: TicketStatus.WAITING,
          timestamp: Date.now()
        });
          
        // 添加到排队列表
        queueList.value.push(ticket);
          
        // 从过号列表移除
        overdueList.value = overdueList.value.filter(t => t.id !== ticket.id);
          
        // 隐藏加载提示
        hideLoading();
          
        // 提示用户重新排队成功
        console.log(`[ADMIN] 重新排队成功，票据ID: ${ticket.id}`);
        showSuccess(`已重新排队 ${ticket.id}，请在排队列表中叫号`);
      } else {
        // 隐藏加载提示
        hideLoading();
            
        console.error(`[ADMIN] 重新叫号失败: ${result.error}`);
        showError(`重新叫号失败: ${result.error}`);
      }
    } catch (error) {
      // 隐藏加载提示
      hideLoading();
          
      console.error('[ADMIN] 重新叫号失败:', error);
      showError('重新叫号失败');
    }
  }
};

// 叫号
// 更新票据状态为'called'，并通知用户
const callTicket = async (ticket: any) => {
  // 显示加载提示
  showLoading('正在叫号...');
      
  try {
    // 检查票据当前状态，如果已经是called状态则直接处理
    if (ticket.status === TicketStatus.CALLED) {
      currentTicket.value = ticket;
      
      // 隐藏加载提示
      hideLoading();
        
      showSuccess(`已叫号 ${ticket.id}`);
      console.log(`[ADMIN] 票据已是叫号状态，票据ID: ${ticket.id}`);
      return;
    }
    
    // 使用状态机验证状态变更
    const stateMachine = createTicketStateMachine(ticket.id, ticket.status);
    if (!stateMachine.transitionTo(TicketStatus.CALLED)) {
      showError(`非法的状态迁移: 从 ${ticket.status} 到 ${TicketStatus.CALLED}`);
      hideLoading();
      return;
    }
    
    // 使用事务性更新确保状态变更的原子性
    const result = await updateTicketWithTransaction(
      ticket._id, 
      { status: TicketStatus.CALLED, calledTime: Date.now() },
      ticket.status // 确保当前状态匹配
    );
    
    if (result.success) {
      currentTicket.value = ticket;
      ticket.status = TicketStatus.CALLED;
      ticket.calledTime = Date.now(); // 记录叫号时间
      
      // 触发状态变更事件
      globalStateEventManager.emitStateChange({
        ticketId: ticket.id,
        fromState: ticket.status,
        toState: TicketStatus.CALLED,
        timestamp: Date.now()
      });
      
      // 从排队列表移除
      queueList.value = queueList.value.filter(t => t.id !== ticket.id);
        
      // 发送微信通知
      const notificationResult = await sendNotification(ticket);
        
      // 隐藏加载提示
      hideLoading();
        
      if (notificationResult.success) {
        console.log(`[ADMIN] 叫号成功，票据ID: ${ticket.id}`);
        showSuccess(`已叫号 ${ticket.id}`);
      } else {
        console.warn(`[ADMIN] 叫号成功但通知发送失败，票据ID: ${ticket.id}`);
        showSuccess(`已叫号 ${ticket.id}`);
      }
    } else {
      // 隐藏加载提示
      hideLoading();
          
      console.error(`[ADMIN] 叫号失败: ${result.error}`);
      showError(`叫号失败: ${result.error}`);
    }
  } catch (error) {
    // 隐藏加载提示
    hideLoading();
        
    console.error('[ADMIN] 叫号失败:', error);
    showError('叫号失败');
  }
};

// 完成服务
const handleComplete = async () => {
  if (!currentTicket.value) {
    return;
  }
      
  // 显示加载提示
  showLoading('正在完成服务...');
      
  try {
    // 使用状态机验证状态变更
    const ticketToUpdate = currentTicket.value;
    const stateMachine = createTicketStateMachine(ticketToUpdate.id, ticketToUpdate.status);
    if (!stateMachine.transitionTo('completed')) {
      showError(`非法的状态迁移: 从 ${ticketToUpdate.status} 到 completed`);
      hideLoading();
      return;
    }
    
    // 使用事务性更新确保状态变更的原子性
    const result = await updateTicketWithTransaction(
      ticketToUpdate._id, 
      { status: 'completed', completeTime: Date.now() },
      ticketToUpdate.status // 确保当前状态匹配
    );
    
    if (result.success) {
      ticketToUpdate.status = 'completed';
      ticketToUpdate.completeTime = Date.now(); // 添加完成时间
        
      // 触发状态变更事件
      globalStateEventManager.emitStateChange({
        ticketId: ticketToUpdate.id,
        fromState: ticketToUpdate.status,
        toState: 'completed',
        timestamp: Date.now()
      });
        
      // 添加到今日完成列表（避免重复添加）
      const exists = completedToday.value.some(item => item._id === ticketToUpdate._id);
      if (!exists) {
        completedToday.value.unshift(ticketToUpdate);
      }
        
      // 隐藏加载提示
      hideLoading();
        
      showSuccess('服务完成');
        
      console.log(`[ADMIN] 服务完成，票据ID: ${ticketToUpdate.id}`);
        
      // 清空当前服务票据
      currentTicket.value = null;
        
      // 重新加载数据以确保UI同步
      setTimeout(() => {
        loadQueueData();
      }, 1000);
        
      // 增加第二次刷新以确保数据同步
      setTimeout(() => {
        loadQueueData();
      }, 3000);
    } else {
      // 隐藏加载提示
      hideLoading();
          
      console.error(`[ADMIN] 完成服务失败: ${result.error}`);
      showError(`完成服务失败: ${result.error}`);
    }
  } catch (error) {
    // 隐藏加载提示
    hideLoading();
        
    console.error('[ADMIN] 完成服务失败:', error);
    showError('完成服务失败');
  }
};

// 更新票据到存储（仅使用云数据库）
const updateTicketInStorage = async (ticket: any) => {
  try {
    // 使用云数据库
    const db = getDB();
    if (db) {
      // 如果票据有_id，则更新；否则添加新票据
      if (ticket._id) {
        // 过滤掉可能存在的敏感字段
        const { _openid, _id, ...filteredTicket } = ticket;
            
        await db.collection(COLLECTIONS.TICKETS).doc(ticket._id).update({
          data: {
            ...filteredTicket,
            updateTime: db.serverDate()
          }
        });
        console.log(`[ADMIN] 票据更新成功，ID: ${ticket._id}`);
      } else {
        // 过滤掉可能存在的敏感字段
        const { _openid, _id, ...filteredTicket } = ticket;
            
        const res = await db.collection(COLLECTIONS.TICKETS).add({
          data: {
            ...filteredTicket,
            createTime: db.serverDate()
          }
        });
        // 更新票据的_id
        ticket._id = res._id;
        console.log(`[ADMIN] 新票据添加成功，ID: ${ticket._id}`);
      }
    } else {
      console.log('[ADMIN] 云开发未启用，无法更新票据');
    }
  } catch (error) {
    console.error('[ADMIN] 更新票据到云数据库失败:', error);
    uni.showToast({
      title: '数据更新失败',
      icon: 'none'
    });
  }
};

// 页面加载时初始化数据
onMounted(async () => {
  console.log('=== 管理页面挂载，开始初始化数据 ===');
  
  // 临时屏蔽管理员权限验证（测试阶段）
  // const openid = await getUserOpenId();
  // if (!openid) {
  //   console.warn('[ADMIN] 无法获取用户openid');
  //   uni.showToast({
  //     title: '登录失败，请重试',
  //     icon: 'none'
  //   });
  //   // 返回登录页面
  //   uni.redirectTo({
  //     url: '/pages/admin/index'
  //   });
  //   return;
  // }
  // 
  // // 验证管理员权限
  // const adminInfo = await checkAdminPermission(openid);
  // if (!adminInfo) {
  //   console.warn('[ADMIN] 用户无管理员权限');
  //   uni.showToast({
  //     title: '无管理员权限',
  //     icon: 'none'
  //   });
  //   // 返回登录页面
  //   uni.redirectTo({
  //     url: '/pages/admin/index'
  //   });
  //   return;
  // }
  // 
  // console.log('[ADMIN] 管理员权限验证成功:', adminInfo.nickname);
  console.log('[ADMIN] 临时跳过管理员权限验证（测试阶段）');
  
  // 初始化云开发
  const cloudEnabled = initCloud();
  if (!cloudEnabled) {
    uni.showToast({
      title: '云服务未启用',
      icon: 'none'
    });
    return;
  }
  
  // 加载门店列表
  await loadStoreList();
  
  // 加载初始数据
  await loadQueueData();
  
  // 启动定时刷新
  refreshTimer = setInterval(async () => {
    console.log('=== 定时刷新管理页面数据 ===');
    await loadQueueData();
    console.log('=== 定时刷新完成 ===');
  }, 15000); // 每15秒刷新一次，减少频率
  
  console.log('[ADMIN] 添加门店数据更新事件监听器');
  // 监听门店数据更新事件
  uni.$on('storeDataUpdated', loadStoreList);
  console.log('[ADMIN] 门店数据更新事件监听器添加完成');
  
  console.log('=== 管理页面初始化完成 ===');
});

// 页面显示时重新加载数据
onShow(async () => {
  console.log('[ADMIN] 页面显示，重新加载门店数据');
  await loadStoreList();
  await loadQueueData();
});

onUnmounted(() => {
  if (refreshTimer) {
    clearInterval(refreshTimer);
  }
  console.log('[ADMIN] 移除门店数据更新事件监听器');
  // 移除事件监听
  uni.$off('storeDataUpdated', loadStoreList);
  console.log('[ADMIN] 门店数据更新事件监听器移除完成');
});

// 刷新数据
// 下拉刷新处理
const onPullDownRefresh = async () => {
  console.log('执行下拉刷新');
  await loadQueueData();
  
  // 停止下拉刷新动画
  uni.stopPullDownRefresh();
};

// 判断是否是今天
const isToday = (timestamp: number) => {
  const today = new Date();
  const date = new Date(timestamp);
  return today.toDateString() === date.toDateString();
};

// 格式化时间
const formatTimeDisplay = (timestamp: number) => {
  return formatTime(timestamp);
};

// 计算等待时间（使用更友好的显示）
const getWaitTime = (timestamp: number) => {
  const now = Date.now();
  const diff = Math.floor((now - timestamp) / 60000);
  return formatEstimatedWaitTime(diff);
};

// 计算过号时间（使用更友好的显示）
const getOverdueTime = (overdueTimestamp: number) => {
  if (!overdueTimestamp) return '未知';
  return formatFriendlyTime(overdueTimestamp);
};

</script>

<style scoped>
.queue-management-page {
  min-height: 100vh;
  background: #F5F5F5;
  padding: 0 32rpx 140rpx; /* 调整padding，移除顶部padding */
}

/* 门店选择器 */
.store-selector {
  background: #FFF;
  border-radius: 24rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.selector-label {
  font-size: 28rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 16rpx;
  display: block;
}

.picker-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx;
  background: #F5F5F5;
  border-radius: 16rpx;
}

.selected-store {
  font-size: 28rpx;
  color: #333;
}

/* 当前票据 */
.current-ticket-card {
  background: #FFF;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.card-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.status-badge {
  padding: 8rpx 24rpx;
  border-radius: 50rpx;
  font-size: 24rpx;
}

.status-badge.active {
  background: #E6F7FF;
  color: #1890FF;
}

.status-badge.idle {
  background: #F5F5F5;
  color: #999;
}

.current-ticket {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #F8F8F8;
  border-radius: 16rpx;
  padding: 32rpx;
}

.ticket-info {
  display: flex;
  flex-direction: column;
}

.ticket-number {
  font-size: 48rpx;
  font-weight: bold;
  color: #FF69B4;
  margin-bottom: 8rpx;
}

.service-name {
  font-size: 28rpx;
  color: #333;
  margin-bottom: 4rpx;
}

.customer-time {
  font-size: 24rpx;
  color: #999;
}

.complete-btn {
  background: #52C41A;
  color: #FFF;
  padding: 16rpx 48rpx;
  border-radius: 50rpx;
  font-size: 28rpx;
  border: none;
  margin: 0rpx;
}

.no-ticket {
  text-align: center;
  padding: 64rpx 0;
}

.no-ticket-text {
  font-size: 28rpx;
  color: #999;
}

/* 统计信息卡片 */
.stats-card {
  background: #FFE5F0; /* 改为粉色背景 */
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  display: flex;
  justify-content: space-around;
  text-align: center;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-value {
  font-size: 40rpx;
  font-weight: bold;
  color: #FF69B4;
  margin-bottom: 8rpx;
}

.stat-value.status-serving {
  color: #52C41A; /* 服务中用绿色 */
}

.stat-value.status-idle {
  color: #999; /* 空闲用灰色 */
}

.stat-label {
  font-size: 24rpx;
  color: #999;
}

/* 排队列表 */
.queue-section {
  background: #FFF;
  border-radius: 24rpx;
  padding: 32rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  margin-top: 20rpx
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.queue-count {
  font-size: 24rpx;
  color: #FF69B4;
  background: #FFE5F0;
  padding: 8rpx 16rpx;
  border-radius: 50rpx;
}

.empty-queue {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 0;
}

.empty-text {
  font-size: 28rpx;
  color: #999;
  margin-top: 24rpx;
}

.queue-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.queue-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #F8F8F8;
  border-radius: 16rpx;
  padding: 24rpx;
  border: 2rpx solid transparent;
}

.queue-item.next {
  background: #FFF5F9;
  border-color: #FF69B4;
}

.queue-left {
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.queue-number {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  min-width: 80rpx;
}

.queue-info {
  display: flex;
  flex-direction: column;
}

.queue-service {
  font-size: 28rpx;
  color: #333;
  margin-bottom: 4rpx;
}

.queue-time {
  font-size: 24rpx;
  color: #999;
}

.queue-right {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.next-badge {
  background: #FF69B4;
  color: #FFF;
  padding: 4rpx 16rpx;
  border-radius: 8rpx;
  font-size: 20rpx;
}

.call-btn {
  background: #F0F0F0;
  color: #666;
  padding: 12rpx 32rpx;
  border-radius: 50rpx;
  font-size: 24rpx;
  border: none;
}

.call-btn.primary {
  background: #FF69B4;
  color: #FFF;
}

.skip-btn {
  background: #FF4D4F;
  color: #FFF;
  padding: 12rpx 32rpx;
  border-radius: 50rpx;
  font-size: 24rpx;
  border: none;
}

.recall-btn {
  background: #1890FF;
  color: #FFF;
  padding: 12rpx 32rpx;
  border-radius: 50rpx;
  font-size: 24rpx;
  border: none;
}

.overdue-item {
  background: #FFF5F5;
  border-color: #FF4D4F;
}
</style>