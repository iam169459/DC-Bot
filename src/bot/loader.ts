import fs from 'node:fs';
import path from 'node:path';
import { BotCommand } from './commands/types';
import { logger } from '../utils/logger';

/**
 * Recursively collects command files from a directory.
 */
function collectCommandFiles(dir: string, results: string[] = []): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectCommandFiles(fullPath, results);
    } else if (entry.isFile() && (fullPath.endsWith('.js') || fullPath.endsWith('.ts'))) {
      if (!fullPath.endsWith('.d.ts') && !fullPath.endsWith('types.ts')) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

/**
 * Loads command modules from src/bot/commands/ recursively.
 * Each command file sets its own category.
 */
export async function loadCommands(): Promise<BotCommand[]> {
  const commands: BotCommand[] = [];
  const commandsDir = path.join(__dirname, 'commands');
  if (!fs.existsSync(commandsDir)) return commands;

  const files = collectCommandFiles(commandsDir);

  for (const filePath of files) {
    try {
      const mod = (await import(filePath)).default ?? (await import(filePath));
      const command: BotCommand | undefined = mod.command ?? mod.default;
      if (!command?.data || typeof command.execute !== 'function') {
        logger.warn(`Skipping invalid command file: ${filePath}`);
        continue;
      }
      commands.push(command);
    } catch (err) {
      logger.error(`Failed to load command file ${filePath}:`, err);
    }
  }
  return commands;
}
