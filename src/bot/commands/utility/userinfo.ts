import { ChatInputCommandInteraction, SlashCommandBuilder, User, EmbedBuilder } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';

const builder = new SlashCommandBuilder()
  .setName('userinfo')
  .setDescription('Get information about a user')
  .addUserOption((option) =>
    option
      .setName('user')
      .setDescription('The user to get info about (defaults to you)'),
  );

export const command: BotCommand = {
  data: builder as unknown as SlashCommandBuilder,
  category: 'utility',
  help: 'View information about yourself or another user.',
  cooldownSeconds: 3,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const target = interaction.options.getUser('user') ?? interaction.user;
    const embed = createUserInfoEmbed(target);
    await interaction.reply({ embeds: [embed] });
  },
};

function createUserInfoEmbed(user: User): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(0x8b5cf6)
    .setTitle(`👤 ${user.username}`)
    .setThumbnail(user.displayAvatarURL())
    .addFields(
      { name: 'ID', value: user.id, inline: true },
      { name: 'Bot', value: user.bot ? 'Yes' : 'No', inline: true },
      { name: 'Created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
    )
    .setTimestamp();
  return embed;
}
