import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useSiteData } from '../context/SiteContext';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import { BrandLogo } from './BrandLogo';
import { LUXURY_EASE } from './MotionPrimitives';

const NAV_ITEMS = [
  { label: 'Início', to: '/' },
  { label: 'Imóveis', to: '/imoveis' },
  { label: 'Bairros', to: '/bairros/icarai' },
  { label: 'A Corretora', to: '/a-corretora' },
  { label: 'Instagram', to: '/instagram' },
  { label: 'Contato', to: '/contato' },
];

export function SiteHeader() {
  const { settings } = useSiteData();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 60);
      if (y > 240 && y > lastY + 8) {
        setHidden(true);
      } else if (y < lastY - 6 || y < 120) {
        setHidden(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const whatsappHref = buildWhatsAppUrl(
    'Olá, estou procurando um imóvel em Niterói.',
    settings.whatsappNumber
  );

  const solidHeader = !isHome || scrolled || mobileOpen;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        hidden && !mobileOpen ? '-translate-y-full' : 'translate-y-0'
      } ${
        solidHeader
          ? 'bg-[#0A1622]/92 backdrop-blur-md border-b border-[#F4EFE6]/10'
          : 'bg-gradient-to-b from-[#0A1622]/75 to-transparent'
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link to="/" className="whitespace-nowrap shrink-0 py-1">
          <BrandLogo variant="light" />
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Navegação principal"
          className="hidden lg:flex items-center gap-7 text-[13px] tracking-[0.04em] font-medium text-[#F4EFE6]/85"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to.split('/').slice(0, 2).join('/'));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#F4EFE6] ${
                  active ? 'text-[#F4EFE6]' : ''
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="headerNavActive"
                    transition={{ duration: 0.35, ease: LUXURY_EASE }}
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#C2A15C] rounded-full"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center justify-center px-5 py-2 text-[13px] font-medium btn-luxury-glass whitespace-nowrap shrink-0 min-h-[40px]"
          >
            WhatsApp
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-[#F4EFE6] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#0A1622] border-t border-[#F4EFE6]/10 px-6 py-6">
          <nav aria-label="Menu móvel" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="py-3 text-base font-medium text-[#F4EFE6]/90 border-b border-[#F4EFE6]/10 hover:text-[#C2A15C] transition-colors"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/vender"
              className="py-3 text-base font-medium text-[#F4EFE6]/90 border-b border-[#F4EFE6]/10 hover:text-[#C2A15C] transition-colors"
            >
              Anunciar meu imóvel
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center justify-center w-full py-3.5 text-sm font-semibold btn-luxury-gold"
            >
              Falar com Luzanira no WhatsApp
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
