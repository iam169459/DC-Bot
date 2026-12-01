import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';
import { musicPlayer } from '../../music/player';

const builder = new SlashCommandBuilder()
  .setName('resume')
  .setDescription('Resume the paused song');

export const command: BotCommand = {
  data: builder as unknown as SlashCommandBuilder,
  category: 'music',
  help: 'Resume the paused song.',
  cooldownSeconds: 3,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({ content: '❌ This command can only be used in a server.', ephemeral: true });
      return;
    }

    if (!musicPlayer.isConnected(guild.id)) {
      await interaction.reply({ content: '❌ Not connected to a voice channel.', ephemeral: true });
      return;
    }

    await musicPlayer.resume(guild.id);
    await interaction.reply('▶️ Resumed playback.');
  },
};
