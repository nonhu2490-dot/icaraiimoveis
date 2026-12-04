import { authorizeAdminRequest } from '../../server/auth.js';
import { uploadToVercelBlob } from '../../server/blob.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

async function readRawBody(req: any): Promise<Buffer> {
  if (Buffer.isBuffer(req.body)) return req.body;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const auth = await authorizeAdminRequest({
    authorization: req.headers?.authorization,
    firebaseToken: typeof req.headers?.['x-firebase-token'] === 'string' ? req.headers['x-firebase-token'] : undefined,
  });

  if (!auth.valid) {
    res.status(401).json({ ok: false, error: 'Sessão administrativa expirada ou inválida.' });
    return;
  }

  const urlObj = new URL(req.url || '/api/blob/upload', 'http://localhost');
  const filename = urlObj.searchParams.get('filename') || 'upload.webp';
  const folder = urlObj.searchParams.get('folder') || 'imoveis';
  const contentType =
    urlObj.searchParams.get('contentType') ||
    (typeof req.headers?.['content-type'] === 'string' ? req.headers['content-type'] : 'image/webp');

  const buffer = await readRawBody(req);
  const result = await uploadToVercelBlob({
    buffer,
    filename,
    contentType,
    folder,
  });

  res.status(result.status).json(result);
}
