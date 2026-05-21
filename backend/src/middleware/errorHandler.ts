import { Request, Response, NextFunction } from 'express';

/**
 * 统一错误处理中间件
 * 捕获所有 API 错误，返回统一 JSON 格式
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[ErrorHandler]', err.message);

  // 区分已知错误类型
  const statusCode = (err as any).statusCode || 500;
  const errorCode = (err as any).errorCode || 'INTERNAL_ERROR';

  res.status(statusCode).json({
    error: errorCode,
    message: err.message || 'Internal server error',
    timestamp: new Date().toISOString()
  });
}

/**
 * 创建带状态码的已知错误
 */
export class ApiError extends Error {
  public statusCode: number;
  public errorCode: string;

  constructor(message: string, statusCode: number = 500, errorCode: string = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.name = 'ApiError';
  }
}

export default errorHandler;