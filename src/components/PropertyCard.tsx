import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { formatAreaM2, formatPropertyPrice } from '../lib/whatsapp';
import type { Property } from '../types/domain';
import { LUXURY_EASE } from './MotionPrimitives';

interface PropertyCardProps {
  property: Property;
  variant?: 'hero' | 'editorial' | 'compact';
  onOpenReel?: (property: Property) => void;
}

export function PropertyCard({
  property,
  variant = 'editorial',
}: PropertyCardProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [isWideImage, setIsWideImage] = useState(false);

  const coverMedia = property.media.find((m) => m.isCover) || property.media[0];
  const coverImageUrl =
    coverMedia?.url || property.previewImageUrl || '/images/cards/praia-predios.jpg';
  const hoverVideoUrl = property.previewVideoUrl || null;

  // Apenas os dados que existirem (quartos, suítes, vagas, área) — nunca exibir 0 ou vazio
  const specs: string[] = [];
  if (property.bedrooms && property.bedrooms > 0) {
    specs.push(`${property.bedrooms} ${property.bedrooms === 1 ? 'quarto' : 'quartos'}`);
  }
  if (property.suites && property.suites > 0) {
    specs.push(`${property.suites} ${property.suites === 1 ? 'suíte' : 'suítes'}`);
  }
  if (property.parking && property.parking > 0) {
    specs.push(`${property.parking} ${property.parking === 1 ? 'vaga' : 'vagas'}`);
  }
  if (property.areaM2 && property.areaM2 > 0) {
    specs.push(formatAreaM2(property.areaM2));
  }

  const priceLabel = formatPropertyPrice(property.price, property.priceText);

  const aspectClass =
    variant === 'hero'
      ? 'aspect-[4/5] sm:aspect-[4/4]'
      : variant === 'compact'
      ? 'aspect-[4/5]'
      : 'aspect-[4/5]';

  const startHoverVideo = () => {
    if (!hoverVideoUrl) return;
    setHovered(true);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;
    vid.play()
      .then(() => {
        setVideoPlaying(true);
      })
      .catch(() => {
        setVideoPlaying(false);
      });
  };

  const stopHoverVideo = () => {
    if (!hoverVideoUrl) return;
    setHovered(false);
    setVideoPlaying(false);
    const vid = videoRef.current;
    if (!vid) return;
    vid.pause();
    if (vid.readyState >= 1) {
      vid.currentTime = 0;
    }
  };

  return (
    <motion.article
      whileHover={{ y: -5 }}
      transition={{ duration: 0.25, ease: LUXURY_EASE }}
      className="group flex flex-col bg-[#FBF9F4] border border-[#14202B]/10 rounded-2xl overflow-hidden shadow-[0_8px_24px_-16px_rgba(10,22,34,0.16)] hover:shadow-[0_24px_48px_-18px_rgba(10,22,34,0.28)] transition-shadow duration-300"
      onMouseEnter={startHoverVideo}
      onMouseLeave={stopHoverVideo}
      onFocus={startHoverVideo}
      onBlur={stopHoverVideo}
    >
      {/* Foto de capa preenchendo a parte superior sem faixa preta e sem cortar o imóvel; vídeo inicia ao passar o cursor */}
      <div className={`relative w-full ${aspectClass} overflow-hidden bg-[#EAE3D5]`}>
        <Link
          to={`/imoveis/${property.slug}`}
          aria-label={`Ver página completa de ${property.title}`}
          className="block w-full h-full relative"
        >
          {isWideImage && (
            <img
              src={coverImageUrl}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-70 pointer-events-none"
            />
          )}

          <img
            src={coverImageUrl}
            alt={coverMedia?.alt || `${property.title} — ${property.neighborhood}, Niterói`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth && img.naturalHeight) {
                setIsWideImage(img.naturalWidth / img.naturalHeight > 1.45);
              }
            }}
            className={`relative z-10 w-full h-full transition-opacity duration-500 ${
              isWideImage
                ? 'object-contain object-center'
                : 'object-cover object-[50%_25%] property-photo-zoom'
            } ${hovered && videoPlaying ? 'opacity-0' : 'opacity-100'}`}
          />

          {hoverVideoUrl && hovered && (
            <video
              ref={(el) => {
                videoRef.current = el;
                if (el) {
                  el.muted = true;
                  el.defaultMuted = true;
                }
              }}
              src={hoverVideoUrl}
              poster={coverImageUrl}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-hidden="true"
              onLoadedData={(e) => {
                const vid = e.currentTarget;
                vid.muted = true;
                vid.play().catch(() => {});
                setVideoPlaying(true);
              }}
              className={`pointer-events-none absolute inset-0 z-20 w-full h-full object-cover object-center transition-opacity duration-300 ${
                videoPlaying ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </Link>
      </div>

      {/* Informações abaixo da foto: título, bairro, preço em destaque e apenas dados existentes */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#6B7A83]">
            <span className="truncate font-medium">
              {property.neighborhood}
              {property.street && property.street !== property.neighborhood ? ` · ${property.street}` : ''}
            </span>
            <span className="shrink-0 uppercase tracking-[0.12em] text-[10px] text-[#6B7A83]">
              {property.type}
            </span>
          </div>

          <Link to={`/imoveis/${property.slug}`} className="block">
            <h3 className="font-serif-editorial text-xl text-[#14202B] leading-snug group-hover:text-[#0A1622]">
              {property.title}
            </h3>
            <div className="h-px w-full bg-[#C2A15C] gold-underline-grow mt-1.5" aria-hidden="true" />
          </Link>

          <p className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#0A1622] tabular-nums pt-0.5">
            {priceLabel}
          </p>

          {specs.length > 0 && (
            <p className="text-xs text-[#14202B]/80 tabular-nums font-medium">
              {specs.join(' · ')}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#14202B]/10 flex items-center justify-between gap-3 text-xs">
          {property.code ? (
            <span className="text-[11px] uppercase tracking-wider text-[#6B7A83] tabular-nums">
              Cód. {property.code}
            </span>
          ) : (
            <span className="text-[11px] text-[#6B7A83]">{property.city}/{property.state}</span>
          )}
          <Link
            to={`/imoveis/${property.slug}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] btn-luxury-navy whitespace-nowrap shrink-0"
          >
            <span>Ver imóvel</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#C2A15C]" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
