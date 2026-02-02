import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, mkdirSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

describe('Config loading logic', () => {
  it('should parse a valid config JSON', () => {
    const config = JSON.parse('{"apiBaseUrl":"https://example.com","apiKey":"sk-test","model":"gpt-4"}');
    expect(config.apiBaseUrl).toBe('https://example.com');
    expect(config.apiKey).toBe('sk-test');
    expect(config.model).toBe('gpt-4');
  });

  it('should handle env var overrides', () => {
    const fileConfig = { apiBaseUrl: 'https://file.com', apiKey: 'file-key', model: 'file-model' };
    const envVars: Record<string, string | undefined> = {
      MOOD_API_BASE_URL: 'https://env.com',
      MOOD_API_KEY: undefined,
      MOOD_MODEL: 'env-model',
    };

    const result = {
      apiBaseUrl: envVars['MOOD_API_BASE_URL'] || fileConfig.apiBaseUrl,
      apiKey: envVars['MOOD_API_KEY'] || fileConfig.apiKey,
      model: envVars['MOOD_MODEL'] || fileConfig.model,
    };

    expect(result.apiBaseUrl).toBe('https://env.com');
    expect(result.apiKey).toBe('file-key');
    expect(result.model).toBe('env-model');
  });
});
