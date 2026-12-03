import { ChatInputCommandInteraction, SlashCommandBuilder, TextChannel } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';

const builder = new SlashCommandBuilder()
  .setName('purge')
  .setDescription('Delete multiple messages')
  .addIntegerOption((option) =>
    option
      .setName('amount')
      .setDescription('Number of messages to delete (1-100)')
      .setMinValue(1)
      .setMaxValue(100)
      .setRequired(true),
  );

export const command: BotCommand = {
  data: builder as unknown as SlashCommandBuilder,
  category: 'moderation',
  help: 'Delete a number of recent messages in the channel.',
  cooldownSeconds: 5,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({ content: '❌ This command can only be used in a server.', ephemeral: true });
      return;
    }

    const amount = interaction.options.getInteger('amount', true);
    const channel = interaction.channel as TextChannel;

    // Check moderation permission
    if (!interaction.memberPermissions?.has('ManageMessages')) {
      await interaction.reply({ content: '❌ You need the Manage Messages permission to purge messages.', ephemeral: true });
      return;
    }

    if (!channel || !channel.isTextBased()) {
      await interaction.reply({ content: '❌ This command can only be used in a text channel.', ephemeral: true });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      const deleted = await channel.bulkDelete(amount);
      await interaction.editReply(`🗑️ Deleted ${deleted.size} message(s).`);
    } catch (err) {
      await interaction.editReply(`❌ Failed to delete messages: ${err instanceof Error ? err.message : String(err)}`);
    }
  },
};
