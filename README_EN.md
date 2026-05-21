# Medical Adventure Map

Transform patient waiting anxiety into an "Adventure Map" visualization that displays real-time queue position and estimated wait times (pure informational purpose, not medical advice), enhancing patient experience.

## Project Architecture

```
medical-adventure-map/
├── backend/                 # Node.js/TypeScript backend API
│   ├── src/
│   │   ├── routes/          # API routes (departments, queue, waittime, patient, checkin, checkout)
│   │   ├── models/          # Data models (database, department, appointment, queue)
│   │   ├── middleware/     # Middleware (errorHandler, logger, cors)
│   │   ├── adapters/       # Data adapter layer (SQLiteAdapter, HISSimulatorAdapter)
│   │   └── utils/          # Utilities (config loading)
│   ├── config/              # Multi-environment config (default, development, production)
│   ├── migrations/         # Database migration scripts
│   ├── dist/               # Compiled output
│   └── bin/cli.js          # CLI command tool
├── queue-engine/           # Queue algorithm engine (TypeScript)
│   ├── src/
│   │   ├── queue_types.ts   # Type definitions
│   │   ├── queue_engine.ts # Core queue algorithm (FIFO + wait time estimation)
│   │   └── index.ts
│   └── config/             # Queue engine parameter config
├── frontend/               # H5 single-page application
│   ├── index.html          # Main page
│   ├── js/
│   │   ├── app.js          # Main entry (module init and coordination)
│   │   ├── map_render.js   # Adventure map SVG rendering engine
│   │   ├── wait_display.js # Wait time display component
│   │   ├── checkin.js      # Check-in/check-out management
│   │   ├── story.js        # Adventure story narrative engine
│   │   ├── notification.js # Notification subscription (polling mode)
│   │   ├── export.js       # HTML/PNG export
│   │   ├── i18n.js         # Multi-language manager
│   │   └── theme.js        # Theme switching (dark/light/kids)
│   ├── css/
│   │   ├── style.css       # Global styles (adventure theme)
│   │   └── adventure-map.css # Adventure map specific styles
│   └── i18n/               # Language files (zh-CN, zh-TW, en)
├── data/
│   ├── init_database.js    # Database initialization script
│   ├── generate_mock_data.js # Mock data generator
│   └── queue.db            # SQLite database (with sample data)
└── README.md
```

### System Flow Diagram

```
Patient (H5 Frontend)              Backend (Express)                Data Layer
     │                                    │                            │
     │  1. Input patientId + deptId      │                            │
     │ ─────────────────────────────────>                             │
     │                                    │  2. Query dept/queue/appt  │
     │                                    │ ──────────────────────────>│
     │                                    │ <────────────────────────── │
     │  3. Return dept list + adventure   │  4. Return data             │
     │ <─────────────────────────────────                              │
     │                                    │                            │
     │  5. Click "Check-in"              │                            │
     │ ─────────────────────────────────>                             │
     │                                    │  6. Write queue_positions │
     │                                    │ ──────────────────────────>│
     │                                    │ <────────────────────────── │
     │  6. Adventure map highlights pos   │                            │
     │ <─────────────────────────────────                              │
     │                                    │                            │
     │  7. Poll wait time every 30 sec   │                            │
     │ ─────────────────────────────────>                             │
     │  8. Return wait count + est time  │                            │
     │ <─────────────────────────────────                              │
     │                                    │                            │
     │  9. Position <= 3 triggers alert  │                            │
     │                                    │                            │
     │  10. Click "Check-out"            │                            │
     │ ─────────────────────────────────>                             │
     │                                    │  11. Update queue (remove)  │
     │                                    │ ──────────────────────────>│
     │  12. Adventure map shows "Done"   │                            │
     │ <─────────────────────────────────                              │
```

## Tech Stack

- **Backend**: Node.js + TypeScript + Express + SQLite
- **Queue Engine**: TypeScript standalone module (queueing theory)
- **Frontend**: Native HTML/CSS/JS (H5 SPA, no bundler needed)
- **Data**: SQLite (H2/HIS mock data)

## Core Features

1. **Adventure Map Visualization**: Transform medical visit into gamified adventure map (SVG rendering)
2. **Real-time Queue Status**: Display current position and ahead wait count
3. **Wait Time Estimation**: Based on queueing theory (avg service time × queue length)
4. **Check-in/Check-out**: Patient scans QR code to check-in, system updates queue in real-time
5. **Story Narrative**: Display adventure story nodes based on queue progress (departure → on the way → almost there → complete)
6. **Multi-language/Theming**: Support Simplified Chinese / Traditional Chinese / English, dark / light / kids themes
7. **Export**: Export adventure map as HTML/PNG
8. **CLI Tool**: Command line to view queue status, simulate check-in/check-out

## Quick Start

### Prerequisites

- Node.js >= 16
- npm >= 8

### Steps

```bash
# 1. Navigate to project directory
cd medical-adventure-map

# 2. Initialize database (skip if already done)
node data/init_database.js
node data/generate_mock_data.js

# 3. Start backend
cd backend
npm install
npm run build
node dist/server.js
# Backend runs at http://localhost:3000

# 4. Open frontend
# Option 1: Open frontend/index.html directly in browser
# Option 2: Use nginx reverse proxy (see deployment guide)

# 5. Simulate check-in flow (CLI)
node bin/cli.js status 1        # View queue status for dept 1
node bin/cli.js checkin P001 1  # Patient P001 checks in at dept 1
node bin/cli.js waittime 1      # View estimated wait time for dept 1
node bin/cli.js checkout P001 1 # Patient P001 checks out
```

