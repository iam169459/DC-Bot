import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

interface DashboardSession {
  authenticated?: boolean;
}

function session(req: Request): DashboardSession {
  return req.session as DashboardSession;
}

function passwordsMatch(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length) return false;
  return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!session(req).authenticated) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  next();
}

export function loginHandler(req: Request, res: Response): void {
  const { password } = req.body as { password?: string };
  const expected = req.app.locals.dashboardPassword as string | undefined;
  if (!expected) {
    res.status(500).json({ error: 'Dashboard not configured' });
    return;
  }

  if (!password || !passwordsMatch(password, expected)) {
    res.status(401).json({ error: 'Invalid password' });
    return;
  }

  // Rotate the session identifier on login to prevent session fixation.
  req.session.regenerate((regenerateError) => {
    if (regenerateError) {
      res.status(500).json({ error: 'Unable to start a session' });
      return;
    }

    session(req).authenticated = true;
    req.session.save((saveError) => {
      if (saveError) {
        res.status(500).json({ error: 'Unable to start a session' });
        return;
      }
      res.json({ ok: true });
    });
  });
}

export function logoutHandler(req: Request, res: Response): void {
  req.session.destroy(() => res.json({ ok: true }));
}

export function meHandler(req: Request, res: Response): void {
  res.json({ authenticated: Boolean(session(req).authenticated) });
}
