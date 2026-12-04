import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteData } from '../context/SiteContext';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import { InstagramOfficialIcon, WhatsAppOfficialIcon } from './SocialIcons';

export function FloatingWhatsApp() {
  const { settings } = useSiteData();
  const location = useLocation();
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const footer = document.querySelector('footer');
    if (!footer) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setFooterVisible(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, [location.pathname]);

  // Hide on admin
  if (location.pathname.startsWith('/admin')) return null;

  const isPropertyPage = location.pathname.startsWith('/imoveis/');
  const whatsappHref = buildWhatsAppUrl(
    'Olá Luzanira, estou no site da Icaraí Imóveis e gostaria de atendimento.',
    settings.whatsappNumber
  );
  const instagramHref = 'https://www.instagram.com/icarai.imoveis/';

  return (
    <div
      aria-label="Redes sociais e atendimento oficial"
      className={`fixed z-30 right-4 sm:right-5 ${
        isPropertyPage ? 'bottom-20 md:bottom-5' : 'bottom-5'
      } flex flex-col items-end gap-3 transition-all duration-300 ${
        footerVisible ? 'opacity-0 pointer-events-none translate-y-3' : 'opacity-100 translate-y-0'
      }`}
    >
      {/* Botão flutuante oficial Instagram */}
      <a
        href={instagramHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Instagram oficial @icarai.imoveis"
        title="Instagram @icarai.imoveis"
        className="group relative inline-flex items-center justify-center w-12 h-12 rounded-full text-white shadow-lg hover:scale-105 active:scale-95 transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-[#C2A15C]"
        style={{
          background:
            'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)',
        }}
      >
        <InstagramOfficialIcon className="w-6 h-6" />
        <span className="pointer-events-none hidden md:block absolute right-14 px-2.5 py-1 rounded-sm bg-[#0A1622] text-[#F4EFE6] text-[11px] font-medium whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shadow-md">
          Instagram {settings.instagramHandle}
        </span>
      </a>

      {/* Botão flutuante oficial WhatsApp */}
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp oficial de Luzanira Campos"
        title="Falar no WhatsApp"
        className="group relative inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#25D366] text-white shadow-lg hover:bg-[#1ebe5d] hover:scale-105 active:scale-95 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#C2A15C]"
      >
        <WhatsAppOfficialIcon className="w-7 h-7" />
        <span className="pointer-events-none hidden md:block absolute right-14 px-2.5 py-1 rounded-sm bg-[#0A1622] text-[#F4EFE6] text-[11px] font-medium whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shadow-md">
          WhatsApp Luzanira
        </span>
      </a>
    </div>
  );
}
