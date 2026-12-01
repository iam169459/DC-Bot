import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';

const builder = new SlashCommandBuilder()
  .setName('dice')
  .setDescription('Roll a dice')
  .addIntegerOption((option) =>
    option
      .setName('sides')
      .setDescription('Number of sides on the dice (default: 6)')
      .setMinValue(2)
      .setMaxValue(100),
  );

export const command: BotCommand = {
  data: builder as unknown as SlashCommandBuilder,
  category: 'fun',
  help: 'Roll a dice with a customizable number of sides.',
  cooldownSeconds: 3,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const sides = interaction.options.getInteger('sides') ?? 6;
    const result = Math.floor(Math.random() * sides) + 1;
    await interaction.reply(`🎲 You rolled a **${result}** (1-${sides})!`);
  },
};
