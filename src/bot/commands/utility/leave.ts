import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';
import { logger } from '../../../utils/logger';
import { musicPlayer } from '../../music/player';

const builder = new SlashCommandBuilder()
  .setName('leave')
  .setDescription('Ask Aira to leave your voice channel');

export const command: BotCommand = {
  data: builder,
  category: 'voice',
  help: 'Ask Aira to leave your voice channel.',
  cooldownSeconds: 5,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const guild = interaction.guild;

    if (!guild) {
      await interaction.reply({ content: '❌ This command can only be used in a server.', ephemeral: true });
      return;
    }

    await interaction.deferReply();

    try {
      if (musicPlayer.isConnected(guild.id)) {
        musicPlayer.stop(guild.id);
        await interaction.editReply(`👋 Aira left the voice channel. Come back soon, sweetie!`);
      } else {
        await interaction.editReply(`❌ I’m not in a voice channel right now.`);
      }
    } catch (err) {
      logger.error('Leave command error:', err);
      await interaction.editReply(`❌ Couldn’t leave the voice channel: ${err instanceof Error ? err.message : String(err)}`);
    }
  },
};
