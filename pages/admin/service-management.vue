<template>
  <view class="service-management-page">
    <view class="service-list">
      <view 
        v-for="(service, index) in serviceList" 
        :key="service.id"
        class="service-item"
      >
        <view class="service-main">
          <view class="service-info">
            <text class="service-name">{{ service.name }}</text>
            <text class="service-desc">{{ service.description }}</text>
            <view class="service-meta">
              <text class="meta-item">¥{{ service.price }}</text>
              <text class="meta-item">{{ service.duration }}分钟</text>
              <text class="meta-item category">{{ service.category }}</text>
            </view>
          </view>
          <view class="service-actions">
            <button class="action-btn edit" @click="handleEdit(service, index)">
              <uni-icons type="compose" size="18" color="#1890FF"></uni-icons>
            </button>
            <button class="action-btn delete" @click="handleDelete(index)">
              <uni-icons type="trash" size="18" color="#FF4D4F"></uni-icons>
            </button>
          </view>
        </view>
      </view>
    </view>

    <!-- 添加套餐按钮（浮动） -->
    <view class="float-add-btn" @click="handleAddService">
      <uni-icons type="plusempty" size="28" color="#FFF"></uni-icons>
    </view>

    <!-- 编辑弹窗 -->
    <uni-popup ref="editPopup" type="bottom" :safe-area="true">
      <view class="edit-modal">
        <view class="modal-header">
          <text class="modal-title">{{ editingIndex === -1 ? '添加套餐' : '编辑套餐' }}</text>
          <uni-icons type="closeempty" size="24" color="#999" @click="closeEdit"></uni-icons>
        </view>
        
        <view class="form">
          <view class="form-item">
            <text class="label">套餐名称</text>
            <input v-model="editForm.name" class="input" placeholder="请输入套餐名称" />
          </view>
          
          <view class="form-item">
            <text class="label">套餐描述</text>
            <textarea 
              v-model="editForm.description" 
              class="textarea" 
              placeholder="请输入套餐描述"
              :maxlength="200"
            ></textarea>
          </view>
          
          <view class="form-item">
            <text class="label">价格（元）</text>
            <input 
              v-model.number="editForm.price" 
              type="digit" 
              class="input" 
              placeholder="请输入价格" 
            />
          </view>
          
          <view class="form-item">
            <text class="label">时长（分钟）</text>
            <input 
              v-model.number="editForm.duration" 
              type="number" 
              class="input" 
              placeholder="请输入服务时长" 
            />
          </view>
          
          <view class="form-item">
            <text class="label">分类</text>
            <picker 
              :value="categoryIndex" 
              :range="categoryOptions" 
              range-key="label"
              @change="onCategoryChange"
            >
              <view class="picker">
                {{ editForm.category || '请选择分类' }}
                <uni-icons type="down" size="16" color="#999"></uni-icons>
              </view>
            </picker>
          </view>
          
          <view class="form-item">
            <text class="label">套餐图片</text>
            <view class="image-upload">
              <image 
                v-if="editForm.imageUrl" 
                :src="editForm.imageUrl" 
                class="uploaded-image" 
                mode="aspectFill"
                @click="chooseImage"
              />
              <view 
                v-else 
                class="upload-placeholder" 
                @click="chooseImage"
              >
                <uni-icons type="camera" size="40" color="#999"></uni-icons>
                <text class="upload-text">上传图片</text>
              </view>
              <button 
                v-if="editForm.imageUrl" 
                class="remove-image-btn" 
                @click="removeImage"
              >
                删除图片
              </button>
            </view>
          </view>
        </view>

        <view class="modal-footer">
          <button class="btn cancel-btn" @click="closeEdit">取消</button>
          <button class="btn save-btn" @click="handleSave">保存</button>
        </view>
      </view>
    </uni-popup>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useMainStore } from '@/store';
import type { ServiceItem } from '@/types';
import { ServiceCategory } from '@/types';

const store = useMainStore();
const editPopup = ref<any>(null);
const editingIndex = ref(-1);
const serviceList = ref<ServiceItem[]>([]);

const categoryOptions = [
  { label: '美甲', value: ServiceCategory.NAILS },
  { label: '美睫', value: ServiceCategory.LASHES }
];

const editForm = ref({
  id: '',
  name: '',
  description: '',
  price: 0,
  duration: 0,
  category: '',
  imageUrl: ''
});

const categoryIndex = computed(() => {
  return categoryOptions.findIndex(opt => opt.value === editForm.value.category);
});

// 加载服务列表
onMounted(() => {
  store.loadServiceConfig();
  serviceList.value = [...store.serviceMenu];
});

// 添加服务
const handleAddService = () => {
  editingIndex.value = -1;
  editForm.value = {
    id: Date.now().toString(),
    name: '',
    description: '',
    price: 0,
    duration: 60,
    category: ServiceCategory.NAILS,
    imageUrl: 'https://picsum.photos/400/400?random=' + Date.now()
  };
  editPopup.value?.open();
};

// 编辑服务
const handleEdit = (service: ServiceItem, index: number) => {
  editingIndex.value = index;
  editForm.value = { ...service };
  editPopup.value?.open();
};

// 删除服务
const handleDelete = (index: number) => {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这个套餐吗？',
    success: (res) => {
      if (res.confirm) {
        serviceList.value.splice(index, 1);
        store.saveServiceConfig(serviceList.value);
        uni.showToast({
          title: '删除成功',
          icon: 'success'
        });
      }
    }
  });
};

// 保存
const handleSave = () => {
  if (!editForm.value.name) {
    uni.showToast({
      title: '请输入套餐名称',
      icon: 'none'
    });
    return;
  }
  
  if (editForm.value.price <= 0) {
    uni.showToast({
      title: '请输入正确的价格',
      icon: 'none'
    });
    return;
  }

  const service: ServiceItem = {
    id: editForm.value.id || Date.now().toString(),
    name: editForm.value.name,
    description: editForm.value.description,
    price: editForm.value.price,
    duration: editForm.value.duration,
    category: editForm.value.category as any,
    imageUrl: editForm.value.imageUrl || 'https://picsum.photos/400/400?random=' + Date.now()
  };

  if (editingIndex.value === -1) {
    // 添加
    serviceList.value.push(service);
  } else {
    // 编辑
    serviceList.value[editingIndex.value] = service;
  }

  store.saveServiceConfig(serviceList.value);
  
  uni.showToast({
    title: '保存成功',
    icon: 'success'
  });
  
  closeEdit();
};

// 关闭编辑
const closeEdit = () => {
  editPopup.value?.close();
};

// 分类选择
const onCategoryChange = (e: any) => {
  editForm.value.category = categoryOptions[e.detail.value].value;
};

// 选择图片
const chooseImage = () => {
  uni.showActionSheet({
    itemList: ['拍照', '从相册选择'],
    success: (res) => {
      const sourceType = res.tapIndex === 0 ? ['camera'] : ['album'];
      
      uni.chooseImage({
        count: 1,
        sourceType: sourceType,
        success: (chooseRes) => {
          const tempFilePath = chooseRes.tempFilePaths[0];
          
          // 模拟上传图片（实际项目中这里应该上传到服务器）
          // 这里我们直接使用本地路径作为示例
          editForm.value.imageUrl = tempFilePath;
          
          uni.showToast({
            title: '图片选择成功',
            icon: 'success'
          });
        },
        fail: (err) => {
          console.error('[ServiceManagement] 选择图片失败:', err);
          uni.showToast({
            title: '选择图片失败',
            icon: 'none'
          });
        }
      });
    }
  });
};

// 删除图片
const removeImage = () => {
  editForm.value.imageUrl = '';
  uni.showToast({
    title: '图片已删除',
    icon: 'success'
  });
};
</script>

<style scoped>
.service-management-page {
  min-height: 100vh;
  background: #F5F5F5;
  padding: 0 32rpx 140rpx; /* 统一padding设置，移除顶部padding，与排队叫号页面保持一致 */
}

.service-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.service-item {
  background: #FFF;
  border-radius: 24rpx;
  padding: 32rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.service-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.service-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.service-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.service-desc {
  font-size: 24rpx;
  color: #666;
  line-height: 1.6;
}

.service-meta {
  display: flex;
  gap: 24rpx;
  margin-top: 8rpx;
}

.meta-item {
  font-size: 24rpx;
  color: #999;
  padding: 4rpx 16rpx;
  background: #F5F5F5;
  border-radius: 8rpx;
}

.meta-item.category {
  background: #FFE5F0;
  color: #FF69B4;
}

.service-actions {
  display: flex;
  gap: 16rpx;
}

.action-btn {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  padding: 0;
}

.action-btn.edit {
  background: #E6F7FF;
}

.action-btn.delete {
  background: #FFF1F0;
}

/* 浮动添加按钮 */
.float-add-btn {
  position: fixed;
  bottom: 100rpx; /* 统一底部距离，与排队叫号页面保持一致 */
  right: 40rpx;
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: #FF69B4;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 20rpx rgba(255, 105, 180, 0.4);
  z-index: 999;
}

/* 编辑弹窗 */
.edit-modal {
  background: #FFF;
  border-radius: 32rpx 32rpx 0 0;
  padding: 32rpx;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32rpx;
}

.modal-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}

.form {
  flex: 1;
  overflow-y: auto;
}

.form-item {
  margin-bottom: 32rpx;
}

.label {
  display: block;
  font-size: 28rpx;
  color: #333;
  margin-bottom: 16rpx;
  font-weight: 500;
}

.input,
.textarea,
.picker {
  width: 100%;
  background: #F5F5F5;
  border-radius: 16rpx;
  padding: 24rpx;
  font-size: 28rpx;
  color: #333;
}

.textarea {
  min-height: 160rpx;
}

.picker {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.image-upload {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rpx;
}

.upload-placeholder {
  width: 200rpx;
  height: 200rpx;
  background: #F5F5F5;
  border-radius: 16rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  border: 2rpx dashed #DDD;
}

.upload-text {
  font-size: 24rpx;
  color: #999;
}

.uploaded-image {
  width: 200rpx;
  height: 200rpx;
  border-radius: 16rpx;
  border: 2rpx solid #EEE;
}

.remove-image-btn {
  background: #FF4D4F;
  color: #FFF;
  padding: 16rpx 32rpx;
  border-radius: 8rpx;
  font-size: 24rpx;
  border: none;
}

.modal-footer {
  display: flex;
  gap: 24rpx;
  margin-top: 32rpx;
  padding-top: 32rpx;
  border-top: 1px solid #F0F0F0;
}

.btn {
  flex: 1;
  height: 88rpx;
  border-radius: 16rpx;
  font-size: 32rpx;
  font-weight: bold;
  border: none;
}

.cancel-btn {
  background: #F5F5F5;
  color: #666;
}

.save-btn {
  background: #FF69B4;
  color: #FFF;
}
</style>