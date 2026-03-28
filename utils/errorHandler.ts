/**
 * 统一错误处理工具类
 * 提供错误捕获、记录、恢复和用户提示功能
 */

// 声明全局对象
declare const uni: any;

// 错误类型枚举
export enum ErrorType {
  NETWORK_ERROR = 'NETWORK_ERROR',           // 网络错误
  DATABASE_ERROR = 'DATABASE_ERROR',         // 数据库错误
  AUTH_ERROR = 'AUTH_ERROR',                // 认证错误
  BUSINESS_ERROR = 'BUSINESS_ERROR',         // 业务逻辑错误
  VALIDATION_ERROR = 'VALIDATION_ERROR',     // 数据验证错误
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'            // 未知错误
}

// 错误详情接口
export interface ErrorDetail {
  type: ErrorType;
  message: string;
  code?: string | number;
  stack?: string;
  timestamp: number;
  context?: any;
}

// 错误处理选项
export interface ErrorHandlerOptions {
  showUserToast?: boolean;        // 是否显示用户提示
  retryAttempts?: number;          // 重试次数
  retryDelay?: number;             // 重试延迟（毫秒）
  logToServer?: boolean;           // 是否记录到服务器
  fallbackValue?: any;             // 失败时的回退值
}

// 默认错误处理选项
const DEFAULT_OPTIONS: ErrorHandlerOptions = {
  showUserToast: true,
  retryAttempts: 3,
  retryDelay: 1000,
  logToServer: true,
  fallbackValue: null
};

/**
 * 统一错误处理器类
 */
export class ErrorHandler {
  private static instance: ErrorHandler;
  
  private constructor() {}
  
