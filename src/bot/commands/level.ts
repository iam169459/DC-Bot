import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { BotCommand } from './types';
import { NexusClient } from '../client';
import { getUserLevel, getLeaderboard } from '../../database';

const builder = new SlashCommandBuilder()
  .setName('rank')
  .setDescription('Check your or another user\'s level and XP')
  .addUserOption((option) =>
    option
      .setName('user')
      .setDescription('The user to check (defaults to you)')
  ) as unknown as SlashCommandBuilder;

export const command: BotCommand = {
  data: builder,
  category: 'level',
  help: 'Check your current level, XP, and rank in the server.',
  cooldownSeconds: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const target = interaction.options.getUser('user') ?? interaction.user;
    const guildId = interaction.guild?.id;
    const db = client.db;

    if (!guildId) {
      await interaction.reply({ content: '❌ This command can only be used in a server.', ephemeral: true });
      return;
    }

    if (!db) {
      await interaction.reply({ content: '❌ Database not available.', ephemeral: true });
      return;
    }

    const userLevel = getUserLevel(db, guildId, target.id);
    const leaderboard = getLeaderboard(db, guildId, 50);

    const rank = leaderboard.findIndex((entry) => entry.userId === target.id) + 1;

    const embed = new EmbedBuilder()
      .setColor(target.accentColor ?? 0x8b5cf6)
      .setAuthor({ name: target.username, iconURL: target.displayAvatarURL() })
      .setTitle('📊 Server Rank')
      .addFields(
        { name: 'Level', value: String(userLevel?.level ?? 1), inline: true },
        { name: 'XP', value: String(userLevel?.xp ?? 0), inline: true },
        { name: 'Rank', value: String(rank > 0 ? rank : 'Unranked'), inline: true },
      )
      .setTimestamp();

    if (userLevel) {
      const nextLevelXP = Math.floor(500 * userLevel.level * (userLevel.level + 1) / 2);
      const xpForNext = Math.max(0, nextLevelXP - userLevel.xp);
      embed.addFields({ name: 'XP to Next Level', value: String(xpForNext), inline: true });
    }

    await interaction.reply({ embeds: [embed] });
  },
};
