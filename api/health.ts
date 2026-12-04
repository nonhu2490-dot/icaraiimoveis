import { getAuthStatus } from '../server/auth.js';
import { isBlobConfigured } from '../server/blob.js';
import { getInstagramStatus } from '../server/instagram.js';

export default function handler(_req: any, res: any) {
  res.status(200).json({
    ok: true,
    firebaseConfigured: true,
    blobConfigured: isBlobConfigured(),
    instagramConfigured: getInstagramStatus().connected,
    auth: getAuthStatus(),
  });
}
