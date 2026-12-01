import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { NexusClient } from '../client';

export interface BotCommand {
  data: SlashCommandBuilder;
  category: string;
  help: string;
  cooldownSeconds?: number;
  execute(interaction: ChatInputCommandInteraction, client: NexusClient): Promise<void>;
}
