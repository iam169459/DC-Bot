import { ChatInputCommandInteraction, SlashCommandBuilder, VoiceChannel, TextChannel, GuildMember } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';
import { logger } from '../../../utils/logger';
import { musicPlayer } from '../../music/player';
import ytdl from 'ytdl-core';

const builder = new SlashCommandBuilder()
  .setName('play')
  .setDescription('Play a song from YouTube')
  .addStringOption((option) =>
    option
      .setName('song')
      .setDescription('YouTube URL or search query')
      .setRequired(true),
  );

export const command: BotCommand = {
  data: builder as unknown as SlashCommandBuilder,
  category: 'music',
  help: 'Play a song from YouTube in your voice channel.',
  cooldownSeconds: 5,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const songQuery = interaction.options.getString('song', true);
    const member = interaction.member;
    const guild = interaction.guild;

    if (!guild || !member) {
      await interaction.reply({ content: '❌ This command can only be used in a server.', ephemeral: true });
      return;
    }

    const voiceChannel = member instanceof GuildMember ? member.voice.channel : null;
    if (!voiceChannel || !(voiceChannel instanceof VoiceChannel)) {
      await interaction.reply({ content: '❌ You need to be in a voice channel first.', ephemeral: true });
      return;
    }

    const textChannel = interaction.channel as TextChannel;

    await interaction.deferReply();

    try {
      if (!musicPlayer.isConnected(guild.id)) {
        await musicPlayer.join(guild, voiceChannel, textChannel);
      }

      let videoUrl: string;
      let videoTitle: string;
      let videoDuration: string | undefined;

      if (ytdl.validateURL(songQuery)) {
        const info = await ytdl.getInfo(songQuery);
        videoUrl = info.videoDetails.video_url;
        videoTitle = info.videoDetails.title;
        const lengthSecs = info.videoDetails.lengthSeconds ? Number(info.videoDetails.lengthSeconds) : 0;
        videoDuration = lengthSecs > 0 ? `${Math.floor(lengthSecs / 60)}:${(lengthSecs % 60).toString().padStart(2, '0')}` : undefined;
      } else {
        const searchUrl = `ytsearch:${songQuery}`;
        const info = await ytdl.getInfo(searchUrl);
        if (!info.videoDetails || !info.videoDetails.video_url) {
          await interaction.editReply('❌ No results found for your search.');
          return;
        }
        videoUrl = info.videoDetails.video_url;
        videoTitle = info.videoDetails.title;
        const lengthSecs = info.videoDetails.lengthSeconds ? Number(info.videoDetails.lengthSeconds) : 0;
        videoDuration = lengthSecs > 0 ? `${Math.floor(lengthSecs / 60)}:${(lengthSecs % 60).toString().padStart(2, '0')}` : undefined;
      }

      const song = {
        title: videoTitle,
        url: videoUrl,
        requestedBy: interaction.user.id,
        duration: videoDuration,
      };

      await musicPlayer.addSong(guild.id, song);

      const durStr = videoDuration ? ` (${videoDuration})` : '';
      await interaction.editReply(`🎵 Added to queue: **${videoTitle}${durStr}**`);
    } catch (err) {
      logger.error('Play command error:', err);
      await interaction.editReply(`❌ Error playing song: ${err instanceof Error ? err.message : String(err)}`);
    }
  },
};
