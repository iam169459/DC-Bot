export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const minLevel: LogLevel = (process.env.LOG_LEVEL as LogLevel) ?? 'info';

const REDACTED_KEYS = ['token', 'secret', 'password', 'authorization', 'apikey', 'api_key'];

function redact(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;
  const clone: Record<string, unknown> = Array.isArray(value)
    ? ({ ...value } as unknown as Record<string, unknown>)
    : { ...(value as Record<string, unknown>) };
  for (const key of Object.keys(clone)) {
    if (REDACTED_KEYS.some((r) => key.toLowerCase().includes(r))) {
      clone[key] = '[REDACTED]';
    } else {
      clone[key] = redact(clone[key]);
    }
  }
  return clone;
}

function serialize(args: unknown[]): string {
  return args
    .map((a) => {
      if (a instanceof Error) return a.stack ?? a.message;
      if (typeof a === 'object') return JSON.stringify(redact(a));
      return String(a);
    })
    .join(' ');
}

function emit(level: LogLevel, args: unknown[]): void {
  if (LEVEL_ORDER[level] < LEVEL_ORDER[minLevel]) return;
  const line = `[${new Date().toISOString()}] [${level.toUpperCase()}] ${serialize(args)}`;
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (...args: unknown[]) => emit('debug', args),
  info: (...args: unknown[]) => emit('info', args),
  warn: (...args: unknown[]) => emit('warn', args),
  error: (...args: unknown[]) => emit('error', args),
};

export type Logger = typeof logger;
