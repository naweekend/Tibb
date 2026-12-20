import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const CNIC_REGEX = /\b\d{5}-\d{7}-\d\b/;
const PK_PHONE_REGEX = /(?:^|[\s(])(?:\+92|0)3\d{2}[- ]?\d{7}\b/;
const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;

export function containsPii(text?: string): boolean {
  if (!text) return false;
  return CNIC_REGEX.test(text) || PK_PHONE_REGEX.test(text) || EMAIL_REGEX.test(text);
}

const rateBuckets = new Map<string, number[]>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || 'local';
    const now = Date.now();
    const hits = (rateBuckets.get(ip) ?? []).filter((t) => now - t < windowMs);
    if (hits.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests.' });
      return;
    }
    hits.push(now);
    rateBuckets.set(ip, hits);
    next();
  };
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  const allowedOrigin = process.env.APP_URL || '';
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
    // Production: no inline/eval script execution. Development keeps what the Vite dev server needs.
    const scriptSrc = isProduction ? "script-src 'self' blob:" : "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:";
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        scriptSrc,
        "worker-src 'self' blob:",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "media-src 'self' blob:",
        "connect-src 'self' data: blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
      ].join('; ')
    );
    if (isProduction) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }

    const origin = req.headers.origin;
    if (
      origin &&
      (origin === allowedOrigin || origin.startsWith('http://localhost:') || origin.startsWith('https://localhost'))
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', rateLimit(60, 60_000), (_req, res) => {
    res.json({
      status: 'ok',
      service: 'tibb-offline-clinical',
      mode: 'OFFLINE_RULE_BASED',
      externalAiDependency: false,
      timestamp: new Date().toISOString(),
    });
  });

  return app;
}

async function startServer() {
  const app = createApp();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts missing.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tibb offline clinical server listening on http://localhost:${PORT}`);
  });
}

if (process.env.VITEST !== 'true') {
  startServer();
}
