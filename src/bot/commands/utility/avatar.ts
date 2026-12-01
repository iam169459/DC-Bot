import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';

const builder = new SlashCommandBuilder()
  .setName('avatar')
  .setDescription('Get a user\'s avatar')
  .addUserOption((option) =>
    option
      .setName('user')
      .setDescription('The user whose avatar to view (defaults to you)'),
  );

export const command: BotCommand = {
  data: builder as unknown as SlashCommandBuilder,
  category: 'utility',
  help: 'View a user\'s avatar in full size.',
  cooldownSeconds: 3,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const target = interaction.options.getUser('user') ?? interaction.user;
    const embed = new EmbedBuilder()
      .setColor(0x8b5cf6)
      .setTitle(`${target.username}'s Avatar`)
      .setImage(target.displayAvatarURL({ size: 4096 }))
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};
