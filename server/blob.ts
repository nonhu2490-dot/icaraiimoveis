import { put, del } from '@vercel/blob';
import path from 'path';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'video/mp4',
  'video/webm',
]);

const MAX_IMAGE_BYTES = 12 * 1024 * 1024; // 12MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50MB

export function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName || 'arquivo')
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]/g, '-')
    .replace(/-+/g, '-');
  return base || `media-${Date.now()}`;
}

export async function uploadToVercelBlob(params: {
  buffer: Buffer;
  filename: string;
  contentType: string;
  folder?: string;
}): Promise<{
  ok: boolean;
  status: number;
  url?: string;
  pathname?: string;
  contentType?: string;
  size?: number;
  code?: string;
  error?: string;
}> {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return {
      ok: false,
      status: 503,
      code: 'BLOB_NOT_CONFIGURED',
      error: 'BLOB_READ_WRITE_TOKEN não configurado no servidor. Vincule o Vercel Blob Storage nas variáveis de ambiente.',
    };
  }

  const contentType = (params.contentType || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(contentType)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_FILE_TYPE',
      error: 'Tipo de arquivo não permitido. Envie JPEG, PNG, WebP, AVIF, MP4 ou WebM.',
    };
  }

  const isVideo = contentType.startsWith('video/');
  const maxSize = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (params.buffer.length === 0 || params.buffer.length > maxSize) {
    return {
      ok: false,
      status: 400,
      code: 'FILE_TOO_LARGE',
      error: isVideo
        ? 'O vídeo excede o limite de 50 MB.'
        : 'A imagem excede o limite de 12 MB.',
    };
  }

  const folder = params.folder === 'videos' ? 'videos' : 'imoveis';
  const cleanName = sanitizeFilename(params.filename);
  const blobPath = `icarai-imoveis/${folder}/${Date.now()}-${cleanName}`;

  const blob = await put(blobPath, params.buffer, {
    access: 'public',
    contentType,
    token,
    addRandomSuffix: true,
  });

  return {
    ok: true,
    status: 200,
    url: blob.url,
    pathname: blob.pathname,
    contentType: blob.contentType,
    size: params.buffer.length,
  };
}

export async function deleteFromVercelBlob(targetUrl: string): Promise<{
  ok: boolean;
  status: number;
  error?: string;
}> {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return {
      ok: false,
      status: 503,
      error: 'BLOB_READ_WRITE_TOKEN não configurado.',
    };
  }

  try {
    const parsed = new URL(targetUrl);
    if (
      parsed.protocol !== 'https:' ||
      !parsed.hostname.endsWith('.blob.vercel-storage.com')
    ) {
      return {
        ok: false,
        status: 400,
        error: 'URL inválida: apenas URLs do Vercel Blob são aceitas.',
      };
    }
    await del(targetUrl, { token });
    return { ok: true, status: 200 };
  } catch {
    return { ok: false, status: 400, error: 'Falha ao remover arquivo do Vercel Blob.' };
  }
}
