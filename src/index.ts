import { config } from './config';
import { Database, addAuditLog, addXP } from './database';
import { logger } from './utils/logger';
import { client } from './bot/client';
import { loadCommands } from './bot/loader';
import { startDashboard } from './dashboard/server';
import { aiClient } from './ai/client';
import { AISettings, getAISettings } from './settings';
import type { Message } from 'discord.js';

const AI_REQUEST_LIMITS = new Map<string, { count: number; resetAt: number }>();
const AI_REQUEST_WINDOW_MS = 60_000;
const AI_MAX_REQUESTS_PER_WINDOW = 20;

const lastUserMessageTime = new Map<
  string,
  { lastMessage: number; lastProactive: number }
>();

let aiResponsesEnabled = true;
let proactiveEnabled = config.aiProactiveEnabled;
let proactiveIntervalMs = config.aiProactiveIntervalMs;
let proactiveTimer: NodeJS.Timeout | null = null;

function checkAIRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = AI_REQUEST_LIMITS.get(userId);
  if (!entry || now > entry.resetAt) {
    AI_REQUEST_LIMITS.set(userId, { count: 1, resetAt: now + AI_REQUEST_WINDOW_MS });
    return true;
  }
  if (entry.count >= AI_MAX_REQUESTS_PER_WINDOW) {
    return false;
  }
  entry.count += 1;
  return true;
}

/**
 * Apply effective settings to the AI client and runtime flags.
 */
function applyAISettings(settings: AISettings): void {
  aiClient.configure({
    model: settings.model,
    baseUrl: settings.apiBaseUrl,
    apiKey: settings.apiKey,
    fallbackModels: settings.fallbackModels,
    autoRoute: settings.autoRoute,
    autoScanModels: settings.autoScanModels,
    temperature: settings.temperature,
    maxTokens: settings.maxTokens,
    timeoutMs: settings.timeoutMs,
  });

  aiResponsesEnabled = settings.enabled;
  proactiveEnabled = settings.proactiveEnabled;
  proactiveIntervalMs = settings.proactiveIntervalMs;
}

async function handleAIMessage(message: Message): Promise<void> {
  if (!aiResponsesEnabled) return;

  const userId = message.author.id;

  if (!checkAIRateLimit(userId)) {
    await message.reply('⏳ You are sending messages too quickly. Please wait before trying again.');
    return;
  }

  // Remove the bot mention and the word "aira" from the message content
  const content = message.content
    .replace(/<@!?\d+>/g, '')
    .replace(/\baira\b/gi, '')
    .trim();
  if (!content) {
    await message.reply('Hi! I\'m NEXUS BOT. Just mention me or send me a message to chat.');
    return;
  }

  if (!message.channel.isTextBased() || message.channel.isDMBased()) return;

  await message.channel.sendTyping();

  const requestId = `${userId}:${Date.now()}:${Math.random().toString(36).slice(2)}`;

  try {
    const response = await aiClient.chatWithMemory(userId, content, requestId);
    const chunks = aiClient.splitForDiscord(response.content);

    for (let i = 0; i < chunks.length; i++) {
      if (i === 0) {
        await message.reply(chunks[i]);
      } else {
        await message.channel.send(chunks[i]);
      }
    }
  } catch (err) {
    logger.error('AI message error:', err instanceof Error ? err.message : String(err));
    await message.reply("i'm busy rn");
  }
}

/**
 * Start (or restart) the proactive AGI loop using current runtime settings.
 */
function startProactiveLoop(): void {
  if (proactiveTimer) {
    clearInterval(proactiveTimer);
    proactiveTimer = null;
  }

  if (!proactiveEnabled) {
    logger.info('Proactive AGI disabled');
    return;
  }

  const interval = proactiveIntervalMs;
  proactiveTimer = setInterval(async () => {
    if (!aiResponsesEnabled) return;

    const now = Date.now();
    for (const [guildId, entry] of lastUserMessageTime.entries()) {
      const timeSinceLastMessage = now - entry.lastMessage;
      const timeSinceLastProactive = now - entry.lastProactive;

      // Only send proactive message if:
      // - There's been user activity in the last interval window
      // - It's been at least the interval since the last proactive message
      // - Not too soon after the last user message (give them space)
      if (
        timeSinceLastMessage < interval * 2 &&
        timeSinceLastProactive >= interval &&
        timeSinceLastMessage > 60_000 // at least 1 minute since last user message
      ) {
        const guild = client.guilds.cache.get(guildId);
        if (!guild) continue;

        // Pick a text channel where the bot can send messages
        const channel = guild.channels.cache.find(
          (c) => c.isTextBased() && c.permissionsFor(guild.members.me?.id ?? '')?.has('SendMessages'),
        );
        if (!channel || !channel.isTextBased()) continue;

        try {
          channel.sendTyping();

          const requestId = `proactive:${guildId}:${Date.now()}`;
          const response = await aiClient.chatWithMemory(
            `proactive-${guildId}`,
            'You are in a Discord server with friends. Start a casual conversation, ask a friendly question, or share something interesting. Keep it short, warm, and a little flirtatious/romantic. Do not mention you are an AI.',
            requestId,
          );

          const chunks = aiClient.splitForDiscord(response.content);
          for (const chunk of chunks) {
            await channel.send(chunk);
          }

          entry.lastProactive = now;
          lastUserMessageTime.set(guildId, entry);
        } catch (err) {
          logger.error(`Proactive AGI error for guild ${guildId}:`, err);
        }
      }
    }
  }, interval);

  logger.info(`Proactive AGI enabled (interval: ${interval}ms)`);
}

