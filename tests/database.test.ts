import { describe, it, expect } from 'vitest';
import {
  Database,
  getSetting,
  setSetting,
  addAuditLog,
  getRecentAuditLogs,
  addXP,
  getUserLevel,
  getLeaderboard,
} from '../src/database';

describe('Database', () => {
  it('creates and reads settings', () => {
    const db = new Database(':memory:');

    // Initially no setting
    expect(getSetting(db, 'ai_model')).toBeNull();

    // Set and get
    setSetting(db, 'ai_model', 'gpt-4');
    expect(getSetting(db, 'ai_model')).toBe('gpt-4');

    // Update
    setSetting(db, 'ai_model', 'gpt-3.5-turbo');
    expect(getSetting(db, 'ai_model')).toBe('gpt-3.5-turbo');

    db.close();
  });

  it('audit log works', async () => {
    const db = new Database(':memory:');

    addAuditLog(db, 'info', 'Test log message');
    // Small delay to ensure different timestamps
    await new Promise((resolve) => setTimeout(resolve, 5));
    addAuditLog(db, 'error', 'Test error message');

    const logs = getRecentAuditLogs(db, 10);
    expect(logs.length).toBe(2);
    // Logs are ordered DESC by created_at, so most recent first
    expect(logs[0].level).toBe('error');
    expect(logs[0].message).toBe('Test error message');
    expect(logs[1].level).toBe('info');
    expect(logs[1].message).toBe('Test log message');

    db.close();
  });

  it('limits audit log results', () => {
    const db = new Database(':memory:');

    for (let i = 0; i < 15; i++) {
      addAuditLog(db, 'info', `Log message ${i}`);
    }

    const logs = getRecentAuditLogs(db, 5);
    expect(logs.length).toBe(5);

    db.close();
  });

  /* ============ Level / XP system tests ============ */

  it('addXP awards XP and tracks level', () => {
    const db = new Database(':memory:');

    const result = addXP(db, 'guild-1', 'user-1');
    expect(result).not.toBeNull();
    expect(result!.leveledUp).toBe(false);
    expect(result!.newLevel).toBe(1);
    expect(result!.xp).toBeGreaterThan(0);

    const level = getUserLevel(db, 'guild-1', 'user-1');
    expect(level).not.toBeNull();
    expect(level!.userId).toBe('user-1');
    expect(level!.guildId).toBe('guild-1');
    expect(level!.xp).toBe(result!.xp);
    expect(level!.level).toBe(1);

    db.close();
  });

  it('addXP enforces cooldown', () => {
    const db = new Database(':memory:');

    addXP(db, 'guild-1', 'user-1');
    const result = addXP(db, 'guild-1', 'user-1');
    expect(result).toBeNull(); // cooldown active

    db.close();
  });

  it('addXP levels up when enough XP is gained', () => {
    const db = new Database(':memory:');

    // Use the internal statement to bypass cooldown
    db.prepare(
      `INSERT INTO user_levels (guild_id, user_id, xp, level, last_xp_gain) VALUES (?, ?, ?, ?, ?)`,
    ).run('guild-1', 'user-1', 490, 1, 0);

    const result = addXP(db, 'guild-1', 'user-1');
    expect(result).not.toBeNull();
    expect(result!.leveledUp).toBe(true);
    expect(result!.newLevel).toBe(2);

    db.close();
  });

  it('getUserLevel returns null for unknown user', () => {
    const db = new Database(':memory:');

    const level = getUserLevel(db, 'guild-1', 'unknown-user');
    expect(level).toBeNull();

    db.close();
  });

  it('getLeaderboard returns users sorted by XP', () => {
    const db = new Database(':memory:');

    db.prepare(
      `INSERT INTO user_levels (guild_id, user_id, xp, level, last_xp_gain) VALUES (?, ?, ?, ?, ?)`,
    ).run('guild-1', 'user-a', 100, 1, 0);
    db.prepare(
      `INSERT INTO user_levels (guild_id, user_id, xp, level, last_xp_gain) VALUES (?, ?, ?, ?, ?)`,
    ).run('guild-1', 'user-b', 300, 1, 0);
    db.prepare(
      `INSERT INTO user_levels (guild_id, user_id, xp, level, last_xp_gain) VALUES (?, ?, ?, ?, ?)`,
    ).run('guild-1', 'user-c', 200, 1, 0);

    const leaderboard = getLeaderboard(db, 'guild-1', 10);
    expect(leaderboard.length).toBe(3);
    expect(leaderboard[0].userId).toBe('user-b'); // highest XP
    expect(leaderboard[1].userId).toBe('user-c');
    expect(leaderboard[2].userId).toBe('user-a');

    db.close();
  });

  it('getLeaderboard is guild-scoped', () => {
    const db = new Database(':memory:');

    db.prepare(
      `INSERT INTO user_levels (guild_id, user_id, xp, level, last_xp_gain) VALUES (?, ?, ?, ?, ?)`,
    ).run('guild-1', 'user-a', 100, 1, 0);
    db.prepare(
      `INSERT INTO user_levels (guild_id, user_id, xp, level, last_xp_gain) VALUES (?, ?, ?, ?, ?)`,
    ).run('guild-2', 'user-b', 500, 1, 0);

    const leaderboard = getLeaderboard(db, 'guild-1', 10);
    expect(leaderboard.length).toBe(1);
    expect(leaderboard[0].userId).toBe('user-a');

    db.close();
  });
});
