import { describe, it, expect } from 'vitest';

describe('Ping command', () => {
  it('has correct structure', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const { command } = await import('../src/bot/commands/ping');
    expect(command.data.name).toBe('ping');
    expect(command.category).toBe('general');
    expect(typeof command.execute).toBe('function');
  });
});

describe('Help command', () => {
  it('has correct structure', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const { command } = await import('../src/bot/commands/help');
    expect(command.data.name).toBe('help');
    expect(command.category).toBe('general');
    expect(typeof command.execute).toBe('function');
  });
});
