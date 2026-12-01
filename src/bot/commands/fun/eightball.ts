import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { BotCommand } from '../types';
import { NexusClient } from '../../client';

const RESPONSES = [
  'It is certain. 🔮',
  'It is decidedly so. 🔮',
  'Without a doubt. 🔮',
  'Yes definitely. 🔮',
  'You may rely on it. 🔮',
  'As I see it, yes. 🔮',
  'Most likely. 🔮',
  'Outlook good. 🔮',
  'Yes. 🔮',
  'Signs point to yes. 🔮',
  'Reply hazy, try again. 🔮',
  'Ask again later. 🔮',
  'Better not tell you now. 🔮',
  'Cannot predict now. 🔮',
  'Concentrate and ask again. 🔮',
  'Don\'t count on it. 🔮',
  'My reply is no. 🔮',
  'My sources say no. 🔮',
  'Outlook not so good. 🔮',
  'Very doubtful. 🔮',
];

const builder = new SlashCommandBuilder()
  .setName('8ball')
  .setDescription('Ask the magic 8 ball a question')
  .addStringOption((option) =>
    option
      .setName('question')
      .setDescription('Your question for the 8 ball')
      .setRequired(true),
  );

export const command: BotCommand = {
  data: builder as unknown as SlashCommandBuilder,
  category: 'fun',
  help: 'Ask the magic 8 ball a yes/no question.',
  cooldownSeconds: 3,
  async execute(interaction: ChatInputCommandInteraction, _client: NexusClient) {
    const question = interaction.options.getString('question', true);
    const response = RESPONSES[Math.floor(Math.random() * RESPONSES.length)];
    await interaction.reply(`🎱 **Question:** ${question}\n**Answer:** ${response}`);
  },
};
