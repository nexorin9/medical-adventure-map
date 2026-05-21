#!/usr/bin/env node

/**
 * Medical Adventure Map - CLI Tool
 * 命令行工具：查看排队状态、模拟签到签退、查看等待时间
 *
 * 使用方式：
 *   node bin/cli.js status <deptId>       查看科室排队状态
 *   node bin/cli.js checkin <patientId> <deptId>   模拟签到
 *   node bin/cli.js checkout <patientId> <deptId>   模拟签退
 *   node bin/cli.js waittime <deptId>     查看预计等待时间
 *   node bin/cli.js departments            列出所有科室
 *   node bin/cli.js help                  显示帮助
 */

const path = require('path');
const fs = require('fs');

// 设置 DB_PATH
process.env.DB_PATH = path.resolve(__dirname, '../../data/queue.db');

// 动态导入 sql.js（因为是 async）
async function getDb() {
  const initSqlJs = require('sql.js');
  const SQL = await initSqlJs();
  const buffer = fs.readFileSync(process.env.DB_PATH);
  return new SQL.Database(buffer);
}

// 命令颜色
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  red: '\x1b[31m'
};

function colorize(text, color) {
  return `${colors[color]}${text}${colors.reset}`;
}

function formatPosition(position) {
  return colorize(`[${position}]`, 'cyan');
}

// 命令：列出所有科室
async function cmdDepartments() {
  try {
    const db = await getDb();
    const results = db.exec('SELECT id, name, avg_consulation_minutes FROM departments ORDER BY id');
    if (results.length === 0) {
      console.log('没有找到科室数据');
      return;
    }

    console.log(colorize('\n=== 科室列表 ===\n', 'bright'));
    console.log(`${colorize('ID', 'cyan').padEnd(8)} ${colorize('名称', 'cyan').padEnd(20)} ${colorize('平均问诊(分钟)', 'cyan')}`);
    console.log('-'.repeat(50));

    for (const row of results[0].values) {
      const [id, name, avgMins] = row;
      console.log(`${String(id).padEnd(8)} ${name.padEnd(20)} ${avgMins || 8}`);
    }
    console.log('');
    db.close();
  } catch (error) {
    console.error(colorize(`错误: ${error.message}`, 'red'));
    process.exit(1);
  }
}

// 命令：查看科室排队状态
async function cmdStatus(deptId) {
  if (!deptId) {
    console.error(colorize('请提供科室ID: node bin/cli.js status <deptId>', 'red'));
    process.exit(1);
  }

  try {
    const db = await getDb();
    const deptIdNum = parseInt(deptId, 10);

    // 获取科室信息
    const deptResult = db.exec(`SELECT name FROM departments WHERE id = ${deptIdNum}`);
    if (deptResult.length === 0 || deptResult[0].values.length === 0) {
      console.error(colorize(`科室 ${deptId} 不存在`, 'red'));
      db.close();
      process.exit(1);
    }
    const deptName = deptResult[0].values[0][0];

    // 获取排队队列
    const queueResult = db.exec(`SELECT patient_id, position, checkin_time FROM queue_positions WHERE department_id = ${deptIdNum} AND status = 'waiting' ORDER BY position`);
    const totalWaiting = queueResult.length > 0 ? queueResult[0].values.length : 0;

    console.log(colorize(`\n=== 科室: ${deptName} (ID: ${deptId}) 排队状态 ===\n`, 'bright'));
    console.log(`当前等待人数: ${colorize(String(totalWaiting), 'yellow')}`);

    if (totalWaiting > 0) {
      console.log('\n排队的患者:');
      console.log(`${colorize('位置', 'cyan').padEnd(10)} ${colorize('患者ID', 'cyan')}`);
      console.log('-'.repeat(30));
      for (const row of queueResult[0].values) {
        const [patientId, position, checkinTime] = row;
        console.log(`${String(position).padEnd(10)} ${patientId}  (签到时间: ${checkinTime})`);
      }
    }
    console.log('');
    db.close();
  } catch (error) {
    console.error(colorize(`错误: ${error.message}`, 'red'));
    process.exit(1);
  }
}

