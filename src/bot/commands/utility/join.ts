import { ChatInputCommandInteraction, SlashCommandBuilder, VoiceChannel, TextChannel, GuildMember } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';
import { logger } from '../../../utils/logger';
import { musicPlayer } from '../../music/player';

const builder = new SlashCommandBuilder()
  .setName('join')
  .setDescription('Let Aira join your voice channel');

export const command: BotCommand = {
  data: builder,
  category: 'voice',
  help: 'Invite Aira to join your voice channel so she can talk with you.',
  cooldownSeconds: 5,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const member = interaction.member;
    const guild = interaction.guild;

    if (!guild || !member) {
      await interaction.reply({ content: '❌ This command can only be used in a server.', ephemeral: true });
      return;
    }

    const voiceChannel = member instanceof GuildMember ? member.voice.channel : null;
    if (!voiceChannel || !(voiceChannel instanceof VoiceChannel)) {
      await interaction.reply({ content: '❌ You need to be in a voice channel first, sweetie.', ephemeral: true });
      return;
    }

    const textChannel = interaction.channel as TextChannel;

    await interaction.deferReply();

    try {
      if (!musicPlayer.isConnected(guild.id)) {
        await musicPlayer.join(guild, voiceChannel, textChannel);
      }

      await interaction.editReply(`💖 Aira has joined **${voiceChannel.name}**! I’ll be right here with you.`);
    } catch (err) {
      logger.error('Join command error:', err);
      await interaction.editReply(`❌ Couldn’t join the voice channel: ${err instanceof Error ? err.message : String(err)}`);
    }
  },
};
