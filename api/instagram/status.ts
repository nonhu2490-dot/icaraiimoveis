import { getInstagramStatus } from '../../server/instagram.js';

export default function handler(_req: any, res: any) {
  res.status(200).json(getInstagramStatus());
}