// 命令：模拟签到
async function cmdCheckin(patientId, deptId) {
  if (!patientId || !deptId) {
    console.error(colorize('请提供患者ID和科室ID: node bin/cli.js checkin <patientId> <deptId>', 'red'));
    process.exit(1);
  }

  try {
    const db = await getDb();
    const deptIdNum = parseInt(deptId, 10);

    // 检查科室是否存在
    const deptResult = db.exec(`SELECT name FROM departments WHERE id = ${deptIdNum}`);
    if (deptResult.length === 0 || deptResult[0].values.length === 0) {
      console.error(colorize(`科室 ${deptId} 不存在`, 'red'));
      db.close();
      process.exit(1);
    }
    const deptName = deptResult[0].values[0][0];

    // 检查患者是否已在队列中
    const existingResult = db.exec(`SELECT id FROM queue_positions WHERE patient_id = '${patientId}' AND department_id = ${deptIdNum} AND status = 'waiting'`);
    if (existingResult.length > 0 && existingResult[0].values.length > 0) {
      console.error(colorize(`患者 ${patientId} 已在科室 ${deptName} 的排队队列中`, 'yellow'));
      db.close();
      process.exit(1);
    }

    // 获取下一个位置
    const posResult = db.exec(`SELECT COALESCE(MAX(position), 0) + 1 as next_pos FROM queue_positions WHERE department_id = ${deptIdNum} AND status = 'waiting'`);
    const nextPos = posResult.length > 0 ? posResult[0].values[0][0] : 1;

    // 插入队列
    const now = new Date().toISOString();
    db.run(`INSERT INTO queue_positions (patient_id, department_id, position, status, checkin_time, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [patientId, deptIdNum, nextPos, 'waiting', now, now]);

    console.log(colorize(`\n✓ 签到成功!\n`, 'green'));
    console.log(`患者ID: ${colorize(patientId, 'cyan')}`);
    console.log(`科室: ${colorize(deptName, 'cyan')}`);
    console.log(`排队位置: ${colorize(String(nextPos), 'yellow')}`);
    console.log('');

    db.close();
  } catch (error) {
    console.error(colorize(`错误: ${error.message}`, 'red'));
    process.exit(1);
  }
}

// 命令：模拟签退
async function cmdCheckout(patientId, deptId) {
  if (!patientId || !deptId) {
    console.error(colorize('请提供患者ID和科室ID: node bin/cli.js checkout <patientId> <deptId>', 'red'));
    process.exit(1);
  }

  try {
    const db = await getDb();
    const deptIdNum = parseInt(deptId, 10);

    // 检查患者是否在队列中
    const existingResult = db.exec(`SELECT id, position FROM queue_positions WHERE patient_id = '${patientId}' AND department_id = ${deptIdNum} AND status = 'waiting'`);
    if (existingResult.length === 0 || existingResult[0].values.length === 0) {
      console.error(colorize(`患者 ${patientId} 不在科室 ${deptId} 的排队队列中`, 'yellow'));
      db.close();
      process.exit(1);
    }
    const [queueId, position] = existingResult[0].values[0];

    // 更新为已完成
    const now = new Date().toISOString();
    db.run(`UPDATE queue_positions SET status = 'completed', checkout_time = ? WHERE id = ?`, [now, queueId]);

    // 重新排序
    const queueResult = db.exec(`SELECT id FROM queue_positions WHERE department_id = ${deptIdNum} AND status = 'waiting' ORDER BY position`);
    if (queueResult.length > 0 && queueResult[0].values.length > 0) {
      let newPos = 1;
      for (const [id] of queueResult[0].values) {
        db.run(`UPDATE queue_positions SET position = ? WHERE id = ?`, [newPos++, id]);
      }
    }

    console.log(colorize(`\n✓ 签退成功!\n`, 'green'));
    console.log(`患者ID: ${colorize(patientId, 'cyan')}`);
    console.log(`科室ID: ${colorize(deptId, 'cyan')}`);
    console.log(`原排队位置: ${colorize(String(position), 'yellow')}`);
    console.log('');

    db.close();
  } catch (error) {
    console.error(colorize(`错误: ${error.message}`, 'red'));
    process.exit(1);
  }
}

// 命令：查看预计等待时间
async function cmdWaittime(deptId) {
  if (!deptId) {
    console.error(colorize('请提供科室ID: node bin/cli.js waittime <deptId>', 'red'));
    process.exit(1);
  }

  try {
    const db = await getDb();
    const deptIdNum = parseInt(deptId, 10);

    // 获取科室信息
    const deptResult = db.exec(`SELECT name, avg_consulation_minutes FROM departments WHERE id = ${deptIdNum}`);
    if (deptResult.length === 0 || deptResult[0].values.length === 0) {
      console.error(colorize(`科室 ${deptId} 不存在`, 'red'));
      db.close();
      process.exit(1);
    }
    const [deptName, avgMins] = deptResult[0].values[0];
    const avgMinutes = avgMins || 8;

    // 获取排队人数
    const queueResult = db.exec(`SELECT COUNT(*) as cnt FROM queue_positions WHERE department_id = ${deptIdNum} AND status = 'waiting'`);
    const totalWaiting = queueResult.length > 0 ? queueResult[0].values[0][0] : 0;
    const estimatedWait = totalWaiting * avgMinutes;

    console.log(colorize(`\n=== 科室: ${deptName} 等待时间 ===\n`, 'bright'));
    console.log(`当前等待人数: ${colorize(String(totalWaiting), 'yellow')}`);
    console.log(`预计等待时间: ${colorize(`${estimatedWait} 分钟`, 'cyan')}`);

    if (estimatedWait >= 60) {
      const hours = Math.floor(estimatedWait / 60);
      const mins = estimatedWait % 60;
      console.log(`               (约 ${hours} 小时 ${mins} 分钟)`);
    }
    console.log('');

    db.close();
  } catch (error) {
    console.error(colorize(`错误: ${error.message}`, 'red'));
    process.exit(1);
  }
}

// 显示帮助
function showHelp() {
  console.log(`
${colorize('就医冒险地图 - CLI 命令行工具', 'bright')}
${colorize('='.repeat(40), 'cyan')}

${colorize('使用方式:', 'yellow')}
  node bin/cli.js <command> [options]

${colorize('命令:', 'yellow')}
  ${colorize('departments', 'cyan')}                    列出所有科室
  ${colorize('status <deptId>', 'cyan')}               查看科室排队状态
  ${colorize('checkin <patientId> <deptId>', 'cyan')}   模拟患者签到
  ${colorize('checkout <patientId> <deptId>', 'cyan')}  模拟患者签退
  ${colorize('waittime <deptId>', 'cyan')}              查看科室预计等待时间
  ${colorize('help', 'cyan')}                           显示帮助

${colorize('示例:', 'yellow')}
  node bin/cli.js departments
  node bin/cli.js status 1
  node bin/cli.js checkin P001 1
  node bin/cli.js checkout P001 1
  node bin/cli.js waittime 1

`);
}

// 主入口
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help') {
    showHelp();
    return;
  }

  switch (command) {
    case 'departments':
      await cmdDepartments();
      break;
    case 'status':
      await cmdStatus(args[1]);
      break;
    case 'checkin':
      await cmdCheckin(args[1], args[2]);
      break;
    case 'checkout':
      await cmdCheckout(args[1], args[2]);
      break;
    case 'waittime':
      await cmdWaittime(args[1]);
      break;
    default:
      console.error(colorize(`未知命令: ${command}`, 'red'));
      showHelp();
      process.exit(1);
  }
}

main().catch(error => {
  console.error(colorize(`Fatal error: ${error.message}`, 'red'));
  process.exit(1);
});