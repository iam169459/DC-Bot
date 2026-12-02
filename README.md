# Nexus Bot

Nexus Bot is a production-grade Discord AI platform with automatic model routing, a circuit-breaker resilient AI client, a responsive operations dashboard, community features, music playback, moderation tools, and one-click GitHub updates.

## ✨ Highlights

| Feature | Description |
|---------|-------------|
| **Automatic AI routing** | Discovers the provider's live model catalog, ranks chat-capable models, and routes around retired, rate-limited, or failing endpoints |
| **Circuit breaker** | Tracks per-model failure rates, opens the circuit after consecutive failures, and half-opens for automatic recovery probes |
| **Retry with backoff** | Exponential backoff on transient errors (429/5xx) — up to 3 attempts per model |
| **Latency-aware scoring** | Ranks models by both suitability and recent response time |
| **Operations dashboard** | Password-protected control panel: health, AI config, model catalog, logs, commands, system stats, GitHub updates |
| **GitHub update panel** | Check for updates, apply `git pull` + `npm ci` + `npm run build` from the dashboard |
| **Discord AI chat** | Mentions, `@aira ai`, or keyword `aira` trigger context-aware replies with per-user conversation memory |
| **Community systems** | XP tracking, level-ups, `/rank`, server leaderboard |
| **Music** | YouTube playback with queue, pause, resume, skip, stop |
| **Moderation & utilities** | Warning logs, message purging, user/server info, avatars, fun commands |
| **SQLite storage** | Settings, warnings, XP, and sanitized audit logs with WAL mode |
| **Deployment-ready** | Docker, Docker Compose, Fly.io, PM2, systemd, GitHub Actions CI |

## 📦 Quick Start

```bash
# Clone
git clone https://github.com/iam169459/DC-Bot.git
cd DC-Bot

# Install
npm ci

# Configure
cp .env.example .env
# Edit .env with your Discord token, client ID, and AI API key

# Build & run
npm run build
npm start
```

## 🔧 Configuration

Copy `.env.example` to `.env` and fill in the **3 required** variables:

```bash
cp .env.example .env
```

### Required Environment Variables

| Variable | Description |
|----------|-------------|
| `DISCORD_TOKEN` | Discord bot token from Developer Portal |
| `DISCORD_CLIENT_ID` | Discord application ID |
| `AI_API_KEY` | AI API key (OpenAI, NVIDIA NIM, or compatible provider) |

### Dashboard (Optional)

| Variable | Default | Description |
|----------|---------|-------------|
| `DASHBOARD_ENABLED` | `false` | Set `true` to enable the web dashboard |
| `DASHBOARD_PASSWORD` | (none) | Required when dashboard is enabled |
| `DASHBOARD_SESSION_SECRET` | auto-generated | Session cookie secret |
| `DASHBOARD_HOST` | `0.0.0.0` | Bind address |
| `DASHBOARD_PORT` | `3000` | HTTP port |

### AI Settings (All Have Sensible Defaults)

| Variable | Default | Description |
|----------|---------|-------------|
| `AI_API_BASE_URL` | `https://integrate.api.nvidia.com/v1` | OpenAI-compatible endpoint |
| `AI_MODEL` | `auto` | Model ID, or `auto` for automatic routing |
| `AI_FALLBACK_MODELS` | `nvidia/nemotron-3.5-bolt-e4b` | Comma-separated fallbacks |
| `AI_AUTO_ROUTE` | `true` | Auto-route around failing models |
| `AI_TEMPERATURE` | `0.85` | Response creativity (0.0–2.0) |
| `AI_MAX_TOKENS` | `1200` | Max tokens per response |
| `AI_TIMEOUT_MS` | `60000` | Request timeout |
| `AI_PROACTIVE_ENABLED` | `true` | Bot starts conversations |
| `AI_PROACTIVE_INTERVAL_MS` | `300000` | Proactive message interval |

### Optional

| Variable | Default | Description |
|----------|---------|-------------|
| `DISCORD_GUILD_ID` | (none) | Guild ID for instant command registration |
| `OWNER_IDS` | (none) | Comma-separated Discord user IDs (owner commands) |
| `DATABASE_PATH` | `data/nexus.db` | SQLite database file |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn`, `error` |

**Never commit `.env` or share your credentials.**

## 🚀 Deployment Options

### Option A: VPS with PM2 (Recommended)

```bash
# On your VPS
sudo apt update && sudo apt install -y nodejs npm git pm2 nginx
# Node 20+: curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs

cd /opt
sudo git clone https://github.com/iam169459/DC-Bot.git nexus-bot
cd nexus-bot
sudo chown -R $USER:$USER .
npm ci && npm run build

# Configure
cp .env.example .env
nano .env  # Add your tokens

# Start with PM2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup

# Nginx reverse proxy (see /etc/nginx/sites-available/nexus-bot)
# Then: sudo certbot --nginx -d your-domain.com
```

Access the dashboard at `https://your-domain.com/login`.

### Option B: Docker Compose

```bash
cp .env.example .env
nano .env

docker compose up -d
```

Access the dashboard at `http://localhost:3000/login` (or your domain with reverse proxy).

### Option C: Fly.io

