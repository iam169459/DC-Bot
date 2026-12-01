import { REST, Routes } from 'discord.js';
import { config } from '../config';
import { loadCommands } from './loader';
import { logger } from '../utils/logger';

/**
 * Registers all slash commands with Discord.
 *
 * When DISCORD_GUILD_ID is set, commands are registered guild-specific
 * (instant propagation). Otherwise they are registered globally
 * (can take up to 1 hour to appear).
 *
 * Run with: npm run deploy
 */
export async function main(): Promise<void> {
  const commands = (await loadCommands()).map((c: { data: { toJSON: () => unknown } }) => c.data.toJSON());
  if (commands.length === 0) {
    throw new Error('No commands found to register. Check src/bot/commands.');
  }

  // Validate required configuration before contacting Discord.
  if (!config.discordToken || config.discordToken.startsWith('your-')) {
    throw new Error(
      'Missing or invalid DISCORD_TOKEN. Copy .env.example to .env and fill in real values.',
    );
  }
  if (!config.discordClientId || config.discordClientId.startsWith('your-')) {
    throw new Error(
      'Missing or invalid DISCORD_CLIENT_ID. Copy .env.example to .env and fill in real values.',
    );
  }

  const rest = new REST({ version: '10' }).setToken(config.discordToken);

  let target: string;
  if (config.discordGuildId) {
    target = Routes.applicationGuildCommands(config.discordClientId, config.discordGuildId);
    logger.info(
      `Registering ${commands.length} slash commands to guild ${config.discordGuildId} (instant propagation)…`,
    );
  } else {
    target = Routes.applicationCommands(config.discordClientId);
    logger.info(
      `Registering ${commands.length} slash commands globally (may take up to 1 hour to appear)…`,
    );
  }

  try {
    const body = await rest.put(target as `/${string}`, { body: commands });
    logger.info(
      `Registered ${(body as unknown[]).length} slash commands successfully.`,
    );
  } catch (err) {
    const status = (err as { status?: number; httpStatus?: number })?.status ??
      (err as { status?: number; httpStatus?: number })?.httpStatus;
    const message = err instanceof Error ? err.message : String(err);
    logger.error(
      `Failed to register slash commands${status ? ` (HTTP ${status})` : ''}: ${message}`,
    );
    process.exitCode = 1;
    return;
  }
}

main().catch((err) => {
  logger.error('Failed to register slash commands:', err);
  process.exitCode = 1;
});
