import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Expand,
  Image as ImageIcon,
  MapPin,
  Maximize2,
  Share2,
  Video,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { LeadForm } from '../components/LeadForm';
import { LUXURY_EASE, RevealSection } from '../components/MotionPrimitives';
import { PropertyCard } from '../components/PropertyCard';
import { useSiteData } from '../context/SiteContext';
import {
  buildWhatsAppUrl,
  formatAreaM2,
  formatBrDate,
  formatCurrencyBRL,
  formatPropertyPrice,
} from '../lib/whatsapp';

type ShowcaseMode = 'video' | 'fotos';

export function PropertyDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { properties, neighborhoods, settings } = useSiteData();

  const property = properties.find((p) => p.slug === slug);

  const [showcaseMode, setShowcaseMode] = useState<ShowcaseMode>('video');
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [specsOpen, setSpecsOpen] = useState(true);

  const galleryItems = useMemo(() => {
    if (!property) return [];
    if (property.media.length > 0) {
      return property.media;
    }
    const fallbackUrl = property.previewImageUrl || '/images/cards/praia-predios.jpg';
    return [
      {
        url: fallbackUrl,
        alt: `${property.title} — ${property.neighborhood}, Niterói`,
        source: 'local' as const,
        isCover: true,
      },
    ];
  }, [property]);

  useEffect(() => {
    window.scrollTo(0, 0);
    setSelectedPhotoIdx(0);
    setLightboxIdx(null);
    if (property) {
      if (property.previewVideoUrl) {
        setShowcaseMode('video');
      } else {
        setShowcaseMode('fotos');
      }
    }
  }, [slug, property]);

  useEffect(() => {
    if (property) {
      document.title = `${property.title} | Icaraí Imóveis`;
    } else {
      document.title = 'Imóvel não encontrado | Icaraí Imóveis';
    }
  }, [property]);

  useEffect(() => {
    if (lightboxIdx === null || galleryItems.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((i) => (i === null ? null : (i + 1) % galleryItems.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((i) =>
          i === null ? null : (i - 1 + galleryItems.length) % galleryItems.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, galleryItems.length]);

  if (!property) {
    return (
      <div className="pt-32 pb-24 px-5 sm:px-8 max-w-3xl mx-auto min-h-[70vh]">
        <p className="editorial-kicker text-[#6B7A83] mb-3">Icaraí Imóveis</p>
        <h1 className="font-serif-editorial text-3xl mb-4">Imóvel não encontrado</h1>
        <p className="text-sm text-[#6B7A83] mb-8">
          Este endereço pode ter sido atualizado ou removido do catálogo.
        </p>
        <Link
          to="/imoveis"
          className="inline-flex items-center gap-2 px-6 py-3 btn-luxury-navy text-xs font-semibold uppercase tracking-wider"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Voltar para o portfólio</span>
        </Link>
      </div>
    );
  }

  const videoPreviewUrl = property.previewVideoUrl || null;
  const posterPreviewUrl =
    galleryItems[0]?.url || property.previewImageUrl || '/images/cards/praia-predios.jpg';

  const neighborhoodGuide = neighborhoods.find(
    (n) => n.name.toLowerCase() === property.neighborhood.toLowerCase()
  );

  const priceDisplay = formatPropertyPrice(property.price, property.priceText);
  const publishedDateFormatted = formatBrDate(property.publishedDate || property.instagramPublishedAt);
  const directWhatsAppUrl = 'https://wa.me/5521970183509';
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  // Similar properties: prefer same neighborhood, fill up to 3 with other catalog entries
  const sameNeighborhood = properties.filter(
    (p) => p.id !== property.id && p.neighborhood === property.neighborhood
  );
  const otherProperties = properties.filter(
    (p) => p.id !== property.id && p.neighborhood !== property.neighborhood
  );
  const similar = [...sameNeighborhood, ...otherProperties].slice(0, 3);

  const specRows: Array<{ label: string; value: string }> = [
    { label: 'Tipo', value: property.type },
    { label: 'Bairro', value: `${property.neighborhood} · ${property.city}/${property.state}` },
    ...(property.code ? [{ label: 'Código', value: property.code }] : []),
    ...(property.building ? [{ label: 'Edifício / Condomínio', value: property.building }] : []),
    ...(property.street ? [{ label: 'Endereço', value: property.street }] : []),
    ...(property.areaM2 && property.areaM2 > 0
      ? [{ label: 'Área', value: formatAreaM2(property.areaM2) }]
      : []),
    ...(property.bedrooms && property.bedrooms > 0
      ? [{ label: 'Quartos', value: String(property.bedrooms) }]
      : []),
    ...(property.suites && property.suites > 0
      ? [{ label: 'Suítes', value: String(property.suites) }]
      : []),
    ...(property.bathrooms && property.bathrooms > 0
      ? [{ label: 'Banheiros', value: String(property.bathrooms) }]
      : []),
    ...(property.parking && property.parking > 0
      ? [{ label: 'Vagas', value: String(property.parking) }]
      : []),
    ...(property.floor ? [{ label: 'Andar', value: property.floor }] : []),
    ...(property.condoFee && property.condoFee > 0
      ? [{ label: 'Condomínio', value: formatCurrencyBRL(property.condoFee) }]
      : []),
    ...(property.iptu && property.iptu > 0
      ? [{ label: 'IPTU', value: formatCurrencyBRL(property.iptu) }]
      : []),
    ...(publishedDateFormatted ? [{ label: 'Data', value: publishedDateFormatted }] : []),
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Residence',
    name: property.title,
    address: {
      '@type': 'PostalAddress',
      streetAddress: property.street || undefined,
      addressLocality: property.city,
      addressRegion: property.state,
      addressCountry: 'BR',
    },
    ...(property.price
      ? {
          offers: {
            '@type': 'Offer',
            price: property.price,
            priceCurrency: 'BRL',
          },
        }
      : {}),
  };

  const activePhoto = galleryItems[selectedPhotoIdx] || galleryItems[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: LUXURY_EASE }}
      className="pt-24 sm:pt-32 pb-28 sm:pb-24 px-5 sm:px-8 max-w-[1360px] mx-auto"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb + Voltar para o portfólio */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6B7A83]">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/imoveis"
            className="inline-flex items-center gap-2 min-h-[40px] px-5 py-2 btn-luxury-outline font-semibold uppercase tracking-wider"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Voltar para o portfólio</span>
          </Link>
          <span className="hidden sm:inline">/</span>
          {neighborhoodGuide ? (
            <Link to={`/bairros/${neighborhoodGuide.slug}`} className="hidden sm:inline hover:text-[#14202B]">
              {property.neighborhood}
            </Link>
          ) : (
            <span className="hidden sm:inline">{property.neighborhood}</span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href={buildWhatsAppUrl(`Veja este imóvel em Niterói: ${property.title} — ${currentUrl}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 btn-luxury-outline text-xs font-medium"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Compartilhar</span>
          </a>
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 px-4 py-2 btn-luxury-outline text-xs font-medium cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#C2A15C]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Link copiado' : 'Copiar link'}</span>
          </button>
        </div>
      </div>

      {/* 1. Cabeçalho editorial do imóvel */}
      <header className="pb-7 border-b border-[#14202B]/12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-8">
          <p className="editorial-kicker text-[#6B7A83] mb-2">
            {property.type} · {property.neighborhood} · {property.city}/{property.state}
            {property.code ? ` · Código ${property.code}` : ''}
          </p>
          <h1 className="font-serif-editorial text-[clamp(1.85rem,3.6vw,3.2rem)] leading-[1.12]">
            {property.title}
          </h1>
          {property.street && (
            <p className="mt-2.5 text-sm text-[#6B7A83] inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C2A15C] shrink-0" aria-hidden="true" />
              <span>
                {property.building ? `${property.building} · ` : ''}
                {property.street} — {property.neighborhood}
              </span>
            </p>
          )}
        </div>

        <div className="lg:col-span-4 lg:text-right space-y-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B7A83]">Valor</p>
          <p className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0A1622] tabular-nums">
            {priceDisplay}
          </p>
          {(property.condoFee || property.iptu) && (
            <p className="text-xs text-[#6B7A83] tabular-nums">
              {property.condoFee ? `Condomínio: ${formatCurrencyBRL(property.condoFee)}` : ''}
              {property.condoFee && property.iptu ? ' · ' : ''}
              {property.iptu ? `IPTU: ${formatCurrencyBRL(property.iptu)}` : ''}
            </p>
          )}
        </div>
      </header>

      {/* 2. Faixa de indicadores rápidos (apenas dados que existirem) */}
      <section
        aria-label="Resumo rápido do imóvel"
        className="py-5 border-b border-[#14202B]/12 flex flex-wrap items-center gap-x-8 gap-y-4"
      >
        <div className="flex items-center gap-2.5">
          <MapPin className="w-4 h-4 text-[#C2A15C] shrink-0" aria-hidden="true" />
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#6B7A83]">Bairro · Tipo</p>
            <p className="text-sm font-semibold text-[#14202B]">
              {property.neighborhood} · {property.type}
            </p>
          </div>
        </div>

        {property.bedrooms && property.bedrooms > 0 ? (
          <div className="flex items-center gap-2.5">
            <Building2 className="w-4 h-4 text-[#C2A15C] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#6B7A83]">Dormitórios</p>
              <p className="text-sm font-semibold text-[#14202B] tabular-nums">
                {property.bedrooms} {property.bedrooms === 1 ? 'quarto' : 'quartos'}
                {property.suites && property.suites > 0
                  ? ` (${property.suites} ${property.suites === 1 ? 'suíte' : 'suítes'})`
                  : ''}
              </p>
            </div>
          </div>
        ) : property.suites && property.suites > 0 ? (
          <div className="flex items-center gap-2.5">
            <Building2 className="w-4 h-4 text-[#C2A15C] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#6B7A83]">Suítes</p>
              <p className="text-sm font-semibold text-[#14202B] tabular-nums">
                {property.suites} {property.suites === 1 ? 'suíte' : 'suítes'}
              </p>
            </div>
          </div>
        ) : null}

        {property.parking && property.parking > 0 && (
          <div className="flex items-center gap-2.5">
            <Car className="w-4 h-4 text-[#C2A15C] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#6B7A83]">Vagas</p>
              <p className="text-sm font-semibold text-[#14202B] tabular-nums">
                {property.parking} {property.parking === 1 ? 'vaga' : 'vagas'}
              </p>
            </div>
          </div>
        )}

        {property.areaM2 && property.areaM2 > 0 && (
          <div className="flex items-center gap-2.5">
            <Maximize2 className="w-4 h-4 text-[#C2A15C] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#6B7A83]">Área</p>
              <p className="text-sm font-semibold text-[#14202B] tabular-nums">
                {formatAreaM2(property.areaM2)}
              </p>
            </div>
          </div>
        )}

        {property.code && (
          <div className="flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-[#C2A15C] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#6B7A83]">Código</p>
              <p className="text-sm font-semibold text-[#14202B] tabular-nums">{property.code}</p>
            </div>
          </div>
        )}
      </section>

      {/* 3. Vitrine principal — SOMENTE o vídeo do imóvel (sem embeds ou elementos do Instagram) + opção de fotos */}
      <section className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-[#14202B]/12">
        <div className="lg:col-span-8 space-y-4">
          {/* Switcher arredondado limpo */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex items-center gap-1.5 p-1 bg-[#EAE3D5]/80 border border-[#14202B]/10 rounded-full"
              role="tablist"
              aria-label="Modo de exibição do imóvel"
            >
              {videoPreviewUrl && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={showcaseMode === 'video'}
                  onClick={() => setShowcaseMode('video')}
                  className={`relative inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-full cursor-pointer transition-colors ${
                    showcaseMode === 'video'
                      ? 'text-[#F4EFE6]'
                      : 'text-[#14202B] hover:text-[#0A1622]'
                  }`}
                >
                  {showcaseMode === 'video' && (
                    <motion.span
                      layoutId="propertyShowcasePill"
                      transition={{ duration: 0.3, ease: LUXURY_EASE }}
                      className="absolute inset-0 bg-[#0A1622] rounded-full shadow-sm"
                    />
                  )}
                  <Video className="w-3.5 h-3.5 relative z-10 text-[#C2A15C]" aria-hidden="true" />
                  <span className="relative z-10">Vídeo do imóvel</span>
                </button>
              )}

              <button
                type="button"
                role="tab"
                aria-selected={showcaseMode === 'fotos'}
                onClick={() => setShowcaseMode('fotos')}
                className={`relative inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-full cursor-pointer transition-colors ${
                  showcaseMode === 'fotos'
                    ? 'text-[#F4EFE6]'
                    : 'text-[#14202B] hover:text-[#0A1622]'
                }`}
              >
                {showcaseMode === 'fotos' && (
                  <motion.span
                    layoutId="propertyShowcasePill"
                    transition={{ duration: 0.3, ease: LUXURY_EASE }}
                    className="absolute inset-0 bg-[#0A1622] rounded-full shadow-sm"
                  />
                )}
                <ImageIcon className="w-3.5 h-3.5 relative z-10" aria-hidden="true" />
                <span className="relative z-10">
                  {galleryItems.length > 1 ? `Fotos (${galleryItems.length})` : 'Foto do imóvel'}
                </span>
              </button>
            </div>

            {showcaseMode === 'fotos' && (
              <button
                type="button"
                onClick={() => setLightboxIdx(selectedPhotoIdx)}
                className="inline-flex items-center gap-1.5 px-4 py-2 btn-luxury-outline text-xs font-medium cursor-pointer"
              >
                <Expand className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ampliar foto</span>
              </button>
            )}
          </div>

          {/* Stage principal limpo e sem faixas pretas */}
          <div className="bg-[#EAE3D5] border border-[#14202B]/12 rounded-2xl overflow-hidden relative shadow-[0_18px_42px_-24px_rgba(10,22,34,0.3)]">
            {showcaseMode === 'video' && videoPreviewUrl && (
              <div className="w-full relative flex items-center justify-center min-h-[360px] sm:min-h-[480px] max-h-[640px] overflow-hidden">
                <img
                  src={posterPreviewUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-55 pointer-events-none"
                />
                <video
                  key={videoPreviewUrl}
                  src={videoPreviewUrl}
                  poster={posterPreviewUrl}
                  controls
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="relative z-10 max-h-[640px] w-full object-contain"
                />
              </div>
            )}

            {(showcaseMode === 'fotos' || !videoPreviewUrl) && activePhoto && (
              <div className="w-full relative group flex items-center justify-center min-h-[360px] sm:min-h-[480px] max-h-[640px] overflow-hidden">
                <img
                  src={activePhoto.url}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-55 pointer-events-none"
                />
                <img
                  src={activePhoto.url}
                  alt={activePhoto.alt || property.title}
                  referrerPolicy="no-referrer"
                  onClick={() => setLightboxIdx(selectedPhotoIdx)}
                  className="relative z-10 max-h-[640px] w-full object-contain cursor-zoom-in"
                />
                {galleryItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPhotoIdx((i) => (i - 1 + galleryItems.length) % galleryItems.length)
                      }
                      aria-label="Foto anterior"
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-[#0A1622]/75 text-[#F4EFE6] rounded-full inline-flex items-center justify-center hover:bg-[#C2A15C] hover:text-[#0A1622] transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPhotoIdx((i) => (i + 1) % galleryItems.length)}
                      aria-label="Próxima foto"
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-[#0A1622]/75 text-[#F4EFE6] rounded-full inline-flex items-center justify-center hover:bg-[#C2A15C] hover:text-[#0A1622] transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Tira de miniaturas (somente vídeo e fotos reais do imóvel) */}
          {(videoPreviewUrl || galleryItems.length > 1) && (
            <div className="flex items-center gap-3 overflow-x-auto pt-1 pb-1">
              {videoPreviewUrl && (
                <button
                  type="button"
                  onClick={() => setShowcaseMode('video')}
                  className={`shrink-0 relative w-28 aspect-[4/3] overflow-hidden rounded-xl border transition-all cursor-pointer ${
                    showcaseMode === 'video'
                      ? 'border-[#C2A15C] ring-2 ring-[#C2A15C]'
                      : 'border-[#14202B]/15 opacity-85 hover:opacity-100'
                  }`}
                >
                  <img
                    src={posterPreviewUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute inset-0 bg-[#0A1622]/45 flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#F4EFE6]">
                    <Video className="w-3.5 h-3.5 text-[#C2A15C]" /> Vídeo
                  </span>
                </button>
              )}

              {galleryItems.map((m, idx) => (
                <button
                  key={`${m.url}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSelectedPhotoIdx(idx);
                    setShowcaseMode('fotos');
                  }}
                  className={`shrink-0 relative w-24 aspect-[4/3] overflow-hidden rounded-xl border transition-all cursor-pointer bg-[#EAE3D5] ${
                    showcaseMode === 'fotos' && selectedPhotoIdx === idx
                      ? 'border-[#C2A15C] ring-2 ring-[#C2A15C]'
                      : 'border-[#14202B]/15 opacity-85 hover:opacity-100'
                  }`}
                >
                  <img
                    src={m.url}
                    alt={m.alt || `${property.title} — foto ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Coluna lateral de contato em destaque */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-[#0A1622] text-[#F4EFE6] border border-[#C2A15C]/20 rounded-2xl p-6 sm:p-8 space-y-5 shadow-[0_24px_54px_-22px_rgba(10,22,34,0.65)]">
          <div className="space-y-1.5 pb-5 border-b border-[#F4EFE6]/12">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#C2A15C]">
              Contato em destaque
            </p>
            <p className="font-serif-editorial text-xl sm:text-2xl text-[#F4EFE6]">
              Luzanira Campos - WhatsApp 2197018-3509
            </p>
            <p className="font-serif-editorial text-2xl text-[#C2A15C] tabular-nums pt-1">
              {priceDisplay}
            </p>
            {(property.condoFee || property.iptu) && (
              <p className="text-xs text-[#F4EFE6]/70 tabular-nums">
                {property.condoFee ? `Condomínio: ${formatCurrencyBRL(property.condoFee)}` : ''}
                {property.condoFee && property.iptu ? ' · ' : ''}
                {property.iptu ? `IPTU: ${formatCurrencyBRL(property.iptu)}` : ''}
              </p>
            )}
          </div>

          <div className="space-y-2.5 text-xs text-[#F4EFE6]/80 leading-relaxed">
            <p>
              Atendimento direto com {settings.brokerName} para informações completas, visita presencial e detalhes deste imóvel em {property.neighborhood}.
            </p>
          </div>

          <div className="space-y-3">
            <a
              href={directWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center min-h-[48px] px-6 py-3 btn-luxury-gold text-xs font-semibold uppercase tracking-[0.14em]"
            >
              Falar no WhatsApp
            </a>

            <Link
              to="/imoveis"
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 btn-luxury-glass text-xs font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Voltar para o portfólio</span>
            </Link>
          </div>

          <p className="text-[11px] text-[#F4EFE6]/55 leading-relaxed pt-2 border-t border-[#F4EFE6]/10">
            Atendimento personalizado · icaraii.imoveis@gmail.com
          </p>
        </aside>
      </section>

      {/* 4. Corpo editorial completo: Descrição + Ficha Técnica + Destaques + Bairro + Checklist */}
      <RevealSection className="py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 border-b border-[#14202B]/12">
        <div className="lg:col-span-7 space-y-10">
          {/* Descrição */}
          <div className="space-y-6">
            <div className="p-6 sm:p-8 bg-[#FBF9F4] border border-[#14202B]/10 rounded-2xl">
              <p className="editorial-kicker text-[#6B7A83] mb-2.5">Sobre o imóvel</p>
              <p className="text-sm sm:text-base text-[#14202B] leading-relaxed whitespace-pre-line">
                {property.descriptionOriginal}
              </p>
            </div>

            {property.descriptionEditorial && (
              <div>
                <p className="editorial-kicker text-[#6B7A83] mb-2">Destaques arquitetônicos</p>
                <p className="text-base text-[#14202B]/85 leading-relaxed max-w-[65ch]">
                  {property.descriptionEditorial}
                </p>
              </div>
            )}
          </div>

          {/* Destaques citados */}
          {property.features.length > 0 && (
            <div className="pt-6 border-t border-[#14202B]/10">
              <p className="editorial-kicker text-[#6B7A83] mb-4">Diferenciais do imóvel</p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
                {property.features.map((feat) => (
                  <li
                    key={feat}
                    className="py-2 border-b border-[#14202B]/10 text-sm text-[#14202B] flex items-center gap-2.5"
                  >
                    <Check className="w-4 h-4 text-[#C2A15C] shrink-0" aria-hidden="true" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* O bairro em volta + Guia */}
          {(property.nearbyPoints.length > 0 || neighborhoodGuide) && (
            <div className="pt-6 border-t border-[#14202B]/10 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="editorial-kicker text-[#6B7A83] mb-1">Entorno e localização</p>
                  <h2 className="font-serif-editorial text-2xl">
                    Morar em {property.neighborhood}, Niterói
                  </h2>
                </div>
                {neighborhoodGuide && (
                  <Link
                    to={`/bairros/${neighborhoodGuide.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 btn-luxury-outline text-xs font-semibold uppercase tracking-wider"
                  >
                    <span>Ver guia do bairro</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>

              {neighborhoodGuide && (
                <p className="text-sm text-[#6B7A83] leading-relaxed">
                  {neighborhoodGuide.editorialText}
                </p>
              )}

              {property.nearbyPoints.length > 0 && (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#14202B]/85">
                  {property.nearbyPoints.map((pt) => (
                    <li key={pt} className="py-2 border-b border-[#14202B]/8 flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#C2A15C] shrink-0" aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Coluna Direita: Ficha técnica completa + Roteiro da visita */}
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-[#FBF9F4] border border-[#14202B]/10 rounded-2xl p-6 sm:p-7">
            <button
              type="button"
              onClick={() => setSpecsOpen((v) => !v)}
              className="w-full flex items-center justify-between pb-3 text-left sm:cursor-default"
            >
              <span className="editorial-kicker text-[#6B7A83]">Ficha técnica completa</span>
              <span className="sm:hidden text-xs underline">{specsOpen ? 'Ocultar' : 'Expandir'}</span>
            </button>

            <dl className={`border-t border-[#14202B]/12 ${specsOpen ? 'block' : 'hidden sm:block'}`}>
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="py-3 border-b border-[#14202B]/10 flex items-center justify-between gap-4"
                >
                  <dt className="text-xs text-[#6B7A83] uppercase tracking-wider">{row.label}</dt>
                  <dd className="text-sm font-medium text-[#14202B] text-right tabular-nums">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="p-6 sm:p-7 border border-[#14202B]/10 bg-[#FBF9F4] rounded-2xl space-y-3">
            <p className="editorial-kicker text-[#6B7A83]">O que confirmar na visita</p>
            <ul className="space-y-2.5 text-xs text-[#14202B]/80 leading-relaxed">
              <li className="pb-2 border-b border-[#14202B]/8">
                1. Posição solar da sala e quartos, ventilação cruzada e vista em diferentes horários do dia.
              </li>
              <li className="pb-2 border-b border-[#14202B]/8">
                2. Valores atualizados de condomínio, cota de IPTU e infraestrutura de garagem (vaga presa ou solta).
              </li>
              <li>
                3. Regularidade da matrícula e documentação do imóvel acompanhada até a escritura com Luzanira Campos.
              </li>
            </ul>
          </div>
        </div>
      </RevealSection>

      {/* 5. Contato em destaque / Agendar visita */}
      <RevealSection className="py-14 border-b border-[#14202B]/12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <p className="editorial-kicker text-[#6B7A83]">Contato direto</p>
          <h2 className="font-serif-editorial text-3xl leading-snug">
            Luzanira Campos - WhatsApp 2197018-3509
          </h2>
          <p className="text-sm text-[#6B7A83] leading-relaxed">
            Fale diretamente com {settings.brokerName} para confirmar disponibilidade, tirar dúvidas sobre este imóvel e agendar visita presencial.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={directWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center min-h-[46px] px-7 py-3 btn-luxury-navy text-xs font-semibold uppercase tracking-[0.14em]"
            >
              Falar no WhatsApp
            </a>
            <Link
              to="/imoveis"
              className="inline-flex items-center gap-2 min-h-[46px] px-6 py-3 btn-luxury-outline text-xs font-semibold uppercase tracking-[0.12em]"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Voltar para o portfólio</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#FBF9F4] border border-[#14202B]/10 p-6 sm:p-8 rounded-2xl">
          <LeadForm
            interestType="visita"
            propertyId={property.id}
            propertyTitle={property.title}
            defaultNeighborhood={property.neighborhood}
            submitLabel="Solicitar visita"
          />
        </div>
      </RevealSection>

      {/* 6. Outros imóveis */}
      {similar.length > 0 && (
        <RevealSection className="pt-14">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="editorial-kicker text-[#6B7A83] mb-2">Continue explorando</p>
              <h2 className="font-serif-editorial text-2xl sm:text-3xl">
                Outros imóveis em destaque em Niterói
              </h2>
            </div>
            <Link
              to="/imoveis"
              className="inline-flex items-center gap-2 px-5 py-2.5 btn-luxury-outline text-xs font-semibold uppercase tracking-wider"
            >
              <span>Voltar para o portfólio</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {similar.map((item) => (
              <PropertyCard key={item.id} property={item} variant="compact" />
            ))}
          </div>
        </RevealSection>
      )}

      {/* CTA fixo no mobile */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0A1622] border-t border-[#C2A15C]/40 px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-[#F4EFE6]/65 truncate">{property.neighborhood}</p>
          <p className="text-sm font-semibold text-[#F4EFE6] tabular-nums truncate">
            {priceDisplay}
          </p>
        </div>
        <a
          href={directWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 min-h-[44px] px-5 py-2.5 btn-luxury-gold text-xs font-semibold uppercase tracking-wider inline-flex items-center"
        >
          Falar no WhatsApp
        </a>
      </div>

      {/* Lightbox de fotos */}
      {lightboxIdx !== null && galleryItems[lightboxIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualizador de fotos"
          className="fixed inset-0 z-50 bg-[#0A1622]/95 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Fechar galeria"
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-[#10222F] text-[#F4EFE6] inline-flex items-center justify-center hover:bg-[#C2A15C] hover:text-[#0A1622] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {galleryItems.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx((lightboxIdx - 1 + galleryItems.length) % galleryItems.length);
              }}
              aria-label="Foto anterior"
              className="absolute left-3 sm:left-6 w-11 h-11 rounded-full bg-[#10222F] text-[#F4EFE6] inline-flex items-center justify-center hover:bg-[#C2A15C] hover:text-[#0A1622] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          <img
            src={galleryItems[lightboxIdx].url}
            alt={galleryItems[lightboxIdx].alt || property.title}
            className="max-h-[85vh] max-w-[90vw] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />

          {galleryItems.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx((lightboxIdx + 1) % galleryItems.length);
              }}
              aria-label="Próxima foto"
              className="absolute right-3 sm:right-6 w-11 h-11 rounded-full bg-[#10222F] text-[#F4EFE6] inline-flex items-center justify-center hover:bg-[#C2A15C] hover:text-[#0A1622] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}
