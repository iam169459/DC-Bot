import { config } from '../config';
import { Database, getSetting, setSetting } from '../database';

/**
 * Effective AI settings: database overrides (managed from the dashboard)
 * layered on top of the environment-based defaults from config.
 */
export interface AISettings {
  model: string;
  fallbackModels: string[];
  apiBaseUrl: string;
  apiKey: string;
  apiKeySource: 'dashboard' | 'environment';
  autoRoute: boolean;
  autoScanModels: boolean;
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
  enabled: boolean;
  proactiveEnabled: boolean;
  proactiveIntervalMs: number;
}

export interface AISettingsPatch {
  model?: string;
  fallbackModels?: string | string[];
  apiBaseUrl?: string;
  apiKey?: string;
  clearApiKey?: boolean;
  autoRoute?: boolean;
  autoScanModels?: boolean;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  enabled?: boolean;
  proactiveEnabled?: boolean;
  proactiveIntervalMs?: number;
}

function readBoolean(value: string | null, fallback: boolean): boolean {
  if (value === null || value.trim() === '') return fallback;
  return value.trim().toLowerCase() === 'true';
}

function readNumber(
  value: string | null,
  fallback: number,
  min: number,
  max: number,
): number {
  if (value === null || value.trim() === '') return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

function readList(value: string | null, fallback: string[]): string[] {
  if (value === null) return [...fallback];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function getAISettings(db: Database): AISettings {
  const storedKey = getSetting(db, 'ai_api_key') ?? '';

  return {
    model: (getSetting(db, 'ai_model') ?? '').trim() || config.aiModel,
    fallbackModels: readList(
      getSetting(db, 'ai_fallback_models'),
      config.aiFallbackModels,
    ),
    apiBaseUrl:
      (getSetting(db, 'ai_api_base_url') ?? '').trim() || config.aiApiBaseUrl,
    apiKey: storedKey.trim() || config.aiApiKey,
    apiKeySource: storedKey.trim() ? 'dashboard' : 'environment',
    autoRoute: readBoolean(getSetting(db, 'ai_auto_route'), config.aiAutoRoute),
    autoScanModels: readBoolean(
      getSetting(db, 'ai_auto_scan_models'),
      config.aiAutoScanModels,
    ),
    temperature: readNumber(
      getSetting(db, 'ai_temperature'),
      config.aiTemperature,
      0,
      2,
    ),
    maxTokens: readNumber(
      getSetting(db, 'ai_max_tokens'),
      config.aiMaxTokens,
      16,
      200000,
    ),
    timeoutMs: readNumber(
      getSetting(db, 'ai_timeout_ms'),
      config.aiTimeoutMs,
      1000,
      300000,
    ),
    enabled: readBoolean(getSetting(db, 'ai_enabled'), true),
    proactiveEnabled: readBoolean(
      getSetting(db, 'ai_proactive_enabled'),
      config.aiProactiveEnabled,
    ),
    proactiveIntervalMs: readNumber(
      getSetting(db, 'ai_proactive_interval_ms'),
      config.aiProactiveIntervalMs,
      10000,
      86400000,
    ),
  };
}

/**
 * Persist the provided settings and return the new effective settings.
 * Values are assumed to be validated by the API layer.
 */
export function updateAISettings(db: Database, patch: AISettingsPatch): AISettings {
  if (patch.model !== undefined) setSetting(db, 'ai_model', patch.model.trim());

  if (patch.fallbackModels !== undefined) {
    const list = Array.isArray(patch.fallbackModels)
      ? patch.fallbackModels
      : patch.fallbackModels.split(',');
    setSetting(
      db,
      'ai_fallback_models',
      list.map((m) => m.trim()).filter((m) => m.length > 0).join(','),
    );
  }

  if (patch.apiBaseUrl !== undefined) {
    setSetting(db, 'ai_api_base_url', patch.apiBaseUrl.trim());
  }

  if (patch.clearApiKey) {
    setSetting(db, 'ai_api_key', '');
  } else if (patch.apiKey !== undefined && patch.apiKey.trim() !== '') {
    setSetting(db, 'ai_api_key', patch.apiKey.trim());
  }

  if (patch.autoRoute !== undefined) {
    setSetting(db, 'ai_auto_route', String(patch.autoRoute));
  }
  if (patch.autoScanModels !== undefined) {
    setSetting(db, 'ai_auto_scan_models', String(patch.autoScanModels));
  }
  if (patch.temperature !== undefined) {
    setSetting(db, 'ai_temperature', String(patch.temperature));
  }
  if (patch.maxTokens !== undefined) {
    setSetting(db, 'ai_max_tokens', String(patch.maxTokens));
  }
  if (patch.timeoutMs !== undefined) {
    setSetting(db, 'ai_timeout_ms', String(patch.timeoutMs));
  }
  if (patch.enabled !== undefined) {
    setSetting(db, 'ai_enabled', String(patch.enabled));
  }
  if (patch.proactiveEnabled !== undefined) {
    setSetting(db, 'ai_proactive_enabled', String(patch.proactiveEnabled));
  }
  if (patch.proactiveIntervalMs !== undefined) {
    setSetting(db, 'ai_proactive_interval_ms', String(patch.proactiveIntervalMs));
  }

  return getAISettings(db);
}
