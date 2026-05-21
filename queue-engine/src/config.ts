import fs from 'fs';
import path from 'path';

export interface QueueEngineConfig {
  avgMinutesPerPatient: number;
  maxQueueSize: number;
  priorityLevels: number;
}

function loadQueueEngineConfig(): QueueEngineConfig {
  const configPath = path.join(__dirname, '../../config/default.json');
  if (fs.existsSync(configPath)) {
    const data = fs.readFileSync(configPath, 'utf-8');
    const config = JSON.parse(data);
    return {
      avgMinutesPerPatient: config.avgMinutesPerPatient || 8,
      maxQueueSize: config.maxQueueSize || 100,
      priorityLevels: config.priorityLevels || 3,
    };
  }
  return {
    avgMinutesPerPatient: 8,
    maxQueueSize: 100,
    priorityLevels: 3,
  };
}

export const queueEngineConfig = loadQueueEngineConfig();