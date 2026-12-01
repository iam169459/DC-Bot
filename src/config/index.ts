import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { logger } from '../utils/logger';

export interface BotConfig {
  discordToken: string;
  discordClientId: string;
  discordGuildId?: string;
  ownerIds: string[];
  aiApiKey: string;
  aiApiBaseUrl: string;
  aiModel: string;
  aiFallbackModels: string[];
  aiTemperature: number;
  aiMaxTokens: number;
  aiTimeoutMs: number;
  aiAutoScanModels: boolean;
  aiAutoRoute: boolean;
  aiProactiveEnabled: boolean;
  aiProactiveIntervalMs: number;
  dashboardEnabled: boolean;
  dashboardHost: string;
  dashboardPort: number;
  dashboardPassword?: string;
  dashboardSessionSecret?: string;
  databasePath: string;
  logLevel: string;
}

function requireEnv(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];
  if (!value || value.trim() === '' || value.startsWith('your-')) {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
        'Copy .env.example to .env and fill in real values.',
    );
  }
  return value.trim();
}

function optionalEnv(env: NodeJS.ProcessEnv, name: string, fallback: string): string {
  const value = env[name];
  return value && value.trim() !== '' ? value.trim() : fallback;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): BotConfig {
  const token = requireEnv(env, 'DISCORD_TOKEN');
  const clientId = requireEnv(env, 'DISCORD_CLIENT_ID');
  const guildId = optionalEnv(env, 'DISCORD_GUILD_ID', '');
  const aiApiKey = requireEnv(env, 'AI_API_KEY');
  const aiApiBaseUrl = optionalEnv(env, 'AI_API_BASE_URL', 'https://integrate.api.nvidia.com/v1');
  const aiModel = optionalEnv(env, 'AI_MODEL', 'auto');
  // Accept both the documented singular name and the plural list name.
  const aiFallbackModels = optionalEnv(
    env,
    'AI_FALLBACK_MODELS',
    optionalEnv(env, 'AI_FALLBACK_MODEL', 'nvidia/nemotron-3.5-bolt-e4b'),
  )
    .split(',')
    .map((m) => m.trim())
    .filter((m) => m.length > 0);
  const aiAutoScanModels = optionalEnv(env, 'AI_AUTO_SCAN_MODELS', 'false').toLowerCase() === 'true';
  const aiAutoRoute = optionalEnv(env, 'AI_AUTO_ROUTE', 'true').toLowerCase() !== 'false';
  const aiTemperatureRaw = Number(optionalEnv(env, 'AI_TEMPERATURE', '0.85'));
  const aiMaxTokensRaw = Number(optionalEnv(env, 'AI_MAX_TOKENS', '1200'));
  const aiTimeoutMsRaw = Number(optionalEnv(env, 'AI_TIMEOUT_MS', '60000'));
  const aiTemperature = Number.isFinite(aiTemperatureRaw) ? aiTemperatureRaw : 0.85;
  const aiMaxTokens = Number.isFinite(aiMaxTokensRaw) ? aiMaxTokensRaw : 1200;
  const aiTimeoutMs = Number.isFinite(aiTimeoutMsRaw) ? aiTimeoutMsRaw : 60000;
  const aiProactiveEnabled = optionalEnv(env, 'AI_PROACTIVE_ENABLED', 'true').toLowerCase() === 'true';
  const aiProactiveIntervalMs = Number(optionalEnv(env, 'AI_PROACTIVE_INTERVAL_MS', '300000')) || 300000;

  const dashboardEnabled = optionalEnv(env, 'DASHBOARD_ENABLED', 'false').toLowerCase() === 'true';
  const dashboardHost = optionalEnv(env, 'DASHBOARD_HOST', '0.0.0.0');
  const dashboardPort = Number(optionalEnv(env, 'DASHBOARD_PORT', '3000')) || 3000;
  const dashboardPassword = optionalEnv(env, 'DASHBOARD_PASSWORD', '');
  let dashboardSessionSecret = optionalEnv(env, 'DASHBOARD_SESSION_SECRET', '');

  if (dashboardEnabled && !dashboardPassword) {
    throw new Error(
      'DASHBOARD_ENABLED=true requires DASHBOARD_PASSWORD.',
    );
  }
  if (dashboardEnabled && !dashboardSessionSecret) {
    dashboardSessionSecret = crypto.randomBytes(32).toString('hex');
    logger.warn(
      'DASHBOARD_SESSION_SECRET not set; auto-generated a random secret. ' +
        'Sessions will be invalidated on restart.',
    );
  }

  const databasePath = optionalEnv(env, 'DATABASE_PATH', 'data/nexus.db');
  const dbDir = path.dirname(databasePath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const logLevel = optionalEnv(env, 'LOG_LEVEL', 'info');

  return {
    discordToken: token,
    discordClientId: clientId,
    discordGuildId: guildId || undefined,
    ownerIds: optionalEnv(env, 'OWNER_IDS', '')
      .split(',')
      .map((id) => id.trim())
      .filter((id) => /^\d{17,20}$/.test(id)),
    aiApiKey,
    aiApiBaseUrl,
    aiModel,
    aiFallbackModels,
    aiTemperature,
    aiMaxTokens,
    aiTimeoutMs,
    aiAutoScanModels,
    aiAutoRoute,
    aiProactiveEnabled,
    aiProactiveIntervalMs,
    dashboardEnabled,
    dashboardHost,
    dashboardPort,
    dashboardPassword: dashboardPassword || undefined,
    dashboardSessionSecret: dashboardSessionSecret || undefined,
    databasePath,
    logLevel,
  };
}

export const config = loadConfig();
