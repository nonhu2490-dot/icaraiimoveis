import { authorizeAdminRequest, getAuthStatus } from '../../server/auth.js';
import { isBlobConfigured } from '../../server/blob.js';
import { getInstagramStatus } from '../../server/instagram.js';

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const status = getAuthStatus();
  const auth = await authorizeAdminRequest({
    authorization: req.headers?.authorization,
    firebaseToken: typeof req.headers?.['x-firebase-token'] === 'string' ? req.headers['x-firebase-token'] : undefined,
  });
  res.status(200).json({
    ...status,
    authenticated: auth.valid,
    email: auth.email || null,
    blobConfigured: isBlobConfigured(),
    instagram: getInstagramStatus(),
  });
}
