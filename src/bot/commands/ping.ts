import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { BotCommand } from './types';
import { NexusClient } from '../client';
import { aiClient } from '../../ai/client';

export const command: BotCommand = {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Check the bot latency and status'),
  category: 'general',
  help: 'Shows bot latency, WebSocket heartbeat, AI connection, and system status.',
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const sent = await interaction.reply({ content: 'Pinging…', fetchReply: true });
    const roundtrip = sent.createdTimestamp - interaction.createdTimestamp;

    // Measure AI API ping
    let aiPing = '—';
    let aiStatus = '❌';
    try {
      const aiStart = Date.now();
      await aiClient.chat(
        [{ role: 'user', content: 'ping' }],
        `ping-test-${Date.now()}`,
      );
      aiPing = `${Date.now() - aiStart}ms`;
      aiStatus = '✅';
    } catch {
      aiPing = 'Failed';
      aiStatus = '❌';
    }

    const embed = new EmbedBuilder()
      .setColor(0x8b5cf6)
      .setTitle('🏓 NEXUS BOT Status')
      .addFields(
        { name: 'Round-trip', value: `**${roundtrip}ms**`, inline: true },
        { name: 'WebSocket', value: `**${Math.round(client.ws.ping)}ms**`, inline: true },
        { name: 'AI Ping', value: `**${aiPing}**`, inline: true },
        { name: 'AI Status', value: aiStatus, inline: true },
        { name: 'Guilds', value: `${client.guilds.cache.size}`, inline: true },
        { name: 'Commands', value: `${client.commands.size}`, inline: true },
        { name: 'Uptime', value: `${Math.floor((client.uptime ?? 0) / 1000)}s`, inline: true },
      )
      .setTimestamp()
      .setFooter({ text: 'NEXUS BOT • Powered by NVIDIA NIM' });

    await interaction.editReply({ content: '', embeds: [embed] });
  },
};
