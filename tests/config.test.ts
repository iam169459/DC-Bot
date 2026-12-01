import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const originalEnv = process.env;

beforeEach(() => {
  process.env = { ...originalEnv };
  vi.resetModules();
});

afterEach(() => {
  process.env = originalEnv;
  vi.resetModules();
});

describe('Configuration validation', () => {
  it('loads config with required env vars', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';
    delete process.env.AI_MODEL;
    delete process.env.AI_FALLBACK_MODELS;
    delete process.env.AI_FALLBACK_MODEL;
    delete process.env.AI_API_BASE_URL;
    delete process.env.AI_AUTO_ROUTE;

    const { config } = await import('../src/config');
    expect(config.discordToken).toBe('test-token-123');
    expect(config.discordClientId).toBe('test-client-id-123');
    expect(config.aiApiKey).toBe('test-ai-key-123');
    expect(config.aiModel).toBe('auto');
    expect(config.aiFallbackModels).toEqual(['nvidia/nemotron-3.5-bolt-e4b']);
    expect(config.aiAutoRoute).toBe(true);
    expect(config.aiApiBaseUrl).toBe('https://integrate.api.nvidia.com/v1');
  });

  it('accepts AI_FALLBACK_MODEL as an alias for AI_FALLBACK_MODELS', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';
    delete process.env.AI_FALLBACK_MODELS;
    process.env.AI_FALLBACK_MODEL = 'model-a, model-b';

    const { config } = await import('../src/config');
    expect(config.aiFallbackModels).toEqual(['model-a', 'model-b']);
  });

  it('throws when DISCORD_TOKEN is missing', async () => {
    delete process.env.DISCORD_TOKEN;
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    await expect(import('../src/config')).rejects.toThrow(/DISCORD_TOKEN/);
  });

  it('throws when DISCORD_CLIENT_ID is missing', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    delete process.env.DISCORD_CLIENT_ID;
    process.env.AI_API_KEY = 'test-ai-key-123';

    await expect(import('../src/config')).rejects.toThrow(/DISCORD_CLIENT_ID/);
  });

  it('throws when AI_API_KEY is missing', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    delete process.env.AI_API_KEY;

    await expect(import('../src/config')).rejects.toThrow(/AI_API_KEY/);
  });

  it('throws when dashboard enabled without password', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';
    process.env.DASHBOARD_ENABLED = 'true';
    delete process.env.DASHBOARD_PASSWORD;

    await expect(import('../src/config')).rejects.toThrow(/DASHBOARD_PASSWORD/);
  });

  it('uses DISCORD_GUILD_ID when set', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';
    process.env.DISCORD_GUILD_ID = 'test-guild-123';

    const { config } = await import('../src/config');
    expect(config.discordGuildId).toBe('test-guild-123');
  });

  it('does not set discordGuildId when not set', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';
    delete process.env.DISCORD_GUILD_ID;

    const { config } = await import('../src/config');
    expect(config.discordGuildId).toBeUndefined();
  });
});
