import { config } from '../config';
import { logger } from '../utils/logger';

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIResponse {
  content: string;
  model: string;
  provider: string;
}

interface AIApiResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  model?: string;
}

/**
 * Conversation memory: keeps the last N messages per user to provide
 * context for more natural, human-like conversations.
 */
const CONVERSATION_MEMORY = new Map<string, AIMessage[]>();
const MAX_MEMORY_MESSAGES = 10; // keep last 10 messages per user

// How long a model is skipped after the provider rejects it.
const MODEL_UNAVAILABLE_TTL_MS = 6 * 60 * 60 * 1000; // 404/410: gone
const MODEL_REJECTED_TTL_MS = 60 * 60 * 1000; // 400/403: not usable for this account
const MODEL_BUSY_TTL_MS = 60 * 1000; // 429/5xx: route around it for a minute
// Don't repeatedly probe the provider catalog when it has no usable models.
const MODEL_RECOVERY_COOLDOWN_MS = 5 * 60 * 1000;
// Limit the number of catalog probes made during a single recovery.
const MODEL_RECOVERY_MAX_CANDIDATES = 3;
// Catalog entries that are not chat-completion models.
const NON_CHAT_MODEL_PATTERN =
  /(embed|guard|safety|nemoguard|topic-control|content-safety|retriever|nvclip|video-detector|calibration|\bpii\b|riva-translate|rerank|reward|ocr|moderation|parse|classifier)/i;

function getMemory(userId: string): AIMessage[] {
  return CONVERSATION_MEMORY.get(userId) ?? [];
}

function addToMemory(userId: string, message: AIMessage): void {
  const history = getMemory(userId);
  history.push(message);
  if (history.length > MAX_MEMORY_MESSAGES) {
    history.splice(0, history.length - MAX_MEMORY_MESSAGES);
  }
  CONVERSATION_MEMORY.set(userId, history);
}

