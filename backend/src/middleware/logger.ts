import { Request, Response, NextFunction } from 'express';

/**
 * 日志记录中间件
 * 记录每个 API 请求：method, url, timestamp, duration
 */
export function logger(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const start = Date.now();
  const { method, url } = req;

  // 请求开始时的处理
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    const timestamp = new Date().toISOString();

    console.log(
      `[${timestamp}] ${method} ${url} ${statusCode} - ${duration}ms`
    );
  });

  next();
}

export default logger;