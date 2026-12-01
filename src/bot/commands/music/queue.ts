import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';
import { musicPlayer } from '../../music/player';

const builder = new SlashCommandBuilder()
  .setName('queue')
  .setDescription('Show the current music queue');

export const command: BotCommand = {
  data: builder as unknown as SlashCommandBuilder,
  category: 'music',
  help: 'Show the current music queue.',
  cooldownSeconds: 3,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({ content: '❌ This command can only be used in a server.', ephemeral: true });
      return;
    }

    const { current, queue } = musicPlayer.getQueue(guild.id);

    const embed = new EmbedBuilder()
      .setColor(0x8b5cf6)
      .setTitle('🎵 Music Queue')
      .setTimestamp();

    if (current) {
      const durationStr = current.duration ? ` (${current.duration})` : '';
      embed.addFields({
        name: 'Now Playing',
        value: `**${current.title}${durationStr}**\nRequested by: <@${current.requestedBy}>`,
      });
    } else {
      embed.addFields({ name: 'Now Playing', value: 'Nothing playing.' });
    }

    if (queue.length > 0) {
      const queueList = queue
        .slice(0, 10)
        .map((song, i) => {
          const dur = song.duration ? ` (${song.duration})` : '';
          return `**${i + 1}.** ${song.title}${dur}\n   Requested by: <@${song.requestedBy}>`;
        })
        .join('\n');
      embed.addFields({
        name: `Up Next (${queue.length})`,
        value: queueList,
      });
    } else {
      embed.addFields({ name: 'Up Next', value: 'Queue is empty.' });
    }

    await interaction.reply({ embeds: [embed] });
  },
};