```bash
brew install flyctl  # or curl -L https://fly.io/install.sh | sh
fly auth login
fly launch
fly volumes create nexus_data --size 1 --region iad
fly secrets set DISCORD_TOKEN=xxx DISCORD_CLIENT_ID=xxx AI_API_KEY=xxx DASHBOARD_PASSWORD=xxx DASHBOARD_SESSION_SECRET=$(openssl rand -hex 32)
fly deploy
```

### Option D: systemd

```bash
sudo cp nexus-bot.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now nexus-bot
```

## 🔌 Discord Application Setup

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application
3. **Bot** section → reset/copy the token → `DISCORD_TOKEN`
4. **General Information** → copy Application ID → `DISCORD_CLIENT_ID`
5. **Bot > Privileged Gateway Intents** → enable **Message Content Intent** (required for AI chat)
6. **OAuth2 > URL Generator** → select `bot` and `applications.commands` scopes
7. Invite the bot to your server

### Register Slash Commands

```bash
# Guild-specific (instant)
DISCORD_GUILD_ID=your-guild-id npm run deploy

# Global (up to 1 hour)
npm run deploy
```

## 🤖 AI Providers

Nexus Bot uses any OpenAI-compatible chat-completions endpoint:

- **NVIDIA NIM**: `AI_API_BASE_URL=https://integrate.api.nvidia.com/v1`, `AI_MODEL=auto`
- **OpenAI**: `AI_API_BASE_URL=https://api.openai.com/v1`, `AI_MODEL=gpt-4o-mini`
- **Azure OpenAI**: Set `AI_API_BASE_URL` to your Azure endpoint
- **Local (Ollama, LM Studio)**: Set `AI_API_BASE_URL` to your local endpoint

With `AI_MODEL=auto` (default), the bot scans `/models`, ranks chat models, and routes around failures. Circuit breakers open after 3 consecutive failures and half-open after 2 hours for automatic recovery.

## 📊 Commands

| Category | Commands |
|----------|----------|
| General | `/ping`, `/help` |
| AI | `/models` (add `refresh:true` to re-scan catalog) |
| Levels | `/rank` |
| Fun | `/8ball`, `/coinflip`, `/dice` |
| Moderation | `/warn`, `/purge` |
| Music | `/play`, `/queue`, `/pause`, `/resume`, `/skip`, `/stop` |
| Utility | `/avatar`, `/userinfo`, `/serverinfo` |

## 🖥️ Dashboard

When `DASHBOARD_ENABLED=true`, the operations console provides:

| Section | Features |
|---------|----------|
| **Overview** | Live status, guilds, commands, uptime, active model |
| **AI Routing** | Model, fallbacks, base URL, API key, temperature, max tokens, timeout, proactive AI |
| **Model Catalog** | Searchable provider catalog, chat/live badges, one-click select |
| **Logs** | Sanitized audit events with severity and timestamps |
| **Commands** | All loaded slash commands |
| **Updates** | Git status, check for updates, apply `git pull` + build |
| **System** | Node version, platform, database, memory, log level |

All settings save to SQLite and apply immediately — no restart required. After a GitHub update, restart via PM2: `pm2 restart nexus-bot`.

Access at `http://<host>:<port>/login` with `DASHBOARD_PASSWORD`.

## 🔄 One-Click Updates (Dashboard)

The dashboard **Updates** section lets you:

1. **Check** — fetches git status (commits behind, branch, commit hash)
2. **Apply** — runs `git pull origin` → `npm ci` → `npm run build`
3. **Restart** — then run `pm2 restart nexus-bot` (or your process manager)

## 🛡️ Security

- Passwords compared in constant time (`crypto.timingSafeEqual`)
- Session ID rotated on login (prevents session fixation)
- Rate limiting on login (10 req/min) and API (120 req/min)
- API keys never returned in responses
- Secrets redacted in logs
- `Secure` cookies when `NODE_ENV=production`
- Non-root Docker user
- Helmet security headers

## 📁 Project Structure

```
src/
  index.ts                  # Bot entry, event wiring, proactive loop, graceful shutdown
  config/
    index.ts                # Environment config with validation
  ai/
    client.ts               # OpenAI-compatible client + circuit breaker + retry + latency tracking
  bot/
    client.ts               # Discord.js client wrapper
    loader.ts               # Command discovery
    register-commands.ts    # Slash command registration
    commands/               # 18 slash commands across 6 categories
    music/
      player.ts             # Voice connection and queue manager
  dashboard/
    server.ts               # Express app, sessions, health check, page routing
    pages.ts                # Dashboard and login HTML views
    auth.ts                 # Password authentication (constant-time, session rotation)
    routes.ts               # Dashboard JSON API + GitHub update endpoints
  settings/
    index.ts                # Effective settings (DB overrides layered on env defaults)
  database/
    index.ts                # SQLite schema, settings, audit logs, XP/leaderboard
  utils/
    logger.ts               # Structured logger with secret redaction
tests/
  7 test files, 48 tests
```

## 🧪 Development

```bash
npm run dev         # Auto-reload with tsx
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm test            # Vitest (48 tests)
npm run check       # typecheck + lint + test
npm run build       # TypeScript compile to dist/
npm start           # Run production build
npm run deploy      # Register slash commands with Discord
```

## 📄 License

MIT