### Full Check-in Demo

```bash
# View all departments
curl http://localhost:3000/api/departments

# Patient check-in (returns queue position and wait time)
curl -X POST http://localhost:3000/api/checkin \
  -H "Content-Type: application/json" \
  -d '{"patientId":"P001","deptId":1}'

# Get patient current queue status
curl http://localhost:3000/api/patient/P001

# Get department wait time
curl http://localhost:3000/api/waittime/1

# Patient check-out
curl -X POST http://localhost:3000/api/checkout \
  -H "Content-Type: application/json" \
  -d '{"patientId":"P001","deptId":1}'
```

## API Endpoints

### Department APIs

#### GET /api/departments
Get all departments list

**Response Example:**
```json
{
  "success": true,
  "data": [
    { "id": 1, "name": "Internal Medicine", "floor": 2, "avgServiceMinutes": 8 },
    { "id": 2, "name": "Surgery", "floor": 3, "avgServiceMinutes": 15 }
  ]
}
```

#### GET /api/departments/:deptId
Get specified department details

**Response Example:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Internal Medicine",
    "floor": 2,
    "avgServiceMinutes": 8,
    "currentQueueLength": 12
  }
}
```

### Queue APIs

#### GET /api/queue/:deptId
Get department current queue

**Response Example:**
```json
{
  "success": true,
  "data": {
    "deptId": 1,
    "departmentName": "Internal Medicine",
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
Get department estimated wait time

**Response Example:**
```json
{
  "success": true,
  "data": {
    "deptId": 1,
    "departmentName": "Internal Medicine",
    "currentQueueLength": 12,
    "estimatedWaitMinutes": 96,
    "avgServiceMinutes": 8,
    "lastUpdated": "2026-05-22T08:45:00"
  }
}
```

### Patient APIs

#### GET /api/patient/:patientId
Get patient appointment and queue info

**Response Example:**
```json
{
  "success": true,
  "data": {
    "patientId": "P001",
    "appointments": [
      { "deptId": 1, "deptName": "Internal Medicine", "appointmentTime": "2026-05-22T09:00:00", "status": "checked-in" }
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

### Check-in/Check-out APIs

#### POST /api/checkin
Patient check-in

**Request Body:**
```json
{
  "patientId": "P001",
  "deptId": 1
}
```

**Response Example:**
```json
{
  "success": true,
  "data": {
    "patientId": "P001",
    "deptId": 1,
    "position": 3,
    "queueLength": 15,
    "estimatedWaitMinutes": 24,
    "message": "Check-in successful! Your queue position at Internal Medicine is #3, estimated wait 24 minutes."
  }
}
```

#### POST /api/checkout
Patient check-out

**Request Body:**
```json
{
  "patientId": "P001",
  "deptId": 1
}
```

**Response Example:**
```json
{
  "success": true,
  "data": {
    "patientId": "P001",
    "deptId": 1,
    "message": "Check-out successful! Wishing you a speedy recovery!"
  }
}
```

### Health Check

#### GET /health
Service health check

**Response Example:**
```json
{
  "status": "ok",
  "timestamp": "2026-05-22T08:45:00.000Z",
  "database": "connected"
}
```

### Error Response Format

All API errors return unified format:

```json
{
  "success": false,
  "error": "PATIENT_NOT_FOUND",
  "message": "Patient P999 does not exist"
}
```

Common Error Codes:
- `PATIENT_NOT_FOUND` - Patient does not exist
- `DEPARTMENT_NOT_FOUND` - Department does not exist
- `NOT_IN_QUEUE` - Patient not in queue
- `ALREADY_CHECKED_IN` - Already checked in
- `ALREADY_CHECKED_OUT` - Already checked out

## Deployment Guide

### Development Environment

```bash
cd backend
npm install
npm run build
node dist/server.js
# Frontend: open frontend/index.html directly
```

### Production Environment (Nginx Reverse Proxy)

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend static files
    location / {
        root /path/to/medical-adventure-map/frontend;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Backend API proxy
    location /api/ {
        proxy_pass http://localhost:3000/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # WebSocket support (optional, for notifications)
    location /ws/ {
        proxy_pass http://localhost:3000/ws/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

### Environment Variables

Create `.env` file in `backend/` directory:

```bash
PORT=3000
DB_PATH=../data/queue.db
FRONTEND_ORIGIN=http://localhost:8080
NODE_ENV=production
```

### Configuration Files

- `backend/config/default.json` - Default config
- `backend/config/development.json` - Development environment overrides
- `backend/config/production.json` - Production environment overrides
- `queue-engine/config/default.json` - Queue engine parameters

### Database Migration

```bash
cd backend
npm run migrate
```

### Docker Deployment (Optional)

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

## Compliance Statement

This project is for patient information display only and does not provide any medical advice. Wait time estimates are for reference only; actual wait times may vary. This project does not store any patient privacy data; mock data is for demonstration purposes only.

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
