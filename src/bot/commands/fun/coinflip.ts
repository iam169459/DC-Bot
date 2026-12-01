import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';

const builder = new SlashCommandBuilder()
  .setName('coinflip')
  .setDescription('Flip a coin');

export const command: BotCommand = {
  data: builder as unknown as SlashCommandBuilder,
  category: 'fun',
  help: 'Flip a coin and see if you get heads or tails.',
  cooldownSeconds: 3,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const result = Math.random() < 0.5 ? 'Heads' : 'Tails';
    const emoji = result === 'Heads' ? '🪙' : '🪙';
    await interaction.reply(`${emoji} **${result}!**`);
  },
};