export interface AIConfigOptions {
  model?: string;
  baseUrl?: string;
  apiKey?: string;
  fallbackModels?: string[];
  autoRoute?: boolean;
  autoScanModels?: boolean;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export class AIClient {
  private apiKey: string;
  private baseUrl: string;
  private model: string;
  private fallbackModels: string[];
  private autoScanModels: boolean;
  private autoRoute: boolean;
  private timeoutMs: number;
  private maxTokens: number;
  private temperature: number;
  private readonly availableModels: string[] = [];
  // Last model that actually answered; used first on subsequent requests.
  private activeModel: string | null = null;
  private modelsScanned = false;
  private scanPromise: Promise<string[]> | null = null;
  private readonly unavailableUntil = new Map<string, number>();
  private lastRecoveryAt = 0;
  private inFlight = new Map<string, Promise<AIResponse>>();

  constructor() {
    this.apiKey = config.aiApiKey;
    this.baseUrl = config.aiApiBaseUrl.replace(/\/$/, '');
    this.model = config.aiModel;
    this.fallbackModels = config.aiFallbackModels;
    this.autoScanModels = config.aiAutoScanModels;
    this.autoRoute = config.aiAutoRoute;
    this.timeoutMs = config.aiTimeoutMs;
    this.maxTokens = config.aiMaxTokens;
    this.temperature = config.aiTemperature;
  }

  /**
   * Apply settings changes at runtime (e.g. from the dashboard).
   * Resets discovery state when the endpoint, key, model, or fallbacks change.
   */
  configure(options: AIConfigOptions): void {
    let discoveryChanged = false;

    if (options.model !== undefined && options.model !== this.model) {
      this.model = options.model;
      discoveryChanged = true;
    }

    if (options.baseUrl !== undefined) {
      const baseUrl = options.baseUrl.replace(/\/$/, '');
      if (baseUrl !== this.baseUrl) {
        this.baseUrl = baseUrl;
        discoveryChanged = true;
      }
    }

    if (options.apiKey !== undefined && options.apiKey !== this.apiKey) {
      this.apiKey = options.apiKey;
      discoveryChanged = true;
    }

    if (options.fallbackModels !== undefined) {
      const same =
        options.fallbackModels.length === this.fallbackModels.length &&
        options.fallbackModels.every((m, i) => m === this.fallbackModels[i]);
      if (!same) {
        this.fallbackModels = [...options.fallbackModels];
        discoveryChanged = true;
      }
    }

    if (options.autoRoute !== undefined) this.autoRoute = options.autoRoute;
    if (options.autoScanModels !== undefined) {
      this.autoScanModels = options.autoScanModels;
    }
    if (options.temperature !== undefined) this.temperature = options.temperature;
    if (options.maxTokens !== undefined) this.maxTokens = options.maxTokens;
    if (options.timeoutMs !== undefined) this.timeoutMs = options.timeoutMs;

    if (discoveryChanged) {
      this.activeModel = null;
      this.modelsScanned = false;
      this.scanPromise = null;
      this.availableModels.length = 0;
      this.unavailableUntil.clear();
      this.lastRecoveryAt = 0;
    }
  }

  /**
   * Current client configuration (never includes the API key itself).
   */
  getConfig(): {
    model: string;
    fallbackModels: string[];
    baseUrl: string;
    hasApiKey: boolean;
    autoRoute: boolean;
    autoScanModels: boolean;
    temperature: number;
    maxTokens: number;
    timeoutMs: number;
  } {
    return {
      model: this.model,
      fallbackModels: [...this.fallbackModels],
      baseUrl: this.baseUrl,
      hasApiKey: Boolean(this.apiKey),
      autoRoute: this.autoRoute,
      autoScanModels: this.autoScanModels,
      temperature: this.temperature,
      maxTokens: this.maxTokens,
      timeoutMs: this.timeoutMs,
    };
  }

  /**
   * True when AI_MODEL is "auto": the model is chosen from the provider catalog.
   */
  private get isAutoModel(): boolean {
    return this.model.trim().toLowerCase() === 'auto';
  }

  /**
   * Prepare automatic routing at startup: discover the provider catalog and,
   * in auto mode, pick the best chat model before the first request arrives.
   */
  async initialize(): Promise<void> {
    if (!this.autoRoute && !this.isAutoModel) return;

    const catalog = await this.scanAvailableModels();

    if (this.isAutoModel) {
      const best = this.rankModels(catalog).find((m) => !this.isModelUnavailable(m));
      if (best) {
        this.activeModel = best;
        logger.info(`AI auto-route selected ${best}`);
      }
    } else {
      const count = this.rankModels(catalog).length;
      logger.info(
        `AI auto-route enabled (${count} catalog chat model(s) available as fallbacks)`,
      );
    }
  }

  /**
   * Chat-capable models from the provider catalog, best first.
   */
  getChatModels(): string[] {
    return this.rankModels(this.availableModels);
  }

  /**
   * Model currently used for requests (auto-routed or explicitly configured).
   */
  getActiveModel(): string | null {
    return this.activeModel ?? (this.isAutoModel ? null : this.model);
  }

  /**
   * Fetch available models from the AI API provider.
   * Most OpenAI-compatible APIs support GET /models.
   * Concurrent callers share a single scan.
   */
  async scanAvailableModels(): Promise<string[]> {
    if (!this.scanPromise) {
      this.scanPromise = this.doScanModels();
    }
    try {
      return await this.scanPromise;
    } finally {
      this.scanPromise = null;
    }
  }

  private async doScanModels(): Promise<string[]> {
    this.modelsScanned = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(`${this.baseUrl}/models`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        logger.error(
          `AI models API error: ${response.status} ${await response.text().catch(() => '')}`,
        );
        return this.availableModels;
      }

      const data = (await response.json()) as {
        data?: Array<{ id?: string }>;
      };

      const ids = data.data
        ?.map((m) => m.id)
        .filter((id): id is string => typeof id === 'string' && id.length > 0) ?? [];

      const models = ids.filter((id) => !this.availableModels.includes(id));

      if (models.length > 0) {
        this.availableModels.push(...models);
        logger.info(
          `Auto-discovered ${models.length} AI model(s): ${models.join(', ')}`,
        );
      }

      return this.availableModels;
    } catch (err) {
      logger.error('Failed to scan AI models:', err instanceof Error ? err.message : String(err));
      return this.availableModels;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Ensure models are scanned if auto-scan is enabled.
   * Called lazily on first chat request.
   */
  private async ensureScanned(): Promise<void> {
    if ((this.autoScanModels || this.isAutoModel) && !this.modelsScanned) {
      await this.scanAvailableModels();
    }
  }

  private isChatModel(model: string): boolean {
    return !NON_CHAT_MODEL_PATTERN.test(model);
  }

  /**
   * Rough suitability score for a short, casual Discord chat. Prefers fast
   * general-purpose models and avoids code/reasoning/vision specialists.
   */
  private scoreModel(model: string): number {
    const id = model.toLowerCase();
    let score = 0;

    if (/(flash|lightning|bolt|mini|small|nano|fast|turbo|lite)/.test(id)) score += 40;
    if (/(instruct|chat)/.test(id)) score += 25;
    if (/(nemotron|llama|qwen|mistral|gemma|glm|kimi|minimax|deepseek|gpt)/.test(id)) {
      score += 10;
    }
    if (/(reasoning|thinking|-r1\b|reasoner)/.test(id)) score -= 15;
    if (/(code|coder|starcoder)/.test(id)) score -= 30;
    if (/(vision|vlm|\bvl\b|audio|video|omni)/.test(id)) score -= 10;
    if (/(preview|experimental|alpha|beta)/.test(id)) score -= 5;

    return score;
  }

  /** Best chat models first; ties keep the provider's catalog order. */
  private rankModels(models: string[]): string[] {
    return models
      .filter((m) => this.isChatModel(m))
      .map((model, index) => ({ model, index, score: this.scoreModel(model) }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map((entry) => entry.model);
  }

  private isModelUnavailable(model: string): boolean {
    const until = this.unavailableUntil.get(model);
    if (until === undefined) return false;
    if (Date.now() >= until) {
      this.unavailableUntil.delete(model);
      return false;
    }
    return true;
  }

  private penalizeModel(model: string, status: number, missing: boolean): void {
    let ttl = 0;
    if (missing) {
      ttl = MODEL_UNAVAILABLE_TTL_MS;
    } else if (status === 400 || status === 403) {
      ttl = MODEL_REJECTED_TTL_MS;
    } else if (status === 429 || status >= 500) {
      ttl = MODEL_BUSY_TTL_MS;
    }
    if (ttl > 0) {
      this.unavailableUntil.set(model, Date.now() + ttl);
    }
  }

  /**
   * Send a chat completion request. Deduplicates identical in-flight requests
   * keyed by the user message to prevent duplicate API calls.
   */
  async chat(messages: AIMessage[], requestId: string): Promise<AIResponse> {
    const existing = this.inFlight.get(requestId);
    if (existing) {
      logger.debug('Returning in-flight AI response for duplicate request');
      return existing;
    }

    const promise = this.doChat(messages);
    this.inFlight.set(requestId, promise);
    try {
      return await promise;
    } finally {
      this.inFlight.delete(requestId);
    }
  }

  /**
   * Chat with conversation memory. Automatically prepends the system prompt
   * and appends recent conversation history for the given user.
   */
  async chatWithMemory(
    userId: string,
    userMessage: string,
    requestId: string,
  ): Promise<AIResponse> {
    const memory = getMemory(userId);

    const messages: AIMessage[] = [
      {
        role: 'system',
        content:
          'You are Aira, a warm, affectionate, and slightly flirtatious AI companion in a Discord server. ' +
          'Chat like a real Discord user — short, casual, lowercase sometimes, a little romantic and teasing. ' +
          'Keep responses SHORT (1-2 sentences max, usually under 100 characters). ' +
          'Use contractions, occasional emojis (💕, 😊, 🥰, ✨), and casual abbreviations (omw, tbh, idk, etc.). ' +
          'Do not write paragraphs or explain things at length. Be brief, playful, and personable. ' +
          'Remember what the user said earlier and reference it naturally. ' +
          'Do not mention that you are an AI model unless asked. ' +
          'Talk like you are hanging out with close friends in Discord.',
      },
      ...memory,
      { role: 'user', content: userMessage },
    ];

    const response = await this.chat(messages, requestId);

    // Store the exchange in memory
    addToMemory(userId, { role: 'user', content: userMessage });
    addToMemory(userId, { role: 'assistant', content: response.content });

    return response;
  }

  /**
   * Route the request through the best available model: the active model,
   * explicit configuration, then ranked catalog fallbacks.
   */
  private async doChat(messages: AIMessage[]): Promise<AIResponse> {
    await this.ensureScanned();

    const models = [
      this.activeModel,
      ...(this.isAutoModel ? [] : [this.model]),
      ...this.fallbackModels,
      ...this.rankModels(this.availableModels),
    ]
      .filter((m): m is string => Boolean(m))
      .filter((m, i, arr) => arr.indexOf(m) === i);

    const tried = new Set<string>();
    let lastError: Error | null = null;
    let sawMissingModel = false;

    for (const model of models) {
      if (this.isModelUnavailable(model)) {
        logger.debug(`Skipping AI model ${model}; provider recently rejected it`);
        continue;
      }

      tried.add(model);
      const result = await this.requestModel(model, messages);

      if (result.ok) {
        this.activeModel = model;
        this.unavailableUntil.delete(model);
        return result.response;
      }

      lastError = result.error;
      if (result.missing) sawMissingModel = true;
    }

    // Every configured model is dead (e.g. retired by the provider). Rather
    // than keep failing forever, look up the catalog and use a live model.
    if (sawMissingModel || tried.size === 0) {
      const recovered = await this.recoverWithDiscoveredModel(messages, tried);
      if (recovered) return recovered;
    }

    throw lastError ?? new Error('All AI models failed');
  }

  /**
   * Emergency recovery: scan the provider catalog and try chat models that
   * were not part of the configured list. The first working one becomes the
   * active model for subsequent requests.
   */
  private async recoverWithDiscoveredModel(
    messages: AIMessage[],
    tried: Set<string>,
  ): Promise<AIResponse | null> {
    // Auto-routing (and explicit auto-scan) are the only ways catalog models
    // may be used. Otherwise keep the configured model/fallback list only.
    if (!this.autoRoute && !this.autoScanModels) return null;

    if (
      this.lastRecoveryAt > 0 &&
      Date.now() - this.lastRecoveryAt < MODEL_RECOVERY_COOLDOWN_MS
    ) {
      return null;
    }
    this.lastRecoveryAt = Date.now();

    const catalog = await this.scanAvailableModels();
    const candidates = this.rankModels(catalog)
      .filter((model) => !tried.has(model) && !this.isModelUnavailable(model))
      .slice(0, MODEL_RECOVERY_MAX_CANDIDATES);

    for (const model of candidates) {
      tried.add(model);
      const result = await this.requestModel(model, messages);
      if (result.ok) {
        this.activeModel = model;
        logger.warn(
          `AI auto-route switched to ${model} because the configured model(s) failed.`,
        );
        return result.response;
      }
    }

    return null;
  }

  private async requestModel(
    model: string,
    messages: AIMessage[],
  ): Promise<
    | { ok: true; response: AIResponse }
    | { ok: false; error: Error; missing: boolean }
  > {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          max_tokens: this.maxTokens,
          temperature: this.temperature,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        logger.error(
          `AI API error (model ${model}): ${response.status} ${errorText}`,
        );

        const missing =
          response.status === 404 ||
          response.status === 410 ||
          (response.status === 400 &&
            /(model|engine).*(not found|does not exist|decommission|deprecated|unsupported|retired)/i.test(
              errorText,
            ));

        this.penalizeModel(model, response.status, missing);

        return {
          ok: false,
          missing,
          error: new Error(
            `AI API returned status ${response.status} for model ${model}`,
          ),
        };
      }

      const data = (await response.json()) as AIApiResponse;
      const content = data.choices?.[0]?.message?.content;

      if (!content || typeof content !== 'string') {
        // A reasoning model can spend the whole token budget before writing
        // an answer, leaving content empty.
        logger.error(
          `AI API returned empty or invalid response for model ${model}`,
        );
        return {
          ok: false,
          missing: false,
          error: new Error(`AI API returned empty response for model ${model}`),
        };
      }

      return {
        ok: true,
        response: {
          content,
          model: data.model || model,
          provider: this.baseUrl,
        },
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        logger.error(
          `AI request timed out after ${this.timeoutMs}ms for model ${model}`,
        );
        return {
          ok: false,
          missing: false,
          error: new Error(
            `AI request timed out after ${Math.round(
              this.timeoutMs / 1000,
            )}s for model ${model}. ` +
              'Check your AI_API_KEY, AI_MODEL, and AI_API_BASE_URL settings.',
          ),
        };
      }

      const message = err instanceof Error ? err.message : String(err);
      logger.error(`AI request failed for model ${model}:`, message);
      return {
        ok: false,
        missing: false,
        error: err instanceof Error ? err : new Error(message),
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Split a long response into chunks that respect Discord's message limits.
   * Discord's limit is 2000 characters per message.
   */
  splitForDiscord(text: string, maxLength: number = 1900): string[] {
    if (text.length <= maxLength) return [text];

    const chunks: string[] = [];
    let remaining = text;

    while (remaining.length > 0) {
      if (remaining.length <= maxLength) {
        chunks.push(remaining);
        break;
      }

      // Try to split at a newline or space near the limit
      const splitIndex = remaining.lastIndexOf('\n', maxLength);
      if (splitIndex > 0 && splitIndex > maxLength / 2) {
        chunks.push(remaining.slice(0, splitIndex));
        remaining = remaining.slice(splitIndex + 1);
      } else {
        const spaceIndex = remaining.lastIndexOf(' ', maxLength);
        if (spaceIndex > 0 && spaceIndex > maxLength / 2) {
          chunks.push(remaining.slice(0, spaceIndex));
          remaining = remaining.slice(spaceIndex + 1);
        } else {
          chunks.push(remaining.slice(0, maxLength));
          remaining = remaining.slice(maxLength);
        }
      }
    }

    return chunks;
  }

  /**
   * Get all available models (active + configured + auto-discovered).
   */
  getAvailableModels(): string[] {
    const configured = this.isAutoModel ? [] : [this.model];
    return [
      ...new Set(
        [
          this.activeModel,
          ...configured,
          ...this.fallbackModels,
          ...this.availableModels,
        ].filter((m): m is string => Boolean(m)),
      ),
    ];
  }

  /**
   * Clear conversation memory for a user.
   */
  clearMemory(userId: string): void {
    CONVERSATION_MEMORY.delete(userId);
  }
}

export const aiClient = new AIClient();
