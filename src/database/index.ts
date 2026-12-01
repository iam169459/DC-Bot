import BetterSqlite3 from 'better-sqlite3';
import { logger } from '../utils/logger';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS bot_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_levels (
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  last_xp_gain INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (guild_id, user_id)
);
`;

export class Database {
  public readonly sqlite: BetterSqlite3.Database;

  public constructor(filePath: string) {
    this.sqlite = new BetterSqlite3(filePath);
    this.sqlite.pragma('journal_mode = WAL');
    this.sqlite.pragma('foreign_keys = ON');
    this.migrate();
    logger.info(`Database ready at ${filePath}`);
  }

  private migrate(): void {
    this.sqlite.exec(SCHEMA);
  }

  public prepare(sql: string): BetterSqlite3.Statement {
    return this.sqlite.prepare(sql);
  }

  public exec(sql: string): void {
    this.sqlite.exec(sql);
  }

  public transaction<T>(fn: () => T): T {
    return this.sqlite.transaction(fn)();
  }

  public close(): void {
    this.sqlite.close();
  }
}

let singleton: Database | null = null;

export function getDatabase(filePath: string): Database {
  if (!singleton) singleton = new Database(filePath);
  return singleton;
}

export interface SettingRow {
  key: string;
  value: string;
}

export function getSetting(db: Database, key: string): string | null {
  const row = db.prepare('SELECT value FROM bot_settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row ? row.value : null;
}

export function setSetting(db: Database, key: string, value: string): void {
  db.prepare(
    `INSERT INTO bot_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  ).run(key, value, Date.now());
}

export function addAuditLog(db: Database, level: string, message: string): void {
  try {
    db.prepare('INSERT INTO audit_log (level, message, created_at) VALUES (?, ?, ?)').run(level, message, Date.now());
  } catch {
    // Best-effort logging; never crash the app over audit log failures
  }
}

export function getRecentAuditLogs(db: Database, limit: number = 50): Array<{ level: string; message: string; created_at: number }> {
  return db.prepare(
    `SELECT level, message, created_at FROM audit_log ORDER BY created_at DESC LIMIT ?`,
  ).all(limit) as Array<{ level: string; message: string; created_at: number }>;
}

/* ============ Level / XP system ============ */

export interface UserLevel {
  guildId: string;
  userId: string;
  xp: number;
  level: number;
  lastXpGain: number;
}

const XP_COOLDOWN_MS = 60_000; // 1 minute between XP gains
const XP_PER_MESSAGE = 15;
const XP_BONUS_RANGE = 10; // random 0-10 bonus XP

function xpForLevel(level: number): number {
  // XP needed to reach the given level: 500 * level * (level + 1) / 2
  // Level 1 -> 0, Level 2 -> 500, Level 3 -> 1500, Level 4 -> 3000, etc.
  return Math.floor(500 * level * (level - 1) / 2);
}

export function getUserLevel(db: Database, guildId: string, userId: string): UserLevel | null {
  const row = db.prepare(
    `SELECT guild_id, user_id, xp, level, last_xp_gain FROM user_levels WHERE guild_id = ? AND user_id = ?`,
  ).get(guildId, userId) as { guild_id: string; user_id: string; xp: number; level: number; last_xp_gain: number } | undefined;
  if (!row) return null;
  return {
    guildId: row.guild_id,
    userId: row.user_id,
    xp: row.xp,
    level: row.level,
    lastXpGain: row.last_xp_gain,
  };
}

export function addXP(db: Database, guildId: string, userId: string): { leveledUp: boolean; newLevel: number; xp: number } | null {
  const now = Date.now();
  const existing = getUserLevel(db, guildId, userId);

  if (existing && now - existing.lastXpGain < XP_COOLDOWN_MS) {
    return null; // cooldown active
  }

  const gain = XP_PER_MESSAGE + Math.floor(Math.random() * (XP_BONUS_RANGE + 1));
  const currentXP = existing ? existing.xp : 0;
  const currentLevel = existing ? existing.level : 1;
  const newXP = currentXP + gain;

  let newLevel = currentLevel;
  let leveledUp = false;
  while (xpForLevel(newLevel + 1) <= newXP) {
    newLevel += 1;
    leveledUp = true;
  }

  db.prepare(
    `INSERT INTO user_levels (guild_id, user_id, xp, level, last_xp_gain) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(guild_id, user_id) DO UPDATE SET
       xp = excluded.xp,
       level = excluded.level,
       last_xp_gain = excluded.last_xp_gain`,
  ).run(guildId, userId, newXP, newLevel, now);

  if (leveledUp) {
    addAuditLog(db, 'info', `User ${userId} leveled up to level ${newLevel} in guild ${guildId}`);
  }

  return { leveledUp, newLevel, xp: newXP };
}

export function getLeaderboard(db: Database, guildId: string, limit: number = 10): Array<UserLevel> {
  const rows = db.prepare(
    `SELECT guild_id, user_id, xp, level, last_xp_gain FROM user_levels WHERE guild_id = ? ORDER BY xp DESC LIMIT ?`,
  ).all(guildId, limit) as Array<{ guild_id: string; user_id: string; xp: number; level: number; last_xp_gain: number }>;
  return rows.map((row) => ({
    guildId: row.guild_id,
    userId: row.user_id,
    xp: row.xp,
    level: row.level,
    lastXpGain: row.last_xp_gain,
  }));
}
