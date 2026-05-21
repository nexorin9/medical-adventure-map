# 就医冒险地图

把患者就医过程中的等待焦虑转化为「冒险地图」可视化，实时展示当前排队位置和预计等待时间（纯知情目的，非诊疗建议），提升患者知情体验。

## 项目架构

```
medical-adventure-map/
├── backend/                 # Node.js/TypeScript 后端 API
│   ├── src/
│   │   ├── routes/          # API 路由（departments, queue, waittime, patient, checkin, checkout）
│   │   ├── models/          # 数据模型（database, department, appointment, queue）
│   │   ├── middleware/      # 中间件（errorHandler, logger, cors）
│   │   ├── adapters/        # 数据适配层（SQLiteAdapter, HISSimulatorAdapter）
│   │   └── utils/           # 工具（config 配置加载）
│   ├── config/              # 多环境配置（default, development, production）
│   ├── migrations/          # 数据库迁移脚本
│   ├── dist/                # 编译输出
│   └── bin/cli.js           # CLI 命令行工具
├── queue-engine/            # 排队算法引擎（TypeScript）
│   ├── src/
│   │   ├── queue_types.ts   # 类型定义
│   │   ├── queue_engine.ts  # 核心排队算法（FIFO + 等待时间估算）
│   │   └── index.ts
│   └── config/              # 排队引擎参数配置
├── frontend/                # H5 单页应用
│   ├── index.html           # 主页面
│   ├── js/
│   │   ├── app.js           # 主入口（模块初始化与联动）
│   │   ├── map_render.js    # 冒险地图 SVG 渲染引擎
│   │   ├── wait_display.js  # 等待时间展示组件
│   │   ├── checkin.js       # 签到/签退管理
│   │   ├── story.js         # 冒险故事叙事引擎
│   │   ├── notification.js  # 通知订阅（轮询模式）
│   │   ├── export.js        # HTML/PNG 导出
│   │   ├── i18n.js          # 多语言管理器
│   │   └── theme.js         # 主题切换（dark/light/kids）
│   ├── css/
│   │   ├── style.css        # 全局样式（冒险主题）
│   │   └── adventure-map.css # 冒险地图专用样式
│   └── i18n/                # 语言文件（zh-CN, zh-TW, en）
├── data/
│   ├── init_database.js     # 数据库初始化脚本
│   ├── generate_mock_data.js # 模拟数据生成器
│   └── queue.db             # SQLite 数据库（示例数据）
└── README.md
```

### 系统流程图

```
患者端（H5前端）                    后端服务（Express）                  数据层
      │                                  │                            │
      │  1. 输入 patientId + deptId     │                            │
      │ ─────────────────────────────────>                             │
      │                                  │  2. 查询科室/队列/预约      │
      │                                  │ ──────────────────────────>│
      │                                  │ <────────────────────────── │
      │  3. 返回科室列表 + 冒险地图     │  4. 返回数据                │
      │ <─────────────────────────────────                             │
      │                                  │                            │
      │  5. 点击「签到」                 │                            │
      │ ─────────────────────────────────>                             │
      │                                  │  6. 写入 queue_positions    │
      │                                  │ ──────────────────────────>│
      │                                  │ <────────────────────────── │
      │  6. 冒险地图高亮当前位置         │                            │
      │ <─────────────────────────────────                             │
      │                                  │                            │
      │  7. 每 30 秒轮询等待时间          │                            │
      │ ─────────────────────────────────>                             │
      │  8. 返回等待人数 + 预计时间      │                            │
      │ <─────────────────────────────────                             │
      │                                  │                            │
      │  9. 排队位置 <= 3，触发通知      │                            │
      │                                  │                            │
      │  10. 点击「签退」                │                            │
      │ ─────────────────────────────────>                             │
      │                                  │  11. 更新队列（移除患者）   │
      │                                  │ ──────────────────────────>│
      │  12. 冒险地图显示「完成」        │                            │
      │ <─────────────────────────────────                             │
```

## 技术栈

- **后端**：Node.js + TypeScript + Express + SQLite
- **排队引擎**：TypeScript 独立模块（队列论算法）
- **前端**：原生 HTML/CSS/JS（H5 单页应用，无需打包）
- **数据**：SQLite（H2/HIS 模拟数据）

## 核心功能

1. **冒险地图可视化**：将就医流程转化为游戏化冒险地图（SVG 绘制）
2. **实时排队状态**：展示当前排队位置、前面等待人数
3. **等待时间估算**：基于排队论算法（平均就诊时长 × 排队人数）
4. **签到/签退**：患者扫码签到，系统实时更新排队状态
5. **故事叙事**：根据排队进度展示冒险故事节点（出发→路上→即将到达→完成）
6. **多语言/多皮肤**：支持简体中文/繁体中文/English，深色/浅色/儿童版三种主题
7. **导出功能**：支持将冒险地图导出为 HTML/PNG
8. **CLI 工具**：命令行查看排队状态、模拟签到签退

## 快速启动

### 前置要求

- Node.js >= 16
- npm >= 8

### 步骤

```bash
# 1. 进入项目目录
cd medical-adventure-map

# 2. 初始化数据库（已执行可跳过）
node data/init_database.js
node data/generate_mock_data.js

# 3. 启动后端
cd backend
npm install
npm run build
node dist/server.js
# 后端服务将运行在 http://localhost:3000

# 4. 打开前端
# 方式一：直接在浏览器打开 frontend/index.html
# 方式二：使用 nginx 反向代理（见部署指南）

# 5. 模拟签到流程（CLI）
node bin/cli.js status 1        # 查看科室1的排队状态
node bin/cli.js checkin P001 1  # 患者P001在科室1签到
node bin/cli.js waittime 1      # 查看科室1的预计等待时间
node bin/cli.js checkout P001 1 # 患者P001签退
```

