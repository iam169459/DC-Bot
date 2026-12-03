import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';

const builder = new SlashCommandBuilder()
  .setName('warn')
  .setDescription('Warn a user')
  .addUserOption((option) =>
    option
      .setName('user')
      .setDescription('The user to warn')
      .setRequired(true),
  )
  .addStringOption((option) =>
    option
      .setName('reason')
      .setDescription('The reason for the warning'),
  );

export const command: BotCommand = {
  data: builder as unknown as SlashCommandBuilder,
  category: 'moderation',
  help: 'Warn a user for breaking server rules.',
  cooldownSeconds: 5,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({ content: '❌ This command can only be used in a server.', ephemeral: true });
      return;
    }

    const target = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') ?? 'No reason provided';

    // Check moderation permission
    if (!interaction.memberPermissions?.has('ModerateMembers')) {
      await interaction.reply({ content: '❌ You need the Moderate Members permission to warn users.', ephemeral: true });
      return;
    }

    if (!target) {
      await interaction.reply({ content: '❌ User not found.', ephemeral: true });
      return;
    }

    const member = guild.members.cache.get(target.id);
    if (!member) {
      await interaction.reply({ content: '❌ User is not in this server.', ephemeral: true });
      return;
    }

    if (member.id === interaction.user.id) {
      await interaction.reply({ content: '❌ You cannot warn yourself.', ephemeral: true });
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(0xff9900)
      .setTitle('⚠️ User Warned')
      .addFields(
        { name: 'User', value: `<@${target.id}>`, inline: true },
        { name: 'Moderator', value: `<@${interaction.user.id}>`, inline: true },
        { name: 'Reason', value: reason, inline: false },
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
