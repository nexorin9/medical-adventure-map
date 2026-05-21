# 就医冒险地图 - CLI 命令行工具

命令行工具用于查看排队状态、模拟签到签退、查看等待时间。

## 使用前提

确保已执行模拟数据生成：
```bash
node data/init_database.js && node data/generate_mock_data.js
```

## 使用方式

```bash
node bin/cli.js <command> [options]
```

## 命令列表

### 列出所有科室
```bash
node bin/cli.js departments
```
输出所有科室ID、名称和平均问诊时长。

### 查看科室排队状态
```bash
node bin/cli.js status <deptId>
```
例如：`node bin/cli.js status 1` 查看内科排队情况。

### 模拟患者签到
```bash
node bin/cli.js checkin <patientId> <deptId>
```
例如：`node bin/cli.js checkin P001 1` 让患者P001签到内科。

### 模拟患者签退
```bash
node bin/cli.js checkout <patientId> <deptId>
```
例如：`node bin/cli.js checkout P001 1` 让患者P001从内科签退。

### 查看预计等待时间
```bash
node bin/cli.js waittime <deptId>
```
例如：`node bin/cli.js waittime 1` 查看内科预计等待时间。

### 显示帮助
```bash
node bin/cli.js help
```

## 注意事项

- 所有数据操作均在内存中完成（sql.js 限制），重启后数据会重置
- 如需持久化数据，请使用真实数据库（如 better-sqlite3）替代