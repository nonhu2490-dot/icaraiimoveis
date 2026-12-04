import { authorizeAdminRequest } from '../../server/auth.js';
import { deleteFromVercelBlob } from '../../server/blob.js';

export default async function handler(req: any, res: any) {
  if (req.method !== 'DELETE' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const auth = await authorizeAdminRequest({
    authorization: req.headers?.authorization,
    firebaseToken: typeof req.headers?.['x-firebase-token'] === 'string' ? req.headers['x-firebase-token'] : undefined,
  });
  if (!auth.valid) {
    res.status(401).json({ ok: false, error: 'Não autorizado.' });
    return;
  }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const url = typeof body.url === 'string' ? body.url : '';
  const result = await deleteFromVercelBlob(url);
  res.status(result.status).json(result);
}
