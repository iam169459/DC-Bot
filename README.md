# NEXUS BOT

NEXUS BOT is a production-ready Discord AI platform with automatic model routing, community features, music playback, moderation tools, and a password-protected operations dashboard.

## Highlights

- **Automatic AI routing** — Discovers the provider's live model catalog, ranks chat-capable models, and routes around retired, rate-limited, or failing endpoints.
- **Operations dashboard** — A responsive control panel for live health, AI configuration, model selection, logs, commands, and runtime details. Changes apply without a restart.
- **Discord AI chat** — Mentions, `@aira ai`, or the keyword `aira` trigger context-aware replies with per-user conversation memory.
- **Community systems** — XP tracking, level-ups, `/rank`, and a server leaderboard.
- **Music** — YouTube playback with queue, pause, resume, skip, and stop controls.
- **Moderation and utilities** — Warning logs, message purging, user/server info, avatars, and fun commands.
- **Operational storage** — SQLite-backed settings, warnings, XP, and sanitized audit logs.
- **Deployment-ready** — Password sessions, rate limiting, security headers, secret redaction, and configurable command registration.

## Architecture

```
src/
  index.ts                  # Bot entry point, event wiring, proactive loop
  config/
    index.ts                # Environment configuration and validation
  ai/
    client.ts               # OpenAI-compatible client + automatic model routing
  bot/
    client.ts               # Discord.js client wrapper
    loader.ts               # Command discovery and loading
    register-commands.ts    # Slash command registration script
    commands/
      ping.ts, help.ts      # General commands
      level.ts              # XP and leaderboard command
      fun/                  # 8ball, coinflip, dice, model catalog
      moderation/           # Warn and purge
      music/                # Playback and queue controls
      utility/              # Avatar, userinfo, serverinfo
    music/
      player.ts             # Voice connection and queue manager
  dashboard/
    server.ts               # Express app, sessions, page routing
    pages.ts                # Dashboard and login views
    auth.ts                 # Password authentication
    routes.ts               # Dashboard JSON API
  settings/
    index.ts                # Effective settings and persistence
  database/
    index.ts                # SQLite schema and queries
  utils/
    logger.ts               # Structured logger with secret redaction
```

## Requirements

- Node.js >= 20
- Discord application with bot token
- AI API key (OpenAI or compatible provider)

## Installation

```bash
# Clone the repository
git clone https://github.com/iam169459/DC-Bot.git
cd DC-Bot

# Install dependencies
npm ci

# Build
npm run build
```

## Configuration

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

### Required Environment Variables

| Variable | Description |
|----------|-------------|
| `DISCORD_TOKEN` | Discord bot token from Developer Portal |
| `DISCORD_CLIENT_ID` | Discord application ID |
| `AI_API_KEY` | AI API key (OpenAI or compatible) |

### Optional Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DISCORD_GUILD_ID` | (none) | Guild ID for instant command registration |
| `AI_API_BASE_URL` | `https://integrate.api.nvidia.com/v1` | AI API base URL |
| `AI_MODEL` | `auto` | Model name, or `auto` to pick the best available chat model |
| `AI_FALLBACK_MODELS` | `nvidia/nemotron-3.5-bolt-e4b` | Comma-separated fallback models (`AI_FALLBACK_MODEL` also works) |
| `AI_AUTO_ROUTE` | `true` | Automatically route around retired, rate-limited, or failing models |
| `AI_AUTO_SCAN_MODELS` | `false` | Also scan the catalog when a specific `AI_MODEL` is pinned |
| `AI_TEMPERATURE` | `0.85` | Response creativity (0.0–2.0) |
| `AI_TIMEOUT_MS` | `60000` | AI request timeout in milliseconds |
| `AI_MAX_TOKENS` | `1200` | Maximum tokens per AI response |
| `AI_PROACTIVE_ENABLED` | `true` | Allow the bot to start conversations on its own |
| `AI_PROACTIVE_INTERVAL_MS` | `300000` | Proactive message interval in milliseconds |
| `DASHBOARD_ENABLED` | `false` | Enable web dashboard |
| `DASHBOARD_HOST` | `0.0.0.0` | Dashboard bind host (use `127.0.0.1` for local-only access) |
| `DASHBOARD_PORT` | `3000` | Dashboard port |
| `DASHBOARD_PASSWORD` | (none) | Dashboard login password |
| `DASHBOARD_SESSION_SECRET` | (none) | Session secret for dashboard cookies |
| `DATABASE_PATH` | `data/nexus.db` | SQLite database file |
| `LOG_LEVEL` | `info` | Log level (debug, info, warn, error) |
| `OWNER_IDS` | (none) | Comma-separated Discord user IDs for owner commands |

