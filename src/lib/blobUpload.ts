async function optimizeImageToWebP(file: File): Promise<{ blob: Blob; filename: string; contentType: string }> {
  if (!file.type.startsWith('image/') || file.type === 'image/avif') {
    return { blob: file, filename: file.name, contentType: file.type };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxWidth = 1920;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve({ blob: file, filename: file.name, contentType: file.type });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (converted) => {
            URL.revokeObjectURL(objectUrl);
            if (!converted) {
              resolve({ blob: file, filename: file.name, contentType: file.type });
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '');
            resolve({
              blob: converted,
              filename: `${baseName}.webp`,
              contentType: 'image/webp',
            });
          },
          'image/webp',
          0.86
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve({ blob: file, filename: file.name, contentType: file.type });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ blob: file, filename: file.name, contentType: file.type });
    };
    img.src = objectUrl;
  });
}

export interface BlobUploadResult {
  ok: boolean;
  url?: string;
  pathname?: string;
  contentType?: string;
  size?: number;
  code?: string;
  error?: string;
}

export async function uploadMediaViaVercelBlob(params: {
  file: File;
  folder: 'imoveis' | 'videos';
  adminToken: string | null;
  firebaseToken: string | null;
}): Promise<BlobUploadResult> {
  const prepared =
    params.folder === 'imoveis' && params.file.type.startsWith('image/')
      ? await optimizeImageToWebP(params.file)
      : { blob: params.file, filename: params.file.name, contentType: params.file.type };

  const headers: Record<string, string> = {
    'Content-Type': prepared.contentType || 'application/octet-stream',
  };
  if (params.adminToken) {
    headers['Authorization'] = `Bearer ${params.adminToken}`;
  }
  if (params.firebaseToken) {
    headers['X-Firebase-Token'] = params.firebaseToken;
  }

  const endpoint = `/api/blob/upload?filename=${encodeURIComponent(prepared.filename)}&folder=${encodeURIComponent(params.folder)}&contentType=${encodeURIComponent(prepared.contentType)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: prepared.blob,
  });

  const data = (await res.json()) as BlobUploadResult;
  return data;
}

export async function deleteMediaFromVercelBlob(params: {
  url: string;
  adminToken: string | null;
  firebaseToken: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (params.adminToken) {
    headers['Authorization'] = `Bearer ${params.adminToken}`;
  }
  if (params.firebaseToken) {
    headers['X-Firebase-Token'] = params.firebaseToken;
  }

  const res = await fetch('/api/blob/delete', {
    method: 'DELETE',
    headers,
    body: JSON.stringify({ url: params.url }),
  });

  return (await res.json()) as { ok: boolean; error?: string };
}
