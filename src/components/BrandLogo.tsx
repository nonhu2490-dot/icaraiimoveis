import React, { useState } from 'react';

const LOCAL_LOGO_SRC = '/images/logo-icarai-imoveis.png';
const FALLBACK_LOGO_SRC =
  'https://i.postimg.cc/T5pfjkDc/Logo-circular-premium-Icarai-Imoveis.png';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  showLocation?: boolean;
  className?: string;
}

export function BrandLogo({
  variant = 'light',
  showLocation = false,
  className = '',
}: BrandLogoProps) {
  const [logoSrc, setLogoSrc] = useState(LOCAL_LOGO_SRC);
  const textColor = variant === 'light' ? 'text-[#F4EFE6]' : 'text-[#0A1622]';
  const subColor = variant === 'light' ? 'text-[#C2A15C]' : 'text-[#6B7A83]';

  const handleImgError = () => {
    if (logoSrc !== FALLBACK_LOGO_SRC) {
      setLogoSrc(FALLBACK_LOGO_SRC);
    }
  };

  if (!showLocation) {
    return (
      <span className={`inline-flex items-center gap-2.5 sm:gap-3 select-none shrink-0 ${className}`}>
        <img
          src={logoSrc}
          onError={handleImgError}
          alt="Logo circular Icaraí Imóveis"
          width={44}
          height={44}
          className="w-9 h-9 sm:w-11 sm:h-11 rounded-full object-contain shrink-0 ring-1 ring-[#C2A15C]/25 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
        />
        <span
          className={`font-serif-editorial tracking-[0.18em] uppercase text-sm sm:text-base font-medium whitespace-nowrap shrink-0 ${textColor}`}
        >
          Icaraí Imóveis
        </span>
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-3.5 sm:gap-4 select-none ${className}`}>
      <img
        src={logoSrc}
        onError={handleImgError}
        alt="Logo circular Icaraí Imóveis"
        width={56}
        height={56}
        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-contain shrink-0 ring-1 ring-[#C2A15C]/30 drop-shadow-[0_4px_14px_rgba(0,0,0,0.5)]"
      />
      <div className="inline-flex flex-col items-start">
        <span
          className={`font-serif-editorial tracking-[0.22em] uppercase text-base sm:text-lg font-medium whitespace-nowrap ${textColor}`}
        >
          Icaraí Imóveis
        </span>
        <span className="w-full h-px bg-[#C2A15C]/60 my-1.5" aria-hidden="true" />
        <span className={`text-[10px] tracking-[0.28em] uppercase font-semibold ${subColor}`}>
          Niterói · RJ
        </span>
      </div>
    </div>
  );
}