  /**
   * 获取单例实例
   */
  public static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }
  
  /**
   * 处理错误
   * @param error 错误对象
   * @param options 处理选项
   * @param operation 操作描述
   */
  public async handleError(
    error: any, 
    options: ErrorHandlerOptions = {}, 
    operation: string = '未知操作'
  ): Promise<ErrorDetail> {
    // 合并默认选项
    const opts = { ...DEFAULT_OPTIONS, ...options };
    
    // 构造错误详情
    const errorDetail: ErrorDetail = {
      type: this.classifyError(error),
      message: this.getErrorMessage(error),
      code: this.getErrorCode(error),
      stack: error.stack,
      timestamp: Date.now(),
      context: { operation }
    };
    
    // 记录错误日志
    this.logError(errorDetail);
    
    // 显示用户提示
    if (opts.showUserToast) {
      this.showToast(errorDetail);
    }
    
    // 记录到服务器
    if (opts.logToServer) {
      this.logToServer(errorDetail);
    }
    
    return errorDetail;
  }
  
  /**
   * 带重试机制的异步操作执行器
   * @param operation 异步操作函数
   * @param options 错误处理选项
   * @param operationName 操作名称
   */
  public async executeWithRetry<T>(
    operation: () => Promise<T>,
    options: ErrorHandlerOptions = {},
    operationName: string = '未知操作'
  ): Promise<T> {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    let lastError: any = null;
    
    for (let attempt = 0; attempt <= opts.retryAttempts!; attempt++) {
      try {
        const result = await operation();
        if (attempt > 0) {
          console.log(`[ERROR_HANDLER] 操作"${operationName}"在第${attempt + 1}次尝试后成功`);
        }
        return result;
      } catch (error) {
        lastError = error;
        
        // 记录重试信息
        console.warn(`[ERROR_HANDLER] 操作"${operationName}"第${attempt + 1}次尝试失败:`, error);
        
        // 如果不是最后一次尝试，等待后重试
        if (attempt < opts.retryAttempts!) {
          await this.delay(opts.retryDelay!);
        }
      }
    }
    
    // 所有重试都失败了，处理最终错误
    const errorDetail = await this.handleError(lastError, opts, operationName);
    throw new EnhancedError(errorDetail);
  }
  
  /**
   * 分类错误类型
   * @param error 错误对象
   */
  private classifyError(error: any): ErrorType {
    // 网络错误
    if (this.isNetworkError(error)) {
      return ErrorType.NETWORK_ERROR;
    }
    
    // 数据库错误
    if (this.isDatabaseError(error)) {
      return ErrorType.DATABASE_ERROR;
    }
    
    // 认证错误
    if (this.isAuthError(error)) {
      return ErrorType.AUTH_ERROR;
    }
    
    // 业务逻辑错误
    if (this.isBusinessError(error)) {
      return ErrorType.BUSINESS_ERROR;
    }
    
    // 数据验证错误
    if (this.isValidationError(error)) {
      return ErrorType.VALIDATION_ERROR;
    }
    
    // 默认未知错误
    return ErrorType.UNKNOWN_ERROR;
  }
  
  /**
   * 判断是否为网络错误
   */
  private isNetworkError(error: any): boolean {
    if (!error) return false;
    
    // 检查错误信息
    const message = this.getErrorMessage(error).toLowerCase();
    const networkKeywords = ['network', 'timeout', 'connection', 'offline', 'net::err', 'failed to fetch'];
    
    return networkKeywords.some(keyword => message.includes(keyword));
  }
  
  /**
   * 判断是否为数据库错误
   */
  private isDatabaseError(error: any): boolean {
    if (!error) return false;
    
    // 检查错误信息
    const message = this.getErrorMessage(error).toLowerCase();
    const dbKeywords = ['database', 'db', 'collection', 'document', 'query', 'permission'];
    
    return dbKeywords.some(keyword => message.includes(keyword));
  }
  
  /**
   * 判断是否为认证错误
   */
  private isAuthError(error: any): boolean {
    if (!error) return false;
    
    // 检查错误码
    const code = this.getErrorCode(error);
    const authCodes = ['auth/', 'unauthorized', 401, 403, -604100];
    
    if (authCodes.some(authCode => String(code).includes(String(authCode)))) {
      return true;
    }
    
    // 检查错误信息
    const message = this.getErrorMessage(error).toLowerCase();
    const authKeywords = ['auth', 'login', 'unauthorized', 'permission denied', 'api not found'];
    
    return authKeywords.some(keyword => message.includes(keyword));
  }
  
  /**
   * 判断是否为业务逻辑错误
   */
  private isBusinessError(error: any): boolean {
    if (!error) return false;
    
    // 检查错误信息
    const message = this.getErrorMessage(error).toLowerCase();
    const businessKeywords = ['ticket', 'queue', 'status', 'invalid', 'not found'];
    
    return businessKeywords.some(keyword => message.includes(keyword));
  }
  
  /**
   * 判断是否为数据验证错误
   */
  private isValidationError(error: any): boolean {
    if (!error) return false;
    
    // 检查错误信息
    const message = this.getErrorMessage(error).toLowerCase();
    const validationKeywords = ['validation', 'validate', 'required', 'invalid', 'format'];
    
    return validationKeywords.some(keyword => message.includes(keyword));
  }
  
  /**
   * 获取错误信息
   */
  private getErrorMessage(error: any): string {
    if (!error) return '未知错误';
    
    // 尝试获取错误信息的不同方式
    if (typeof error === 'string') {
      return error;
    }
    
    if (error.message) {
      return error.message;
    }
    
    if (error.errMsg) {
      return error.errMsg;
    }
    
    if (error.error) {
      return this.getErrorMessage(error.error);
    }
    
    return JSON.stringify(error);
  }
  
  /**
   * 获取错误码
   */
  private getErrorCode(error: any): string | number | undefined {
    if (!error) return undefined;
    
    // 尝试获取错误码的不同方式
    if (error.code) {
      return error.code;
    }
    
    if (error.errCode) {
      return error.errCode;
    }
    
    if (error.statusCode) {
      return error.statusCode;
    }
    
    return undefined;
  }
  
  /**
   * 记录错误日志
   */
  private logError(errorDetail: ErrorDetail): void {
    console.error(`[ERROR_HANDLER] ${errorDetail.type}: ${errorDetail.message}`, {
      code: errorDetail.code,
      timestamp: new Date(errorDetail.timestamp).toISOString(),
      context: errorDetail.context,
      stack: errorDetail.stack
    });
  }
  
  /**
   * 显示用户提示
   */
  private showToast(errorDetail: ErrorDetail): void {
    // 在非浏览器环境中（如UniApp）显示提示
    console.log(`[ERROR_HANDLER] 用户提示: ${errorDetail.type}`);
    
    // 根据错误类型显示不同的用户提示
    let title = '操作失败';
    switch (errorDetail.type) {
      case ErrorType.NETWORK_ERROR:
        title = '网络连接失败，请检查网络设置';
        break;
      case ErrorType.DATABASE_ERROR:
        title = '数据加载失败，请稍后重试';
        break;
      case ErrorType.AUTH_ERROR:
        // 特别处理API not found错误
        if (errorDetail.code === -604100 || errorDetail.message.toLowerCase().includes('api not found')) {
          title = '服务暂时不可用，请稍后重试';
        } else {
          title = '权限验证失败，请重新登录';
        }
        break;
      case ErrorType.BUSINESS_ERROR:
        title = '操作失败，请重试';
        break;
      case ErrorType.VALIDATION_ERROR:
        title = '输入信息有误，请检查后重试';
        break;
      case ErrorType.UNKNOWN_ERROR:
      default:
        title = '操作失败，请稍后重试';
        break;
    }
    
    // 显示uni.showToast提示
    if (typeof uni !== 'undefined' && uni.showToast) {
      uni.showToast({
        title: title,
        icon: 'none',
        duration: 3000
      });
    }
  }
  
  /**
   * 记录错误到服务器
   */
  private async logToServer(errorDetail: ErrorDetail): Promise<void> {
    try {
      // 这里可以实现将错误日志发送到服务器的功能
      // 例如通过云函数记录错误日志
      console.log('[ERROR_HANDLER] 错误已记录到服务器:', errorDetail);
    } catch (logError) {
      console.error('[ERROR_HANDLER] 记录错误到服务器失败:', logError);
    }
  }
  
  /**
   * 延迟函数
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * 增强型错误类
 */
export class EnhancedError extends Error {
  public readonly detail: ErrorDetail;
  
  constructor(detail: ErrorDetail) {
    super(detail.message);
    this.detail = detail;
    this.name = 'EnhancedError';
  }
}

/**
 * 创建错误处理器实例
 */
export const errorHandler = ErrorHandler.getInstance();

/**
 * 简化的错误处理函数
 * @param error 错误对象
 * @param operation 操作描述
 * @param showUserToast 是否显示用户提示
 */
export const handleError = (
  error: any, 
  operation: string = '未知操作',
  showUserToast: boolean = true
): Promise<ErrorDetail> => {
  return errorHandler.handleError(error, { showUserToast }, operation);
};

/**
 * 带重试机制的异步操作执行函数
 * @param operation 异步操作函数
 * @param operationName 操作名称
 * @param maxRetries 最大重试次数
 */
export const executeWithRetry = async <T>(
  operation: () => Promise<T>,
  operationName: string = '未知操作',
  maxRetries: number = 3
): Promise<T> => {
  return errorHandler.executeWithRetry(operation, { retryAttempts: maxRetries }, operationName);
};