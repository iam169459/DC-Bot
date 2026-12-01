import { describe, it, expect, vi } from 'vitest';

describe('Dashboard authentication', () => {
  it('login handler validates password', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';
    process.env.DASHBOARD_ENABLED = 'true';
    process.env.DASHBOARD_PASSWORD = 'test-password-123';
    process.env.DASHBOARD_SESSION_SECRET = 'test-session-secret-123';

    const { loginHandler } = await import('../src/dashboard/auth');

    const mockReq = {
      body: { password: 'test-password-123' },
      app: { locals: { dashboardPassword: 'test-password-123' } },
      session: {
        regenerate: (callback: (err?: Error | null) => void) => callback(null),
        save: (callback: (err?: Error | null) => void) => callback(null),
      },
    } as any;
    const mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as any;

    loginHandler(mockReq, mockRes);
    expect(mockRes.json).toHaveBeenCalledWith({ ok: true });
    expect(mockReq.session.authenticated).toBe(true);
  });

  it('rejects wrong password', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';
    process.env.DASHBOARD_ENABLED = 'true';
    process.env.DASHBOARD_PASSWORD = 'test-password-123';
    process.env.DASHBOARD_SESSION_SECRET = 'test-session-secret-123';

    const { loginHandler } = await import('../src/dashboard/auth');

    const mockReq = {
      body: { password: 'wrong-password' },
      app: { locals: { dashboardPassword: 'test-password-123' } },
      session: {},
    } as any;
    const mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as any;

    loginHandler(mockReq, mockRes);
    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ error: 'Invalid password' });
  });

  it('requireAuth rejects unauthenticated requests', async () => {
    const { requireAuth } = await import('../src/dashboard/auth');

    const mockReq = { session: {} } as any;
    const mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as any;
    const mockNext = vi.fn();

    requireAuth(mockReq, mockRes, mockNext);
    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('requireAuth allows authenticated requests', async () => {
    const { requireAuth } = await import('../src/dashboard/auth');

    const mockReq = { session: { authenticated: true } } as any;
    const mockRes = {} as any;
    const mockNext = vi.fn();

    requireAuth(mockReq, mockRes, mockNext);
    expect(mockNext).toHaveBeenCalled();
  });
});

describe('Dashboard settings validation', () => {
  it('validates AI model input', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'test-ai-key-123';

    const { registerDashboardRoutes } = await import('../src/dashboard/routes');
    const { Database } = await import('../src/database');
    const { NexusClient } = await import('../src/bot/client');

    const db = new Database(':memory:');
    const client = new NexusClient();

    const router = {
      use: vi.fn(),
      get: vi.fn(),
      post: vi.fn(),
    } as any;

    registerDashboardRoutes(router, client, db);

    // Find the POST /settings/ai handler
    const postHandler = router.post.mock.calls.find((call: any[]) => call[0] === '/settings/ai');
    expect(postHandler).toBeDefined();

    const handler = postHandler[2]; // Third arg is the handler

    const mockReq = {
      body: { aiModel: '' },
      session: { authenticated: true },
    } as any;
    const mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as any;

    await handler(mockReq, mockRes);
    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith({ error: 'aiModel must be a non-empty string' });

    db.close();
  });
});

describe('Dashboard AI settings API', () => {
  it('saves all AI settings and never returns the API key', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'env-ai-key';

    const { registerDashboardRoutes } = await import('../src/dashboard/routes');
    const { Database, getSetting } = await import('../src/database');
    const { NexusClient } = await import('../src/bot/client');

    const db = new Database(':memory:');
    const client = new NexusClient();
    const router = { use: vi.fn(), get: vi.fn(), post: vi.fn() } as any;
    const changes: unknown[] = [];
    registerDashboardRoutes(router, client, db, (settings) => changes.push(settings));

    const postHandler = router.post.mock.calls.find(
      (call: any[]) => call[0] === '/settings/ai',
    )[2];
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as any;

    await postHandler(
      {
        body: {
          aiModel: 'acme/chat-pro',
          aiFallbackModels: 'backup-a, backup-b',
          aiAutoRoute: false,
          aiAutoScanModels: true,
          aiTemperature: 0.5,
          aiMaxTokens: 800,
          aiTimeoutMs: 30000,
          aiProactiveEnabled: false,
          aiProactiveIntervalMs: 120000,
          aiApiKey: 'secret-dashboard-key',
        },
      },
      res,
    );

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }));
    expect(getSetting(db, 'ai_model')).toBe('acme/chat-pro');
    expect(getSetting(db, 'ai_fallback_models')).toBe('backup-a,backup-b');
    expect(getSetting(db, 'ai_auto_route')).toBe('false');
    expect(getSetting(db, 'ai_auto_scan_models')).toBe('true');
    expect(getSetting(db, 'ai_temperature')).toBe('0.5');
    expect(getSetting(db, 'ai_max_tokens')).toBe('800');
    expect(getSetting(db, 'ai_timeout_ms')).toBe('30000');
    expect(getSetting(db, 'ai_proactive_enabled')).toBe('false');
    expect(getSetting(db, 'ai_proactive_interval_ms')).toBe('120000');
    expect(getSetting(db, 'ai_api_key')).toBe('secret-dashboard-key');
    expect(changes).toHaveLength(1);

    const getHandler = router.get.mock.calls.find(
      (call: any[]) => call[0] === '/settings/ai',
    )[2];
    const getRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as any;

    getHandler({}, getRes);
    const payload = getRes.json.mock.calls[0][0];
    expect(payload.hasApiKey).toBe(true);
    expect(payload.aiApiKeySource).toBe('dashboard');
    expect(payload.aiApiKey).toBeUndefined();
    expect(payload.aiFallbackModels).toEqual(['backup-a', 'backup-b']);
    expect(payload.aiAutoRoute).toBe(false);

    db.close();
  });

  it('rejects invalid settings with a clear error', async () => {
    process.env.DISCORD_TOKEN = 'test-token-123';
    process.env.DISCORD_CLIENT_ID = 'test-client-id-123';
    process.env.AI_API_KEY = 'env-ai-key';

    const { registerDashboardRoutes } = await import('../src/dashboard/routes');
    const { Database } = await import('../src/database');
    const { NexusClient } = await import('../src/bot/client');

    const db = new Database(':memory:');
    const client = new NexusClient();
    const router = { use: vi.fn(), get: vi.fn(), post: vi.fn() } as any;
    registerDashboardRoutes(router, client, db);

    const postHandler = router.post.mock.calls.find(
      (call: any[]) => call[0] === '/settings/ai',
    )[2];
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as any;

    await postHandler({ body: { aiTemperature: 99 } }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: 'aiTemperature must be between 0 and 2',
    });

    db.close();
  });
});
