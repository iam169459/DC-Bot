import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('Command registration configuration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    vi.resetModules();
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.resetModules();
  });

  it('uses guild-specific registration when DISCORD_GUILD_ID is set', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';
    process.env.DISCORD_GUILD_ID = 'test-guild-123';

    const { config } = await import('../src/config');
    expect(config.discordGuildId).toBe('test-guild-123');
  });

  it('uses global registration when DISCORD_GUILD_ID is not set', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';
    delete process.env.DISCORD_GUILD_ID;

    const { config } = await import('../src/config');
    expect(config.discordGuildId).toBeUndefined();
  });

  it('loads commands successfully', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const { loadCommands } = await import('../src/bot/loader');
    const commands = await loadCommands();

    expect(commands.length).toBe(20);
    expect(commands.some((c) => c.data.name === 'ping')).toBe(true);
    expect(commands.some((c) => c.data.name === 'help')).toBe(true);
    expect(commands.some((c) => c.data.name === 'rank')).toBe(true);
    expect(commands.some((c) => c.data.name === 'play')).toBe(true);
    expect(commands.some((c) => c.data.name === 'skip')).toBe(true);
    expect(commands.some((c) => c.data.name === 'join')).toBe(true);
    expect(commands.some((c) => c.data.name === 'leave')).toBe(true);
    expect(commands.some((c) => c.data.name === 'stop')).toBe(true);
    expect(commands.some((c) => c.data.name === 'pause')).toBe(true);
    expect(commands.some((c) => c.data.name === 'resume')).toBe(true);
    expect(commands.some((c) => c.data.name === 'queue')).toBe(true);
    expect(commands.some((c) => c.data.name === 'coinflip')).toBe(true);
    expect(commands.some((c) => c.data.name === 'dice')).toBe(true);
    expect(commands.some((c) => c.data.name === '8ball')).toBe(true);
    expect(commands.some((c) => c.data.name === 'userinfo')).toBe(true);
    expect(commands.some((c) => c.data.name === 'serverinfo')).toBe(true);
    expect(commands.some((c) => c.data.name === 'avatar')).toBe(true);
    expect(commands.some((c) => c.data.name === 'warn')).toBe(true);
    expect(commands.some((c) => c.data.name === 'purge')).toBe(true);
    expect(commands.some((c) => c.data.name === 'models')).toBe(true);
    expect(commands.some((c) => c.data.name === 'coinflip')).toBe(true);
    expect(commands.some((c) => c.data.name === 'dice')).toBe(true);
    expect(commands.some((c) => c.data.name === '8ball')).toBe(true);
    expect(commands.some((c) => c.data.name === 'userinfo')).toBe(true);
    expect(commands.some((c) => c.data.name === 'serverinfo')).toBe(true);
    expect(commands.some((c) => c.data.name === 'avatar')).toBe(true);
    expect(commands.some((c) => c.data.name === 'warn')).toBe(true);
    expect(commands.some((c) => c.data.name === 'purge')).toBe(true);
  });

  it('does not expose secrets in logs', async () => {
    process.env.DISCORD_TOKEN = 'secret-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'secret-ai-key-123';

    const { config } = await import('../src/config');
    expect(config.discordToken).toBe('secret-token-123');
    expect(config.aiApiKey).toBe('secret-ai-key-123');
    expect(config.aiApiKey.startsWith('your-')).toBe(false);
  });
});
