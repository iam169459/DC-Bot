import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const originalEnv = process.env;

beforeEach(() => {
  process.env = { ...originalEnv };
  process.env.DISCORD_TOKEN = 'test-token-123';
  process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
  process.env.AI_API_KEY = 'env-ai-key';
  delete process.env.AI_MODEL;
  delete process.env.AI_FALLBACK_MODELS;
  delete process.env.AI_FALLBACK_MODEL;
  delete process.env.AI_AUTO_ROUTE;
  delete process.env.AI_AUTO_SCAN_MODELS;
  delete process.env.AI_TEMPERATURE;
  delete process.env.AI_MAX_TOKENS;
  delete process.env.AI_TIMEOUT_MS;
  vi.resetModules();
});

afterEach(() => {
  process.env = originalEnv;
  vi.resetModules();
});

describe('AI settings storage', () => {
  it('uses environment defaults when no dashboard overrides exist', async () => {
    const { Database } = await import('../src/database');
    const { getAISettings } = await import('../src/settings');
    const db = new Database(':memory:');

    const settings = getAISettings(db);
    expect(settings.model).toBe('auto');
    expect(settings.fallbackModels).toEqual(['nvidia/nemotron-3.5-bolt-e4b']);
    expect(settings.apiKey).toBe('env-ai-key');
    expect(settings.apiKeySource).toBe('environment');
    expect(settings.autoRoute).toBe(true);
    expect(settings.enabled).toBe(true);
    expect(settings.temperature).toBe(0.85);
    expect(settings.maxTokens).toBe(1200);
    expect(settings.timeoutMs).toBe(60000);

    db.close();
  });

  it('persists dashboard overrides and layers them over defaults', async () => {
    const { Database } = await import('../src/database');
    const { getAISettings, updateAISettings } = await import('../src/settings');
    const db = new Database(':memory:');

    const updated = updateAISettings(db, {
      model: 'acme/chat-pro',
      fallbackModels: 'backup-a, backup-b',
      apiKey: 'dash-key',
      autoRoute: false,
      autoScanModels: true,
      temperature: 0.4,
      maxTokens: 500,
      timeoutMs: 20000,
      enabled: false,
      proactiveEnabled: false,
      proactiveIntervalMs: 120000,
    });

    expect(updated.model).toBe('acme/chat-pro');
    expect(updated.fallbackModels).toEqual(['backup-a', 'backup-b']);
    expect(updated.apiKey).toBe('dash-key');
    expect(updated.apiKeySource).toBe('dashboard');
    expect(updated.autoRoute).toBe(false);
    expect(updated.autoScanModels).toBe(true);
    expect(updated.temperature).toBe(0.4);
    expect(updated.maxTokens).toBe(500);
    expect(updated.timeoutMs).toBe(20000);
    expect(updated.enabled).toBe(false);
    expect(updated.proactiveEnabled).toBe(false);
    expect(updated.proactiveIntervalMs).toBe(120000);

    expect(getAISettings(db).model).toBe('acme/chat-pro');

    db.close();
  });

  it('clears a dashboard API key back to the environment key', async () => {
    const { Database } = await import('../src/database');
    const { getAISettings, updateAISettings } = await import('../src/settings');
    const db = new Database(':memory:');

    updateAISettings(db, { apiKey: 'dash-key' });
    expect(getAISettings(db).apiKeySource).toBe('dashboard');

    updateAISettings(db, { clearApiKey: true });
    expect(getAISettings(db).apiKey).toBe('env-ai-key');
    expect(getAISettings(db).apiKeySource).toBe('environment');

    db.close();
  });

  it('clamps out-of-range stored values on read', async () => {
    const { Database, setSetting } = await import('../src/database');
    const { getAISettings } = await import('../src/settings');
    const db = new Database(':memory:');

    setSetting(db, 'ai_temperature', '9');
    setSetting(db, 'ai_max_tokens', '1');
    setSetting(db, 'ai_timeout_ms', '9999999');

    const settings = getAISettings(db);
    expect(settings.temperature).toBe(2);
    expect(settings.maxTokens).toBe(16);
    expect(settings.timeoutMs).toBe(300000);

    db.close();
  });
});
