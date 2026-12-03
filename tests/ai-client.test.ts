import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const originalEnv = process.env;

beforeEach(() => {
  process.env = { ...originalEnv };
  process.env.AI_MODEL = 'test-primary';
  process.env.AI_FALLBACK_MODELS = 'test-fallback';
  process.env.AI_FALLBACK_MODEL = '';
  process.env.AI_API_BASE_URL = 'https://integrate.api.nvidia.com/v1';
  process.env.AI_AUTO_ROUTE = 'false';
  delete process.env.AI_AUTO_SCAN_MODELS;
  vi.resetModules();
});

afterEach(() => {
  process.env = originalEnv;
  vi.resetModules();
});

describe('AI client', () => {
  it('formats request correctly', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Hello!' } }],
        model: 'nvidia/nemotron-3.5-bolt-e4b',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { aiClient: client } = await import('../src/ai/client');
    const response = await client.chat(
      [{ role: 'user', content: 'Hello' }],
      'test-request-1',
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const callArgs = fetchMock.mock.calls[0];
    expect(callArgs[0]).toBe('https://integrate.api.nvidia.com/v1/chat/completions');
    expect(callArgs[1].method).toBe('POST');
    expect(callArgs[1].headers.Authorization).toBe('Bearer test-ai-key-123');
    const body = JSON.parse(callArgs[1].body);
    expect(body.model).toBe('test-primary');
    expect(body.messages).toHaveLength(1);
    expect(body.messages[0].role).toBe('user');
    expect(body.messages[0].content).toBe('Hello');

    expect(response.content).toBe('Hello!');
    expect(response.model).toBe('nvidia/nemotron-3.5-bolt-e4b');
  });

  it('uses shorter human-like system prompt', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'hi!' } }],
        model: 'nvidia/nemotron-3.5-bolt-e4b',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { aiClient: client } = await import('../src/ai/client');
    const response = await client.chatWithMemory(
      'test-user',
      'hey',
      'test-short-request',
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const callArgs = fetchMock.mock.calls[0];
    const body = JSON.parse(callArgs[1].body);
    const systemMsg = body.messages.find((m: any) => m.role === 'system');
    expect(systemMsg.content).toContain('sweet and caring girl');
    expect(systemMsg.content).toContain('human');
    expect(systemMsg.content).toContain('never claim to be anything other than human');
    expect(systemMsg.content).toContain('sweet slang');
    expect(systemMsg.content).not.toContain('AI');
    expect(systemMsg.content).not.toContain('bot');
    expect(systemMsg.content).not.toContain('assistant');
    expect(systemMsg.content).not.toContain('language model');
    expect(systemMsg.content).not.toContain('virtual');
    expect(systemMsg.content).not.toContain('digital');
    expect(systemMsg.content).not.toContain('software');
    expect(response.content).toBe('hi!');
  });

  it('handles API errors', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => 'Unauthorized',
    });
    vi.stubGlobal('fetch', fetchMock);

    const { aiClient: client } = await import('../src/ai/client');
    await expect(client.chat([{ role: 'user', content: 'Hello' }], 'test-request-2')).rejects.toThrow();
  });

  it('handles timeouts', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';
    process.env.AI_TIMEOUT_MS = '50';

    // Mock fetch that creates a promise rejected when signal aborts
    const fetchMock = vi.fn().mockImplementation((_url: string, options: any) => {
      return new Promise((_resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          const err = new Error('Aborted') as Error & { name: string };
          err.name = 'AbortError';
          reject(err);
        });
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { aiClient: client } = await import('../src/ai/client');
    await expect(client.chat([{ role: 'user', content: 'Hello' }], 'test-request-3')).rejects.toThrow(/timed out/);
  }, 10000);

  it('deduplicates in-flight requests', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Hello!' } }],
        model: 'nvidia/nemotron-3.5-bolt-e4b',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { aiClient: client } = await import('../src/ai/client');
    const [r1, r2] = await Promise.all([
      client.chat([{ role: 'user', content: 'Hello' }], 'same-request-id'),
      client.chat([{ role: 'user', content: 'Hello' }], 'same-request-id'),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(r1).toBe(r2);
  });

  it('splits long responses for Discord', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const { aiClient: client } = await import('../src/ai/client');
    const longText = 'A'.repeat(5000);
    const chunks = client.splitForDiscord(longText, 1000);

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join('')).toBe(longText);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(1000);
    }
  });

  it('returns short response as single chunk', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const { aiClient: client } = await import('../src/ai/client');
    const chunks = client.splitForDiscord('Short response', 1000);

    expect(chunks).toEqual(['Short response']);
  });

  /* ============ Conversation memory tests ============ */

  it('chatWithMemory stores and recalls conversation history', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: 'Hi there!' } }],
          model: 'nvidia/nemotron-3.5-bolt-e4b',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: 'You mentioned your name is Alice.' } }],
          model: 'nvidia/nemotron-3.5-bolt-e4b',
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const { aiClient: client } = await import('../src/ai/client');

    // First message
    await client.chatWithMemory('user-1', 'My name is Alice', 'req-1');
    // Second message - should have memory of first
    await client.chatWithMemory('user-1', 'What is my name?', 'req-2');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    // Check that the second call included the first message in history
    const secondCall = fetchMock.mock.calls[1][1];
    const body = JSON.parse(secondCall.body);
    const userMessages = body.messages.filter((m: any) => m.role === 'user');
    expect(userMessages.some((m: any) => m.content === 'My name is Alice')).toBe(true);
  });

  it('chatWithMemory is per-user (isolated)', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'OK' } }],
        model: 'nvidia/nemotron-3.5-bolt-e4b',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { aiClient: client } = await import('../src/ai/client');

    await client.chatWithMemory('user-a', 'Hello from A', 'req-a');
    await client.chatWithMemory('user-b', 'Hello from B', 'req-b');

    // User B's call should not include user A's message
    const secondCall = fetchMock.mock.calls[1][1];
    const body = JSON.parse(secondCall.body);
    const userMessages = body.messages.filter((m: any) => m.role === 'user');
    expect(userMessages.some((m: any) => m.content === 'Hello from A')).toBe(false);
    expect(userMessages.some((m: any) => m.content === 'Hello from B')).toBe(true);
  });

  it('clearMemory removes conversation history', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'OK' } }],
        model: 'nvidia/nemotron-3.5-bolt-e4b',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { aiClient: client } = await import('../src/ai/client');

    await client.chatWithMemory('user-1', 'Remember this', 'req-1');
    client.clearMemory('user-1');

    // After clearing, next call should not have the previous message
    await client.chatWithMemory('user-1', 'Do you remember?', 'req-2');

    const secondCall = fetchMock.mock.calls[1][1];
    const body = JSON.parse(secondCall.body);
    const userMessages = body.messages.filter((m: any) => m.role === 'user');
    expect(userMessages.some((m: any) => m.content === 'Remember this')).toBe(false);
  });
});

