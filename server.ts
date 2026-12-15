import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getActiveMailChannel,
  getNotifyRecipient,
  isAppsScriptConfigured,
  isNotifyEmailValid,
  isSmtpConfigured,
  isSmtpPasswordValid,
  isSmtpUserValid,
  processInquiryNotify,
} from './src/server/inquiryMailer.ts';
import { getAdminAuthStatus, processAdminAuthPost } from './src/server/adminAuth.ts';

export { isSmtpConfigured };

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      platform: 'express',
      activeChannel: getActiveMailChannel(),
      appsScriptConfigured: isAppsScriptConfigured(),
      smtpConfigured: isSmtpConfigured(),
      smtpUserValid: isSmtpUserValid(),
      smtpPasswordValid: isSmtpPasswordValid(),
      notifyEmailValid: isNotifyEmailValid(),
      targetEmail: getNotifyRecipient(),
    });
  });

  app.post('/api/inquiries/notify', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const result = await processInquiryNotify(req.body, clientIp);
    res.status(result.statusCode).json(result.payload);
  });

  app.get('/api/admin/auth', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getAdminAuthStatus(req.headers.authorization));
  });

  app.post('/api/admin/auth', (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const result = processAdminAuthPost(req.body, clientIp);
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.statusCode).json(result.payload);
  });

  return app;
}

export async function startServer() {
  const app = createApiApp();
  const port = Number(process.env.PORT || 3000);
  const __dirname = path.dirname(fileURLToPath(import.meta.url));

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: __dirname,
      appType: 'spa',
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app.listen(port, '0.0.0.0', () => {
    console.log(`JackDEV server running on http://0.0.0.0:${port}`);
  });
}

const isEntrypoint =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
