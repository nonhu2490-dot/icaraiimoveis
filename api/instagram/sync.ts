import { authorizeAdminRequest } from '../../server/auth.js';
import { syncOfficialInstagramFeed } from '../../server/instagram.js';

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
    res.status(401).json({ ok: false, error: 'Não autorizado.' });
    return;
  }
  const result = await syncOfficialInstagramFeed();
  res.status(200).json(result);
}