**Never commit `.env` or share your credentials.**

## Discord Application Setup

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application
3. Go to **Bot** section and reset/copy the token → `DISCORD_TOKEN`
4. Go to **General Information** and copy the Application ID → `DISCORD_CLIENT_ID`
5. Under **Bot > Privileged Gateway Intents**, enable **Message Content Intent** (required for AI chat)
6. Under **OAuth2 > URL Generator**, select the `bot` and `applications.commands` scopes, then grant the permissions your server needs (send messages, read message history, connect/speak for music, and moderation permissions)

## AI Provider Configuration

NEXUS BOT uses any OpenAI-compatible chat-completions endpoint:

- **NVIDIA NIM**: `AI_API_BASE_URL=https://integrate.api.nvidia.com/v1`, `AI_MODEL=auto`
- **OpenAI**: `AI_API_BASE_URL=https://api.openai.com/v1`, `AI_MODEL=gpt-4o-mini`
- **Azure OpenAI**: Set `AI_API_BASE_URL` to your Azure endpoint
- **Local (Ollama, LM Studio, etc.)**: Set `AI_API_BASE_URL` to your local endpoint

With `AI_MODEL=auto` (the default), the bot scans the provider's `/models`
catalog, ranks chat-capable models, and routes requests to the best one. If a
model is retired (404/410), rate-limited (429), or failing (5xx), it
automatically routes around it. Set `AI_MODEL` to a specific model ID to pin
one; `AI_AUTO_ROUTE=false` disables automatic catalog routing.

## Command Reference

| Category | Commands |
|----------|----------|
| General | `/ping`, `/help` |
| AI | `/models` (use `refresh:true` to re-scan the provider catalog) |
| Levels | `/rank` |
| Fun | `/8ball`, `/coinflip`, `/dice` |
| Moderation | `/warn`, `/purge` |
| Music | `/play`, `/queue`, `/pause`, `/resume`, `/skip`, `/stop` |
| Utility | `/avatar`, `/userinfo`, `/serverinfo` |

Run `npm run deploy` once after changing command definitions so Discord
receives the updated command set.

## Slash Command Registration

Commands are NOT registered automatically on startup. You must run the deployment script once:

```bash
# Local development with guild-specific registration (instant)
DISCORD_GUILD_ID=your-guild-id npm run deploy

# Global registration (may take up to 1 hour to appear)
npm run deploy
```

