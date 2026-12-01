import { Router, Request, Response } from 'express';
import { NexusClient } from '../bot/client';
import { config } from '../config';
import { Database, addAuditLog, getRecentAuditLogs } from '../database';
import { requireAuth } from './auth';
import { aiClient } from '../ai/client';
import { AISettings, AISettingsPatch, getAISettings, updateAISettings } from '../settings';

class BadRequest extends Error {}

function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim() === '') {
    throw new BadRequest(`${field} must be a non-empty string`);
  }
  return value.trim();
}

function optionalBoolean(value: unknown, field: string): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'boolean') {
    throw new BadRequest(`${field} must be true or false`);
  }
  return value;
}

function optionalNumber(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new BadRequest(`${field} must be a number`);
  }
  if (value < min || value > max) {
    throw new BadRequest(`${field} must be between ${min} and ${max}`);
  }
  return value;
}

function publicSettings(settings: AISettings): Record<string, unknown> {
  return {
    aiModel: settings.model,
    aiFallbackModels: settings.fallbackModels,
    aiApiBaseUrl: settings.apiBaseUrl,
    aiApiKeySource: settings.apiKeySource,
    hasApiKey: Boolean(settings.apiKey),
    aiEnabled: settings.enabled,
    aiAutoRoute: settings.autoRoute,
    aiAutoScanModels: settings.autoScanModels,
    aiTemperature: settings.temperature,
    aiMaxTokens: settings.maxTokens,
    aiTimeoutMs: settings.timeoutMs,
    aiProactiveEnabled: settings.proactiveEnabled,
    aiProactiveIntervalMs: settings.proactiveIntervalMs,
  };
}

export function registerDashboardRoutes(
  router: Router,
  client: NexusClient,
  db: Database,
  onSettingsChanged?: (settings: AISettings) => void,
): void {
  router.use((_req: Request, res: Response, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // Get all AI settings (API key is never returned).
  router.get('/settings/ai', requireAuth, (_req: Request, res: Response) => {
    const settings = getAISettings(db);
    res.json({
      ...publicSettings(settings),
      activeModel: aiClient.getActiveModel(),
      models: aiClient.getAvailableModels(),
    });
  });

  // Update any subset of AI settings.
  router.post('/settings/ai', requireAuth, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;

    try {
      const patch: AISettingsPatch = {
        model: optionalString(body.aiModel, 'aiModel'),
        apiBaseUrl: optionalString(body.aiApiBaseUrl, 'aiApiBaseUrl'),
        autoRoute: optionalBoolean(body.aiAutoRoute, 'aiAutoRoute'),
        autoScanModels: optionalBoolean(body.aiAutoScanModels, 'aiAutoScanModels'),
        enabled: optionalBoolean(body.aiEnabled, 'aiEnabled'),
        proactiveEnabled: optionalBoolean(body.aiProactiveEnabled, 'aiProactiveEnabled'),
        temperature: optionalNumber(body.aiTemperature, 'aiTemperature', 0, 2),
        maxTokens: optionalNumber(body.aiMaxTokens, 'aiMaxTokens', 16, 200000),
        timeoutMs: optionalNumber(body.aiTimeoutMs, 'aiTimeoutMs', 1000, 300000),
        proactiveIntervalMs: optionalNumber(
          body.aiProactiveIntervalMs,
          'aiProactiveIntervalMs',
          10000,
          86400000,
        ),
      };

      if (body.aiFallbackModels !== undefined) {
        if (typeof body.aiFallbackModels === 'string') {
          patch.fallbackModels = body.aiFallbackModels;
        } else if (
          Array.isArray(body.aiFallbackModels) &&
          body.aiFallbackModels.every((value) => typeof value === 'string')
        ) {
          patch.fallbackModels = body.aiFallbackModels as string[];
        } else {
          throw new BadRequest('aiFallbackModels must be a string or array of strings');
        }
      }

      if (patch.apiBaseUrl !== undefined) {
        try {
          new URL(patch.apiBaseUrl);
        } catch {
          throw new BadRequest('aiApiBaseUrl must be a valid URL');
        }
      }

      if (body.aiApiKey !== undefined) {
        if (typeof body.aiApiKey !== 'string') {
          throw new BadRequest('aiApiKey must be a string');
        }
        if (body.aiApiKey.trim() !== '') patch.apiKey = body.aiApiKey.trim();
      }
      if (body.clearApiKey !== undefined) {
        if (typeof body.clearApiKey !== 'boolean') {
          throw new BadRequest('clearApiKey must be true or false');
        }
        patch.clearApiKey = body.clearApiKey;
      }

      const settings = updateAISettings(db, patch);
      onSettingsChanged?.(settings);
      addAuditLog(db, 'info', 'AI settings updated from dashboard');
      res.json({ ok: true, settings: publicSettings(settings) });
    } catch (err) {
      if (err instanceof BadRequest) {
        res.status(400).json({ error: err.message });
        return;
      }
      throw err;
    }
  });

  // Discover the provider's model catalog on demand.
  router.get('/models', requireAuth, async (_req: Request, res: Response) => {
    const models = await aiClient.scanAvailableModels();
    res.json({
      models,
      chatModels: aiClient.getChatModels(),
      activeModel: aiClient.getActiveModel(),
      configuredModel: aiClient.getConfig().model,
    });
  });

  // Read-only system information.
  router.get('/settings/bot', requireAuth, (_req: Request, res: Response) => {
    res.json({
      guildId: config.discordGuildId ?? null,
      clientId: config.discordClientId,
      ownerCount: config.ownerIds.length,
      databasePath: config.databasePath,
      logLevel: config.logLevel,
      dashboardHost: config.dashboardHost,
      dashboardPort: config.dashboardPort,
      nodeVersion: process.version,
      platform: process.platform,
      memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    });
  });

  // Get bot status
  router.get('/status', requireAuth, (_req: Request, res: Response) => {
    res.json({
      online: client.readyAt ? true : false,
      username: client.user?.username ?? null,
      guilds: client.guilds.cache.size,
      commands: client.commands.size,
      uptime: client.uptime,
      aiModel: aiClient.getActiveModel(),
    });
  });

  // Get recent logs
  router.get('/logs', requireAuth, (req: Request, res: Response) => {
    const rawLimit = req.query.limit;
    const requested = typeof rawLimit === 'string' ? Number(rawLimit) : 50;
    const limit = Math.min(Math.max(Number.isFinite(requested) ? requested : 50, 1), 200);
    const logs = getRecentAuditLogs(db, limit);
    res.json({ logs });
  });

  // Test AI connection
  router.post('/test-ai', requireAuth, async (_req: Request, res: Response) => {
    try {
      const response = await aiClient.chat(
        [{ role: 'user', content: 'Hello' }],
        `dashboard-test-${Date.now()}`,
      );
      res.json({
        ok: true,
        model: response.model,
        response: response.content.slice(0, 200),
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'AI connection test failed',
      });
    }
  });

  // Get available commands
  router.get('/commands', requireAuth, (_req: Request, res: Response) => {
    const commands = Array.from(client.commands.values()).map((c) => ({
      name: c.data.name,
      description: c.data.description,
    }));
    res.json({ commands });
  });
}
