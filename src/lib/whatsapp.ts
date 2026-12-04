export const OFFICIAL_WHATSAPP_NUMBER = '5521970183509';

export function buildWhatsAppUrl(message: string, phoneNumber = OFFICIAL_WHATSAPP_NUMBER): string {
  const digits = phoneNumber.replace(/\D/g, '') || OFFICIAL_WHATSAPP_NUMBER;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatWhatsAppDisplay(phoneNumber = OFFICIAL_WHATSAPP_NUMBER): string {
  const d = phoneNumber.replace(/\D/g, '');
  if (d.length === 13 && d.startsWith('55')) {
    return `+55 (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
  }
  return '+55 (21) 97018-3509';
}

export function formatCurrencyBRL(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value) || value <= 0) {
    return 'Consulte o valor';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPropertyPrice(
  price: number | null | undefined,
  priceText?: string | null
): string {
  if (priceText && priceText.trim() && priceText.trim().toLowerCase() !== 'sem preço na legenda') {
    return priceText.trim();
  }
  return formatCurrencyBRL(price);
}

export function formatAreaM2(areaM2: number): string {
  return `${new Intl.NumberFormat('pt-BR').format(areaM2)} m²`;
}

export function formatBrDate(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function maskBrazilianPhone(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function extractInstagramShortcode(url: string): string | null {
  try {
    const match = url.match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function getInstagramEmbedUrl(url: string): string | null {
  const code = extractInstagramShortcode(url);
  if (!code) return null;
  return `https://www.instagram.com/reel/${code}/embed/`;
}