On FadeHost, see the [FadeHost Deployment](#fadehost-deployment) section.

## Running Locally

```bash
# Development mode (auto-reloads)
npm run dev

# Production mode
npm run build
npm start
```

## Web Dashboard

When `DASHBOARD_ENABLED=true`, the operations console provides:

- **Overview** — Live gateway status, bot identity, guild count, command count, uptime, and the active AI model
- **AI Routing & Behavior** — Model selection (`auto` or a specific ID), fallbacks, base URL, API key, automatic failover, catalog discovery, temperature, max tokens, timeout, and proactive messaging
- **Model Catalog** — Searchable provider catalog with chat-model ranking, live-model indicators, and one-click selection
- **Application Logs** — Sanitized audit events with severity and timestamps
- **Commands** — Every slash command loaded by the bot
- **System** — Node version, platform, guild ID, database path, log level, dashboard bind address, and memory usage
- **Connection Test** — Sends a real AI request and reports the model that answered

The interface is responsive, keyboard accessible, and refreshes status and logs automatically. All AI settings are saved to the database and applied immediately — no restart required. Dashboard-saved API keys are stored locally in the bot database; leave the key field blank to keep the existing key.

Access the dashboard at `http://<host>:<port>/login` and sign in with `DASHBOARD_PASSWORD`.

## FadeHost Deployment

### Environment Variables

Set these in the FadeHost dashboard:

| Variable | Value |
|----------|-------|
| `DISCORD_TOKEN` | Your Discord bot token |
| `DISCORD_CLIENT_ID` | Your Discord application ID |
| `AI_API_KEY` | Your AI API key |
| `AI_API_BASE_URL` | `https://integrate.api.nvidia.com/v1` (or your provider) |
| `AI_MODEL` | `auto` (or a specific model ID) |
| `DASHBOARD_ENABLED` | `true` |
| `DASHBOARD_HOST` | `127.0.0.1` |
| `DASHBOARD_PORT` | `3000` |
| `DASHBOARD_PASSWORD` | A strong password |
| `DASHBOARD_SESSION_SECRET` | A long random secret |
| `DATABASE_PATH` | `data/nexus.db` |
| `LOG_LEVEL` | `info` |

### Build & Start Commands

**Build Command:** `npm ci && npm run build`

**Start Command:** `npm start`

### Slash Command Registration on FadeHost

FadeHost's console does not provide an interactive shell. To register commands:

1. **Option 1 — Pre-start command:** If FadeHost supports a pre-start or deployment task, run `npm run deploy` there once.
2. **Option 2 — Temporary start command:** Temporarily set the start command to `npm run deploy && npm start`, deploy once, then change it back to `npm start`.
3. **Option 3 — Local registration:** Run `npm run deploy` locally with `DISCORD_GUILD_ID` set to your guild, then deploy the bot with `npm start`.

After registration, commands persist until you re-register or delete them. You do not need to re-register on every restart.

### Dashboard Security

- The dashboard binds to `0.0.0.0` by default so hosting platforms can reach it. Set `DASHBOARD_HOST=127.0.0.1` for local-only access.
- Always place the dashboard behind HTTPS, either through your hosting provider or a reverse proxy.
- Never expose the dashboard publicly without authentication and TLS.
- `DASHBOARD_PASSWORD` is required when `DASHBOARD_ENABLED=true`.
- Login attempts are rate limited, passwords are compared in constant time, and the session ID is rotated on sign-in.
- Set `NODE_ENV=production` when serving over HTTPS so session cookies are marked `Secure`.
- Keep `DASHBOARD_SESSION_SECRET` stable so sessions survive restarts.

## Database

SQLite is used for persistent settings and audit logs. The database file is created automatically at `DATABASE_PATH` (default: `data/nexus.db`).

### Backup

```bash
cp data/nexus.db data/nexus.db.backup
```

### Recovery

Restore from backup:
```bash
cp data/nexus.db.backup data/nexus.db
```

## Files Never to Commit

- `.env` — Contains real credentials
- `data/*.db` — SQLite database files
- `dist/` — Build output
- `node_modules/` — Dependencies
- `logs/` — Log files
- `*.log` — Log files

These are already in `.gitignore`.

## Changing the AI Model

1. Open the dashboard and update **AI Routing & Behavior**, then save — changes apply immediately.
2. Or set `AI_MODEL` in your `.env` or hosting environment. Use `auto` to let the router choose.
3. Restart the bot when changing environment variables.

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Commands don't appear in Discord | Run `npm run deploy` and wait up to 1 hour for global registration |
| Bot won't start | Check that all required env vars are set correctly |
| AI returns errors | Verify `AI_API_KEY` and `AI_API_BASE_URL`; keep `AI_MODEL=auto` so the router can recover |
| Dashboard won't load | Ensure `DASHBOARD_ENABLED=true` and `DASHBOARD_PASSWORD` are set |
| Login fails | Verify `DASHBOARD_PASSWORD` matches what you set |
| Settings revert after restart | Keep `DATABASE_PATH` on persistent storage |

## License

MIT