/* ============ Fallback model tests ============ */

it('falls back to secondary model when primary fails', async () => {
  process.env.DISCORD_TOKEN = 'test-token-123';
  process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
  process.env.AI_API_KEY = 'test-ai-key-123';

  const fetchMock = vi.fn()
    .mockResolvedValueOnce({
      ok: false,
      status: 429,
      text: async () => 'Rate limited',
    })
    .mockResolvedValueOnce({
      ok: false,
      status: 429,
      text: async () => 'Rate limited',
    })
    .mockResolvedValueOnce({
      ok: false,
      status: 429,
      text: async () => 'Rate limited',
    })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Fallback response' } }],
        model: 'test-fallback',
      }),
    });
  vi.stubGlobal('fetch', fetchMock);

  const { aiClient: client } = await import('../src/ai/client');
  const response = await client.chat(
    [{ role: 'user', content: 'Hello' }],
    'test-fallback-request',
  );

  expect(fetchMock).toHaveBeenCalledTimes(4);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).model).toBe('test-primary');
  expect(JSON.parse(fetchMock.mock.calls[3][1].body).model).toBe('test-fallback');
  expect(response.content).toBe('Fallback response');
  expect(response.model).toBe('test-fallback');
});

it('throws when all models fail', async () => {
  process.env.DISCORD_TOKEN = 'test-token-123';
  process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
  process.env.AI_API_KEY = 'test-ai-key-123';

  const fetchMock = vi.fn().mockResolvedValue({
    ok: false,
    status: 500,
    text: async () => 'Internal Server Error',
  });
  vi.stubGlobal('fetch', fetchMock);

  const { aiClient: client } = await import('../src/ai/client');
  await expect(
    client.chat([{ role: 'user', content: 'Hello' }], 'test-all-fail'),
  ).rejects.toThrow(/AI API returned status 500/);
  // 2 models × 3 attempts each = 6 calls
  expect(fetchMock).toHaveBeenCalledTimes(6);
});

