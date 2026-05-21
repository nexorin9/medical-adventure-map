import fs from 'fs';
import path from 'path';

export interface AppConfig {
  PORT: number;
  HOST: string;
  DB_PATH: string;
  QUEUE_AVG_MINUTES_PER_PATIENT: number;
  FRONTEND_ORIGIN: string;
  NODE_ENV: string;
}

function loadConfig(): AppConfig {
  const env = process.env.NODE_ENV || 'development';
  const configDir = path.join(__dirname, '../../config');

  // Load default config
  const defaultConfigPath = path.join(configDir, 'default.json');
  const defaultConfig = JSON.parse(fs.readFileSync(defaultConfigPath, 'utf-8'));

  // Load environment-specific config
  const envConfigPath = path.join(configDir, `${env}.json`);
  let envConfig: Record<string, unknown> = {};
  if (fs.existsSync(envConfigPath)) {
    envConfig = JSON.parse(fs.readFileSync(envConfigPath, 'utf-8'));
  }

  // Merge configs (env-specific overrides default)
  const merged = { ...defaultConfig, ...envConfig };

  // Override with environment variables if present
  return {
    PORT: parseInt(process.env.PORT || String(merged.PORT), 10),
    HOST: process.env.HOST || merged.HOST as string,
    DB_PATH: process.env.DB_PATH || merged.DB_PATH as string,
    QUEUE_AVG_MINUTES_PER_PATIENT: parseInt(
      process.env.QUEUE_AVG_MINUTES_PER_PATIENT || String(merged.QUEUE_AVG_MINUTES_PER_PATIENT),
      10
    ),
    FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN || merged.FRONTEND_ORIGIN as string,
    NODE_ENV: process.env.NODE_ENV || env,
  };
}

export const config = loadConfig();