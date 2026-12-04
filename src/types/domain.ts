export type PropertyType = 'Apartamento' | 'Cobertura' | 'Casa' | 'Comercial' | 'Chácara / Casa';
export type PropertyStatus = 'Disponível' | 'Verificar disponibilidade' | 'Vendido';

export interface PropertyMediaItem {
  url: string;
  alt: string;
  source: 'vercel-blob' | 'instagram' | 'local';
  isCover?: boolean;
}

export interface Property {
  id: string;
  slug: string;
  title: string;
  building: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
  type: PropertyType;
  code?: string | null;
  price: number | null;
  priceText?: string | null;
  publishedDate?: string | null;
  condoFee: number | null;
  iptu: number | null;
  areaM2: number | null;
  bedrooms: number | null;
  suites: number | null;
  bathrooms: number | null;
  parking: number | null;
  floor: string | null;
  features: string[];
  descriptionOriginal: string;
  descriptionEditorial: string | null;
  media: PropertyMediaItem[];
  previewImageUrl?: string | null;
  previewVideoUrl?: string | null;
  instagramUrl: string;
  instagramShortcode: string | null;
  instagramPublishedAt: string | null;
  status: PropertyStatus;
  featured: boolean;
  order: number;
  verifyFlags: string[];
  nearbyPoints: string[];
  createdAt: string;
  updatedAt: string;
}

export interface InstagramMediaItem {
  id: string;
  shortcode: string;
  permalink: string;
  mediaType: 'REEL' | 'IMAGE' | 'CAROUSEL_ALBUM';
  caption: string;
  thumbnailUrl: string;
  publishedAt: string | null;
  neighborhood: string;
  propertySlug: string | null;
  featured: boolean;
  hidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InstagramSyncLog {
  id: string;
  status: 'awaiting_credentials' | 'syncing' | 'connected' | 'token_expired' | 'permission_error' | 'error';
  message: string;
  syncedCount?: number;
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  interestType: 'compra' | 'venda' | 'contato' | 'visita';
  propertyId: string | null;
  propertyTitle: string | null;
  neighborhood: string;
  propertyType: string;
  bedrooms: string;
  message: string;
  sourcePath: string;
  lgpdConsent: boolean;
  status: 'new' | 'contacted' | 'archived';
  createdAt: string;
}

export interface SitePage {
  id: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  headline: string;
  subheadline: string;
  body: string;
  updatedAt: string;
}

export interface NeighborhoodGuide {
  id: string;
  slug: string;
  name: string;
  summary: string;
  editorialText: string;
  highlights: string[];
  atmosphereImage: string;
  atmosphereCaption: string;
  updatedAt: string;
}

export interface SiteSettings {
  id: string;
  brandName: string;
  instagramHandle: string;
  slogan: string;
  whatsappNumber: string;
  email: string;
  emailConfirmed: boolean;
  creci: string;
  officeAddress: string;
  businessHours: string;
  brokerName: string;
  introEnabled: boolean;
  introVideoUrl: string;
  introPosterUrl: string;
  updatedAt: string;
}

export interface Testimonial {
  id: string;
  authorName: string;
  neighborhood: string;
  quote: string;
  published: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  actorEmail: string;
  createdAt: string;
}