async function main(): Promise<void> {
  logger.info('Starting NEXUS BOT…');

  const db = new Database(config.databasePath);
  client.db = db;

  // Apply settings saved from the dashboard, then discover a working model.
  applyAISettings(getAISettings(db));
  try {
    await aiClient.initialize();
  } catch (err) {
    logger.warn(
      'AI auto-route initialization failed:',
      err instanceof Error ? err.message : String(err),
    );
  }

  addAuditLog(db, 'info', 'Bot starting up');

  // Register commands on the client
  for (const cmd of await loadCommands()) {
    client.commands.set(cmd.data.name, cmd);
  }
  logger.info(`Loaded ${client.commands.size} commands`);

  // XP tracking + AI chat on messages
  client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    if (!message.guild) return;

    // XP tracking (level up system)
    try {
      const result = addXP(db, message.guild.id, message.author.id);
      if (result?.leveledUp) {
        await message.channel.send(
          `🎉 Congratulations <@${message.author.id}>! You reached **level ${result.newLevel}**!`,
        );
      }
    } catch (err) {
      logger.error('XP tracking error:', err);
    }

    // AI chat: respond when the bot is mentioned, @aira ai, or the word "aira" is said
    const isMentioned = message.mentions.users.has(client.user?.id ?? '');
    const isAiraMentioned = /<@!?\d+>/g.test(message.content) &&
      /aira\s*ai/i.test(message.content.replace(/<@!?\d+>/g, ''));
    const saysAira = /\baira\b/i.test(message.content);

    if (isMentioned || isAiraMentioned || saysAira) {
      try {
        await handleAIMessage(message);
      } catch (err) {
        logger.error('AI message handler error:', err);
      }
    }

    // Track last user message time for proactive AGI
    const guildId = message.guild?.id;
    if (guildId) {
      const now = Date.now();
      const entry = lastUserMessageTime.get(guildId) ?? { lastMessage: 0, lastProactive: 0 };
      entry.lastMessage = now;
      lastUserMessageTime.set(guildId, entry);
    }
  });

  startProactiveLoop();

  // Register interaction handler
  client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) {
      await interaction.reply({ content: 'Unknown command.', ephemeral: true });
      return;
    }

    try {
      await command.execute(interaction, client);
    } catch (err) {
      client.logger.error(`Command /${interaction.commandName} failed:`, err);
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply('❌ Something went wrong while running that command.');
      } else {
        await interaction.reply({ content: '❌ Something went wrong while running that command.', ephemeral: true });
      }
    }
  });

  const destroy = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down…`);
    if (proactiveTimer) clearInterval(proactiveTimer);
    addAuditLog(db, 'info', `Bot shutting down (${signal})`);
    await client.destroy();
    db.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void destroy('SIGINT'));
  process.on('SIGTERM', () => void destroy('SIGTERM'));
  process.on('unhandledRejection', (reason: unknown) => {
    logger.error('Unhandled rejection:', reason);
    addAuditLog(db, 'error', `Unhandled rejection: ${reason instanceof Error ? reason.message : String(reason)}`);
  });

  await client.login(config.discordToken);
  addAuditLog(db, 'info', `Bot logged in as ${client.user?.username ?? 'unknown'}`);

  if (config.dashboardEnabled) {
    await startDashboard(client, db, (settings) => {
      applyAISettings(settings);
      startProactiveLoop();
      void aiClient.initialize().catch((err: unknown) => {
        logger.warn(
          'AI auto-route re-initialization failed:',
          err instanceof Error ? err.message : String(err),
        );
      });
    });
  }
}

main().catch((err) => {
  logger.error('Fatal startup error:', err);
  process.exit(1);
});
