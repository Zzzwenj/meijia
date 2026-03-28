/**
 * 性能和安全优化工具类
 * 提供性能监控、缓存优化和安全防护功能
 */

// 性能监控数据接口
export interface PerformanceMetrics {
  operation: string;
  duration: number;
  timestamp: number;
  success: boolean;
  dataSize?: number;
}

// 缓存条目接口
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expireTime: number;
}

// 安全配置接口
export interface SecurityConfig {
  rateLimit?: number;        // 请求频率限制（每分钟请求数）
  cacheExpireTime?: number;  // 缓存过期时间（毫秒）
  maxRetries?: number;       // 最大重试次数
}

// 默认安全配置
const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  rateLimit: 60,           // 每分钟最多60次请求
  cacheExpireTime: 5 * 60 * 1000, // 缓存5分钟
  maxRetries: 3            // 最多重试3次
};

/**
 * 性能和安全优化工具类
 */
export class PerformanceSecurityOptimizer {
  private static instance: PerformanceSecurityOptimizer;
  private cache: Map<string, CacheEntry<any>> = new Map();
  private requestCounts: Map<string, number[]> = new Map(); // 记录请求时间戳
  private metrics: PerformanceMetrics[] = [];
  private config: SecurityConfig;
  
  private constructor(config: SecurityConfig = {}) {
    this.config = { ...DEFAULT_SECURITY_CONFIG, ...config };
    this.startCleanupInterval();
  }
  
  /**
   * 获取单例实例
   */
  public static getInstance(config?: SecurityConfig): PerformanceSecurityOptimizer {
    if (!PerformanceSecurityOptimizer.instance) {
      PerformanceSecurityOptimizer.instance = new PerformanceSecurityOptimizer(config);
    }
    return PerformanceSecurityOptimizer.instance;
  }
  
  /**
   * 执行带性能监控和安全防护的操作
   * @param operation 操作名称
   * @param fn 操作函数
   * @param cacheKey 缓存键（可选）
   * @param dataSize 数据大小（可选）
   */
  public async executeWithMonitoring<T>(
    operation: string,
    fn: () => Promise<T>,
    cacheKey?: string,
    dataSize?: number
  ): Promise<T> {
    // 检查频率限制
    if (!this.checkRateLimit(operation)) {
      throw new Error(`操作"${operation}"超出频率限制`);
    }
    
    const startTime = Date.now();
    let success = false;
    
    try {
      // 检查缓存
      if (cacheKey && this.cache.has(cacheKey)) {
        const cached = this.cache.get(cacheKey)!;
        if (Date.now() < cached.expireTime) {
          console.log(`[PERF_SEC] 从缓存返回数据: ${operation}`);
          return cached.data;
        } else {
          // 缓存过期，删除缓存
          this.cache.delete(cacheKey);
        }
      }
      
      // 执行操作
      const result = await fn();
      success = true;
      
      // 缓存结果
      if (cacheKey) {
        this.cache.set(cacheKey, {
          data: result,
          timestamp: Date.now(),
          expireTime: Date.now() + (this.config.cacheExpireTime || DEFAULT_SECURITY_CONFIG.cacheExpireTime!)
        });
      }
      
      return result;
    } finally {
      // 记录性能指标
      const duration = Date.now() - startTime;
      this.recordMetrics({
        operation,
        duration,
        timestamp: startTime,
        success,
        dataSize
      });
    }
  }
  
  /**
   * 检查频率限制
   * @param operation 操作名称
   */
  private checkRateLimit(operation: string): boolean {
    const now = Date.now();
    const oneMinuteAgo = now - 60 * 1000;
    
    // 获取该操作的请求记录
    let timestamps = this.requestCounts.get(operation) || [];
    
    // 过滤出一分钟内的请求
    timestamps = timestamps.filter(timestamp => timestamp > oneMinuteAgo);
    
    // 检查是否超出限制
    const rateLimit = this.config.rateLimit || DEFAULT_SECURITY_CONFIG.rateLimit!;
    if (timestamps.length >= rateLimit) {
      console.warn(`[PERF_SEC] 操作"${operation}"超出频率限制: ${timestamps.length}/${rateLimit}`);
      return false;
    }
    
    // 记录本次请求
    timestamps.push(now);
    this.requestCounts.set(operation, timestamps);
    
    return true;
  }
  
