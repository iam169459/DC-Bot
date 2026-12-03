import { Client, GatewayIntentBits, Partials, Collection } from 'discord.js';
import { config } from '../config';
import { logger } from '../utils/logger';
import { BotCommand } from './commands/types';
import { Database } from '../database';

export class NexusClient extends Client {
  public readonly config = config;
  public readonly commands: Collection<string, BotCommand> = new Collection();
  public readonly logger = logger;
  public db?: Database;

  public constructor() {
    super({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.GuildVoiceStates,
      ],
      partials: [Partials.Channel, Partials.Message],
    });
  }

  public isOwner(userId: string): boolean {
    return config.ownerIds.includes(userId);
  }
}

export const client = new NexusClient();
