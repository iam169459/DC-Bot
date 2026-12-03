import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { BotCommand } from './types';
import { NexusClient } from '../client';

export const command: BotCommand = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('List every NEXUS BOT command'),
  category: 'general',
  help: 'Shows all available commands grouped by category.',
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const byCategory = new Map<string, string[]>();
    for (const cmd of client.commands.values()) {
      const list = byCategory.get(cmd.category) ?? [];
      list.push(`\`/${cmd.data.name}\` — ${cmd.help}`);
      byCategory.set(cmd.category, list);
    }

    const embed = new EmbedBuilder()
      .setColor(0x8b5cf6)
      .setTitle('Aira — Command Help')
      .setDescription('Aira is your sweet and caring AI companion on Discord.');

    for (const [category, lines] of byCategory) {
      embed.addFields({ name: category.toUpperCase(), value: lines.join('\n') });
    }

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