/* ============ Automatic model recovery tests ============ */

it('recovers with a discovered model when configured models are retired', async () => {
  process.env.DISCORD_TOKEN = 'test-token-123';
  process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
  process.env.AI_API_KEY = 'test-ai-key-123';
  process.env.AI_MODEL = 'retired-primary';
  process.env.AI_FALLBACK_MODELS = 'retired-fallback';
  process.env.AI_AUTO_ROUTE = 'true';

  const responses = [
    { ok: false, status: 410, text: async () => 'model reached end of life' },
    { ok: false, status: 404, text: async () => 'model not found' },
    {
      ok: true,
      json: async () => ({ data: [{ id: 'acme/chat-pro' }] }),
    },
    {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Recovered!' } }],
        model: 'acme/chat-pro',
      }),
    },
    {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Still working!' } }],
        model: 'acme/chat-pro',
      }),
    },
  ];
  const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(responses.shift()));
  vi.stubGlobal('fetch', fetchMock);

  const { aiClient: client } = await import('../src/ai/client');

  const first = await client.chat([{ role: 'user', content: 'Hello' }], 'recover-1');
  expect(first.content).toBe('Recovered!');
  expect(fetchMock).toHaveBeenCalledTimes(4);

  const modelListCall = fetchMock.mock.calls[2];
  expect(modelListCall[0]).toBe('https://integrate.api.nvidia.com/v1/models');

  const recoveryCall = fetchMock.mock.calls[3];
  expect(JSON.parse(recoveryCall[1].body).model).toBe('acme/chat-pro');

  // The recovered model is used first for subsequent requests.
  const second = await client.chat([{ role: 'user', content: 'Again' }], 'recover-2');
  expect(second.content).toBe('Still working!');
  const secondCall = fetchMock.mock.calls[4];
  expect(JSON.parse(secondCall[1].body).model).toBe('acme/chat-pro');
});

it('auto-routes to the best ranked chat model when AI_MODEL=auto', async () => {
  process.env.DISCORD_TOKEN = 'test-token-123';
  process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
  process.env.AI_API_KEY = 'test-ai-key-123';
  process.env.AI_MODEL = 'auto';
  process.env.AI_FALLBACK_MODELS = 'emergency-fallback';
  process.env.AI_AUTO_ROUTE = 'true';

  const fetchMock = vi.fn()
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: [
          { id: 'acme/embed-1b' },
          { id: 'acme/big-chat' },
          { id: 'acme/tiny-chat-small' },
        ],
      }),
    })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Auto routed!' } }],
        model: 'acme/tiny-chat-small',
      }),
    });
  vi.stubGlobal('fetch', fetchMock);

  const { aiClient: client } = await import('../src/ai/client');

  await client.initialize();
  expect(client.getActiveModel()).toBe('acme/tiny-chat-small');

  const response = await client.chat(
    [{ role: 'user', content: 'Hello' }],
    'auto-route-1',
  );

  expect(response.content).toBe('Auto routed!');
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(JSON.parse(fetchMock.mock.calls[1][1].body).model).toBe('acme/tiny-chat-small');
});
