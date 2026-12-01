import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';
import { aiClient } from '../../../ai/client';

const builder = new SlashCommandBuilder()
  .setName('models')
  .setDescription('List available AI models')
  .addBooleanOption((option) =>
    option
      .setName('refresh')
      .setDescription('Re-scan for available models from the API'),
  );

export const command: BotCommand = {
  data: builder as unknown as SlashCommandBuilder,
  category: 'fun',
  help: 'List available AI models from the AI provider.',
  cooldownSeconds: 5,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const refresh = interaction.options.getBoolean('refresh') ?? false;

    await interaction.deferReply();

    try {
      if (refresh) {
        await aiClient.scanAvailableModels();
      }

      const models = aiClient.getAvailableModels();

      if (models.length === 0) {
        await interaction.editReply('❌ No AI models available.');
        return;
      }

      const embed = new EmbedBuilder()
        .setColor(0x8b5cf6)
        .setTitle('🤖 Available AI Models')
        .setDescription(
          models
            .map((m: string, i: number) => `${i + 1}. ${m}${i === 0 ? ' (primary)' : ''}`)
            .join('\n'),
        )
        .addFields(
          { name: 'Total', value: models.length.toString(), inline: true },
          { name: 'Auto-scan', value: 'Enabled', inline: true },
        )
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply(
        `❌ Failed to load AI models: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  },
};
