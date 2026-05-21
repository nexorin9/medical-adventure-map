import cors, { CorsOptions } from 'cors';

/**
 * CORS 配置中间件
 * 允许 frontend origin 访问 API
 */
const corsOptions: CorsOptions = {
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:8080',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

export function corsMiddleware() {
  return cors(corsOptions);
}

export default corsMiddleware();