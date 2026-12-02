import express, { Express, Request, Response, NextFunction } from 'express';
import session from 'express-session';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { NexusClient } from '../bot/client';
import { config } from '../config';
import { logger } from '../utils/logger';
import { Database } from '../database';
import { loginHandler, logoutHandler, meHandler } from './auth';
import { registerDashboardRoutes } from './routes';
import { dashboardHtml, loginHtml } from './pages';
import { AISettings } from '../settings';

interface DashboardSession {
  authenticated?: boolean;
}

function isAuthenticated(req: Request): boolean {
  return Boolean((req.session as DashboardSession | undefined)?.authenticated);
}

function sendPage(res: Response, html: string): void {
  res.set('Cache-Control', 'no-store');
  res.type('html').send(html);
}

export function createDashboardApp(
  client: NexusClient,
  db: Database,
  onSettingsChanged?: (settings: AISettings) => void,
): Express {
  const app: Express = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: false }));

  app.use(
    session({
      name: 'nexus.sid',
      secret: config.dashboardSessionSecret || 'change-me-in-production',
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 8,
      },
    }),
  );

  app.locals.dashboardPassword = config.dashboardPassword;

  const limiter = (limit: number) =>
    rateLimit({ windowMs: 60_000, limit, standardHeaders: true, legacyHeaders: false });

  app.use(limiter(300));
  app.use(express.json({ limit: '256kb' }));

  // Auth routes
  app.post('/auth/login', limiter(10), loginHandler);
  app.post('/auth/logout', logoutHandler);
  app.get('/auth/me', meHandler);

  // Health check (no auth, for uptime monitors / load balancers)
  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: '1.0.0',
    });
  });

  // API routes
  const api = express.Router();
  api.use(limiter(120));
  registerDashboardRoutes(api, client, db, onSettingsChanged);
  app.use('/api', api);

  // Serve dashboard HTML (auth required)
  app.get('/', (req: Request, res: Response) => {
    if (!isAuthenticated(req)) {
      res.redirect('/login');
      return;
    }
    sendPage(res, dashboardHtml());
  });

  app.get('/dashboard', (req: Request, res: Response) => {
    if (!isAuthenticated(req)) {
      res.redirect('/login');
      return;
    }
    sendPage(res, dashboardHtml());
  });

  // Serve login page
  app.get('/login', (req: Request, res: Response) => {
    if (isAuthenticated(req)) {
      res.redirect('/dashboard');
      return;
    }
    sendPage(res, loginHtml());
  });

  // Error handler
  app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
    logger.error('Dashboard error:', err);
    if (res.headersSent) {
      next(err);
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

export function startDashboard(
  client: NexusClient,
  db: Database,
  onSettingsChanged?: (settings: AISettings) => void,
): Promise<{ app: Express; server: import('http').Server }> {
  return new Promise((resolve, reject) => {
    try {
      const app = createDashboardApp(client, db, onSettingsChanged);
      const server = app.listen(config.dashboardPort, config.dashboardHost, () => {
        logger.info(`Dashboard listening on http://${config.dashboardHost}:${config.dashboardPort}`);
        resolve({ app, server });
      });
      server.on('error', (err) => reject(err));
    } catch (err) {
      reject(err);
    }
  });
}

export function stopDashboard(server: import('http').Server): void {
  server.close(() => logger.info('Dashboard server stopped'));
}
