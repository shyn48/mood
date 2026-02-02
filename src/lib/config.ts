import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { MoodConfig } from './types.js';

const MOOD_DIR = join(homedir(), '.mood');
const CONFIG_PATH = join(MOOD_DIR, 'config.json');

const DEFAULT_CONFIG: MoodConfig = {
  apiBaseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini',
};

export function getMoodDir(): string {
  if (!existsSync(MOOD_DIR)) {
    mkdirSync(MOOD_DIR, { recursive: true });
  }
  return MOOD_DIR;
}

export function getDbPath(): string {
  return join(getMoodDir(), 'mood.db');
}

export function loadConfig(): MoodConfig {
  getMoodDir();

  let fileConfig: Partial<MoodConfig> = {};
  if (existsSync(CONFIG_PATH)) {
    try {
      fileConfig = JSON.parse(readFileSync(CONFIG_PATH, 'utf-8'));
    } catch {
      // ignore malformed config
    }
  }

  return {
    apiBaseUrl: process.env['MOOD_API_BASE_URL'] || fileConfig.apiBaseUrl || DEFAULT_CONFIG.apiBaseUrl,
    apiKey: process.env['MOOD_API_KEY'] || fileConfig.apiKey || DEFAULT_CONFIG.apiKey,
    model: process.env['MOOD_MODEL'] || fileConfig.model || DEFAULT_CONFIG.model,
  };
}

export function saveConfig(config: Partial<MoodConfig>): void {
  getMoodDir();
  const existing = loadConfig();
  const merged = { ...existing, ...config };
  writeFileSync(CONFIG_PATH, JSON.stringify(merged, null, 2) + '\n');
}
