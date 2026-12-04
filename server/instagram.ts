export interface InstagramConnectionStatus {
  status: 'awaiting_credentials' | 'connected' | 'token_expired' | 'permission_error' | 'error';
  connected: boolean;
  account: string;
  message: string;
  checkedAt: string;
}

export function getInstagramStatus(): InstagramConnectionStatus {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const userId = process.env.INSTAGRAM_USER_ID;

  if (!token || !userId) {
    return {
      status: 'awaiting_credentials',
      connected: false,
      account: '@icarai.imoveis',
      message: 'Aguardando conexão oficial (INSTAGRAM_ACCESS_TOKEN e INSTAGRAM_USER_ID não configurados). Exibindo somente publicações reais da base confirmada.',
      checkedAt: new Date().toISOString(),
    };
  }

  return {
    status: 'connected',
    connected: true,
    account: '@icarai.imoveis',
    message: 'Credenciais da Meta / Instagram Graph API configuradas no servidor.',
    checkedAt: new Date().toISOString(),
  };
}

export async function syncOfficialInstagramFeed(): Promise<{
  ok: boolean;
  status: InstagramConnectionStatus['status'];
  message: string;
  items: Array<{
    id: string;
    shortcode: string;
    permalink: string;
    mediaType: 'REEL' | 'IMAGE' | 'CAROUSEL_ALBUM';
    caption: string;
    thumbnailUrl: string;
    publishedAt: string;
  }>;
}> {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const userId = process.env.INSTAGRAM_USER_ID;

  if (!token || !userId) {
    return {
      ok: false,
      status: 'awaiting_credentials',
      message: 'Aguardando conexão oficial da Meta / Instagram Graph API.',
      items: [],
    };
  }

  // Strictly bound to official Meta Graph API host
  if (!/^[0-9]{5,30}$/.test(userId)) {
    return {
      ok: false,
      status: 'permission_error',
      message: 'INSTAGRAM_USER_ID inválido.',
      items: [],
    };
  }

  const endpoint = new URL(`https://graph.instagram.com/${userId}/media`);
  endpoint.searchParams.set(
    'fields',
    'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,shortcode'
  );
  endpoint.searchParams.set('limit', '24');
  endpoint.searchParams.set('access_token', token);

  try {
    const response = await fetch(endpoint.toString());
    if (response.status === 401 || response.status === 190) {
      return {
        ok: false,
        status: 'token_expired',
        message: 'Token da Instagram Graph API expirado. Renove o token no painel da Meta.',
        items: [],
      };
    }
    if (!response.ok) {
      return {
        ok: false,
        status: 'permission_error',
        message: `Meta API retornou status ${response.status}. Verifique permissões instagram_basic.`,
        items: [],
      };
    }
    const payload = (await response.json()) as {
      data?: Array<{
        id: string;
        caption?: string;
        media_type?: 'VIDEO' | 'IMAGE' | 'CAROUSEL_ALBUM';
        media_url?: string;
        thumbnail_url?: string;
        permalink?: string;
        timestamp?: string;
        shortcode?: string;
      }>;
    };

    const items = (payload.data || []).map((item) => ({
      id: item.id,
      shortcode: item.shortcode || item.id,
      permalink: item.permalink || 'https://www.instagram.com/icarai.imoveis/',
      mediaType:
        item.media_type === 'VIDEO'
          ? ('REEL' as const)
          : item.media_type === 'CAROUSEL_ALBUM'
          ? ('CAROUSEL_ALBUM' as const)
          : ('IMAGE' as const),
      caption: item.caption || '',
      thumbnailUrl: item.thumbnail_url || item.media_url || '',
      publishedAt: item.timestamp || new Date().toISOString(),
    }));

    return {
      ok: true,
      status: 'connected',
      message: `${items.length} publicações sincronizadas da conta oficial @icarai.imoveis.`,
      items,
    };
  } catch {
    return {
      ok: false,
      status: 'error',
      message: 'Falha de rede ao consultar a Instagram Graph API.',
      items: [],
    };
  }
}