### 模拟签到完整演示

```bash
# 查看所有科室
curl http://localhost:3000/api/departments

# 患者签到（返回队列位置和等待时间）
curl -X POST http://localhost:3000/api/checkin \
  -H "Content-Type: application/json" \
  -d '{"patientId":"P001","deptId":1}'

# 获取患者当前排队状态
curl http://localhost:3000/api/patient/P001

# 获取科室等待时间
curl http://localhost:3000/api/waittime/1

# 患者签退
curl -X POST http://localhost:3000/api/checkout \
  -H "Content-Type: application/json" \
  -d '{"patientId":"P001","deptId":1}'
```

## API 端点

### 科室接口

#### GET /api/departments
获取所有科室列表

**响应示例：**
```json
{
  "success": true,
  "data": [
    { "id": 1, "name": "内科", "floor": 2, "avgServiceMinutes": 8 },
    { "id": 2, "name": "外科", "floor": 3, "avgServiceMinutes": 15 }
  ]
}
```

#### GET /api/departments/:deptId
获取指定科室详情

**响应示例：**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "内科",
    "floor": 2,
    "avgServiceMinutes": 8,
    "currentQueueLength": 12
  }
}
```

### 排队接口

#### GET /api/queue/:deptId
获取科室当前排队队列

**响应示例：**
```json
{
  "success": true,
  "data": {
    "deptId": 1,
    "departmentName": "内科",
    "queue": [
      { "position": 1, "patientId": "P003", "checkinTime": "2026-05-22T08:30:00", "estimatedWaitMinutes": 0 },
      { "position": 2, "patientId": "P001", "checkinTime": "2026-05-22T08:35:00", "estimatedWaitMinutes": 8 }
    ],
    "totalInQueue": 2,
    "avgWaitMinutes": 8
  }
}
```

#### GET /api/waittime/:deptId
获取科室预计等待时间

**响应示例：**
```json
{
  "success": true,
  "data": {
    "deptId": 1,
    "departmentName": "内科",
    "currentQueueLength": 12,
    "estimatedWaitMinutes": 96,
    "avgServiceMinutes": 8,
    "lastUpdated": "2026-05-22T08:45:00"
  }
}
```

### 患者接口

#### GET /api/patient/:patientId
获取患者预约和排队信息

**响应示例：**
```json
{
  "success": true,
  "data": {
    "patientId": "P001",
    "appointments": [
      { "deptId": 1, "deptName": "内科", "appointmentTime": "2026-05-22T09:00:00", "status": "checked-in" }
    ],
    "currentQueue": {
      "deptId": 1,
      "position": 3,
      "checkinTime": "2026-05-22T08:35:00",
      "estimatedWaitMinutes": 24
    }
  }
}
```

### 签到签退接口

#### POST /api/checkin
患者签到

**请求体：**
```json
{
  "patientId": "P001",
  "deptId": 1
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "patientId": "P001",
    "deptId": 1,
    "position": 3,
    "queueLength": 15,
    "estimatedWaitMinutes": 24,
    "message": "签到成功！您在内科的排队位置是第3位，预计等待24分钟。"
  }
}
```

#### POST /api/checkout
患者签退

**请求体：**
```json
{
  "patientId": "P001",
  "deptId": 1
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "patientId": "P001",
    "deptId": 1,
    "message": "签退成功！祝您早日康复！"
  }
}
```

### 健康检查

#### GET /health
服务健康检查

**响应示例：**
```json
{
  "status": "ok",
  "timestamp": "2026-05-22T08:45:00.000Z",
  "database": "connected"
}
```

### 错误响应格式

所有 API 错误返回统一格式：

```json
{
  "success": false,
  "error": "PATIENT_NOT_FOUND",
  "message": "患者 P999 不存在"
}
```

常见错误码：
- `PATIENT_NOT_FOUND` - 患者不存在
- `DEPARTMENT_NOT_FOUND` - 科室不存在
- `NOT_IN_QUEUE` - 患者不在队列中
- `ALREADY_CHECKED_IN` - 已签到
- `ALREADY_CHECKED_OUT` - 已签退

## 部署指南

### 开发环境

```bash
cd backend
npm install
npm run build
node dist/server.js
# 前端直接打开 frontend/index_html
```

### 生产环境（Nginx 反向代理）

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /path/to/medical-adventure-map/frontend;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # 后端 API 代理
    location /api/ {
        proxy_pass http://localhost:3000/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # WebSocket 支持（可选，用于通知功能）
    location /ws/ {
        proxy_pass http://localhost:3000/ws/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

### 环境变量配置

在 `backend/` 目录创建 `.env` 文件：

```bash
PORT=3000
DB_PATH=../data/queue.db
FRONTEND_ORIGIN=http://localhost:8080
NODE_ENV=production
```

### 配置文件

- `backend/config/default.json` - 默认配置
- `backend/config/development.json` - 开发环境覆盖
- `backend/config/production.json` - 生产环境覆盖
- `queue-engine/config/default.json` - 排队引擎参数

### 数据库迁移

```bash
cd backend
npm run migrate
```

### Docker 部署（可选）

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

## 合规声明

本项目仅用于患者知情展示，不提供任何诊疗建议。等待时间估算仅供参考，实际等待时间可能因各种因素而有所不同。本项目不存储任何患者隐私数据，模拟数据仅用于演示目的。

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |