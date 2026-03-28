/**
 * 时间格式化工具类
 * 用于将时间戳转换为更友好的显示格式
 */

/**
 * 格式化时间戳为友好的时间显示（精确到分钟）
 * @param timestamp 时间戳（毫秒）
 * @returns 格式化后的时间字符串，如"30分钟前"、"2小时前"
 */
export const formatFriendlyTime = (timestamp: number): string => {
  const now = Date.now();
  const diffMinutes = Math.floor((now - timestamp) / 60000);
  
  if (diffMinutes < 1) {
    return '刚刚';
  }
  
  if (diffMinutes < 60) {
    return `${diffMinutes}分钟前`;
  }
  
  const hours = Math.floor(diffMinutes / 60);
  return `${hours}小时前`;
};

/**
 * 格式化预计等待时间为友好的显示
 * @param minutes 预计等待时间（分钟）
 * @returns 格式化后的等待时间字符串，如"30分钟"、"1小时30分钟"
 */
export const formatEstimatedWaitTime = (minutes: number): string => {
  if (minutes <= 0) {
    return '即将叫到';
  }
  
  if (minutes < 60) {
    return `${minutes}分钟`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (remainingMinutes === 0) {
    return `${hours}小时`;
  }
  
  return `${hours}小时${remainingMinutes}分钟`;
};

/**
 * 格式化日期时间为友好的显示（年月日 时分）
 * @param timestamp 时间戳（毫秒）
 * @returns 格式化后的日期时间字符串，如"2023-12-01 14:30"
 */
export const formatDateTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  
  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

/**
 * 格式化时间为友好的显示（时分）
 * @param timestamp 时间戳（毫秒）
 * @returns 格式化后的时间字符串，如"14:30"
 */
export const formatTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  
  return `${hours}:${minutes}`;
};

/**
 * 格式化等待时间为友好的显示（精确到分钟）
 * @param timestamp 时间戳（毫秒）
 * @returns 格式化后的等待时间字符串，如"30分钟"、"1小时30分钟"
 */
export const formatWaitTime = (timestamp: number): string => {
  const now = Date.now();
  const diffMinutes = Math.floor((now - timestamp) / 60000);
  
  if (diffMinutes <= 0) {
    return '0分钟';
  }
  
  if (diffMinutes < 60) {
    return `${diffMinutes}分钟`;
  }
  
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  
  if (minutes === 0) {
    return `${hours}小时`;
  }
  
  return `${hours}小时${minutes}分钟`;
};