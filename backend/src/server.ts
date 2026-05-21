import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { config } from './utils/config';

app.listen(config.PORT, config.HOST, () => {
  console.log(`[Server] 就医冒险地图后端已启动`);
  console.log(`[Server] 监听地址: http://${config.HOST}:${config.PORT}`);
  console.log(`[Server] 健康检查: http://localhost:${config.PORT}/health`);
  console.log(`[Server] API基础路径: http://localhost:${config.PORT}/api`);
  console.log(`[Server] 环境: ${config.NODE_ENV}`);
  console.log(`[Server] 平均就诊时长: ${config.QUEUE_AVG_MINUTES_PER_PATIENT} 分钟/患者`);
});