  /**
   * 记录性能指标
   * @param metric 性能指标
   */
  private recordMetrics(metric: PerformanceMetrics): void {
    this.metrics.push(metric);
    
    // 限制指标数量，避免内存泄漏
    if (this.metrics.length > 1000) {
      this.metrics.shift();
    }
    
    // 输出性能日志
    if (metric.duration > 1000) {
      console.warn(`[PERF_SEC] 操作"${metric.operation}"耗时较长: ${metric.duration}ms`);
    } else {
      console.log(`[PERF_SEC] 操作"${metric.operation}"完成: ${metric.duration}ms`);
    }
  }
  
  /**
   * 获取性能统计信息
   */
  public getPerformanceStats(): {
    avgDuration: number;
    successRate: number;
    totalOperations: number;
    slowOperations: number;
  } {
    if (this.metrics.length === 0) {
      return {
        avgDuration: 0,
        successRate: 1,
        totalOperations: 0,
        slowOperations: 0
      };
    }
    
    const totalDuration = this.metrics.reduce((sum, metric) => sum + metric.duration, 0);
    const successfulOperations = this.metrics.filter(metric => metric.success).length;
    const slowOperations = this.metrics.filter(metric => metric.duration > 1000).length;
    
    return {
      avgDuration: totalDuration / this.metrics.length,
      successRate: successfulOperations / this.metrics.length,
      totalOperations: this.metrics.length,
      slowOperations
    };
  }
  
  /**
   * 清理过期缓存和旧的请求记录
   */
  private startCleanupInterval(): void {
    setInterval(() => {
      const now = Date.now();
      
      // 清理过期缓存
      for (const [key, entry] of this.cache.entries()) {
        if (now > entry.expireTime) {
          this.cache.delete(key);
        }
      }
      
      // 清理旧的请求记录（超过5分钟的记录）
      const fiveMinutesAgo = now - 5 * 60 * 1000;
      for (const [operation, timestamps] of this.requestCounts.entries()) {
        const filtered = timestamps.filter(timestamp => timestamp > fiveMinutesAgo);
        if (filtered.length === 0) {
          this.requestCounts.delete(operation);
        } else {
          this.requestCounts.set(operation, filtered);
        }
      }
      
      console.log('[PERF_SEC] 定期清理完成');
    }, 60 * 1000); // 每分钟清理一次
  }
  
  /**
   * 清空缓存
   */
  public clearCache(): void {
    this.cache.clear();
    console.log('[PERF_SEC] 缓存已清空');
  }
  
  /**
   * 获取缓存统计信息
   */
  public getCacheStats(): {
    cacheSize: number;
    cacheKeys: string[];
  } {
    return {
      cacheSize: this.cache.size,
      cacheKeys: Array.from(this.cache.keys())
    };
  }
}

/**
 * 创建性能和安全优化器实例
 */
export const perfSecOptimizer = PerformanceSecurityOptimizer.getInstance();

/**
 * 简化的带监控的执行函数
 * @param operation 操作名称
 * @param fn 操作函数
 * @param cacheKey 缓存键（可选）
 */
export const executeWithMonitoring = async <T>(
  operation: string,
  fn: () => Promise<T>,
  cacheKey?: string
): Promise<T> => {
  return perfSecOptimizer.executeWithMonitoring(operation, fn, cacheKey);
};

/**
 * 数据脱敏工具函数
 * @param data 原始数据
 * @param sensitiveFields 敏感字段列表
 */
export const sanitizeData = (data: any, sensitiveFields: string[]): any => {
  if (!data) return data;
  
  // 深拷贝数据
  const sanitized = JSON.parse(JSON.stringify(data));
  
  // 递归处理对象和数组
  const sanitize = (obj: any): any => {
    if (Array.isArray(obj)) {
      return obj.map(item => sanitize(item));
    }
    
    if (obj && typeof obj === 'object') {
      const result: any = {};
      for (const [key, value] of Object.entries(obj)) {
        if (sensitiveFields.includes(key)) {
          // 脱敏敏感字段
          result[key] = '[REDACTED]';
        } else {
          result[key] = sanitize(value);
        }
      }
      return result;
    }
    
    return obj;
  };
  
  return sanitize(sanitized);
};

/**
 * 输入验证工具函数
 * @param input 输入数据
 * @param rules 验证规则
 */
export const validateInput = (input: any, rules: {[key: string]: (value: any) => boolean}): boolean => {
  for (const [field, validator] of Object.entries(rules)) {
    if (!validator(input[field])) {
      console.warn(`[PERF_SEC] 输入验证失败: 字段 ${field}`);
      return false;
    }
  }
  return true;
};

/**
 * 防止SQL注入的字符串清理函数
 * @param str 待清理的字符串
 */
export const sanitizeString = (str: string): string => {
  if (typeof str !== 'string') return str;
  
  // 移除潜在的危险字符
  return str.replace(/['";\\-]/g, '');
};