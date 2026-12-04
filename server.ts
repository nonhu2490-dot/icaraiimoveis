import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  authorizeAdminRequest,
  claimAdminCredentials,
  getAuthStatus,
  verifyAdminCredentials,
  verifyAdminToken,
} from './server/auth.js';
import { deleteFromVercelBlob, isBlobConfigured, uploadToVercelBlob } from './server/blob.js';
import { getInstagramStatus, syncOfficialInstagramFeed } from './server/instagram.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3000;

app.set('trust proxy', 1);

// Simple in-memory sliding window rate limiter for auth endpoints
const authAttempts = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(ip: string, maxRequests = 25, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

// Health & integration status (never returns secrets)
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    firebaseConfigured: fs.existsSync(path.resolve(__dirname, 'firebase-applet-config.json')),
    blobConfigured: isBlobConfigured(),
    instagramConfigured: getInstagramStatus().connected,
    auth: getAuthStatus(),
  });
});

app.get('/api/admin/status', async (req, res) => {
  const status = getAuthStatus();
  const auth = await authorizeAdminRequest({
    authorization: req.headers.authorization,
    firebaseToken: typeof req.headers['x-firebase-token'] === 'string' ? req.headers['x-firebase-token'] : undefined,
  });
  res.json({
    ...status,
    authenticated: auth.valid,
    email: auth.email || null,
    blobConfigured: isBlobConfigured(),
    instagram: getInstagramStatus(),
  });
});

app.post('/api/admin/claim', express.json({ limit: '16kb' }), (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde um minuto.' });
    return;
  }
  const email = typeof req.body?.email === 'string' ? req.body.email : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const result = claimAdminCredentials(email, password);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

app.post('/api/admin/login', express.json({ limit: '16kb' }), (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde um minuto.' });
    return;
  }
  const email = typeof req.body?.email === 'string' ? req.body.email : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const result = verifyAdminCredentials(email, password);
  if (!result.ok) {
    res.status(401).json(result);
    return;
  }
  res.json(result);
});

app.post('/api/admin/verify', (req, res) => {
  const check = verifyAdminToken(req.headers.authorization);
  if (!check.valid) {
    res.status(401).json({ valid: false });
    return;
  }
  res.json({ valid: true, email: check.email });
});

app.post(
  '/api/blob/upload',
  express.raw({
    type: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'application/octet-stream'],
    limit: '52mb',
  }),
  async (req, res) => {
    const auth = await authorizeAdminRequest({
      authorization: req.headers.authorization,
      firebaseToken: typeof req.headers['x-firebase-token'] === 'string' ? req.headers['x-firebase-token'] : undefined,
    });
    if (!auth.valid) {
      res.status(401).json({ ok: false, error: 'Sessão administrativa expirada ou inválida.' });
      return;
    }

    const filename = typeof req.query.filename === 'string' ? req.query.filename : 'upload.webp';
    const folder = typeof req.query.folder === 'string' ? req.query.folder : 'imoveis';
    const contentType =
      (typeof req.query.contentType === 'string' ? req.query.contentType : '') ||
      req.headers['content-type'] ||
      'image/webp';

    const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const result = await uploadToVercelBlob({
      buffer,
      filename,
      contentType,
      folder,
    });

    res.status(result.status).json(result);
  }
);

app.delete('/api/blob/delete', express.json({ limit: '16kb' }), async (req, res) => {
  const auth = await authorizeAdminRequest({
    authorization: req.headers.authorization,
    firebaseToken: typeof req.headers['x-firebase-token'] === 'string' ? req.headers['x-firebase-token'] : undefined,
  });
  if (!auth.valid) {
    res.status(401).json({ ok: false, error: 'Não autorizado.' });
    return;
  }
  const url = typeof req.body?.url === 'string' ? req.body.url : '';
  const result = await deleteFromVercelBlob(url);
  res.status(result.status).json(result);
});

app.get('/api/instagram/status', (_req, res) => {
  res.json(getInstagramStatus());
});

app.post('/api/instagram/sync', async (req, res) => {
  const auth = await authorizeAdminRequest({
    authorization: req.headers.authorization,
    firebaseToken: typeof req.headers['x-firebase-token'] === 'string' ? req.headers['x-firebase-token'] : undefined,
  });
  if (!auth.valid) {
    res.status(401).json({ ok: false, error: 'Não autorizado.' });
    return;
  }
  const result = await syncOfficialInstagramFeed();
  res.json(result);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      '/videos',
      express.static(path.resolve(distPath, 'videos'), {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Icaraí Imóveis server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
