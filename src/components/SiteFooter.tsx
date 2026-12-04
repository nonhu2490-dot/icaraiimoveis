import React from 'react';
import { Link } from 'react-router-dom';
import { useSiteData } from '../context/SiteContext';
import { buildWhatsAppUrl, formatWhatsAppDisplay } from '../lib/whatsapp';
import { BrandLogo } from './BrandLogo';

export function SiteFooter() {
  const { settings } = useSiteData();
  const whatsappUrl = buildWhatsAppUrl(
    'Olá, estou procurando um imóvel em Niterói.',
    settings.whatsappNumber
  );

  return (
    <footer className="bg-[#0A1622] text-[#F4EFE6] border-t border-[#F4EFE6]/10">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-[#F4EFE6]/10">
          <div className="md:col-span-5 space-y-5">
            <BrandLogo variant="light" showLocation />
            <p className="font-serif-editorial text-xl sm:text-2xl text-[#F4EFE6]/90 leading-snug max-w-md">
              {settings.slogan}
            </p>
            <p className="text-sm text-[#F4EFE6]/65 leading-relaxed max-w-sm">
              Atendimento direto com {settings.brokerName} em Icaraí e na orla de Niterói.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="editorial-kicker text-[#C2A15C]">Navegação</p>
            <ul className="space-y-2.5 text-sm text-[#F4EFE6]/80">
              <li>
                <Link to="/imoveis" className="hover:text-[#F4EFE6] transition-colors">
                  Imóveis em Niterói
                </Link>
              </li>
              <li>
                <Link to="/bairros/icarai" className="hover:text-[#F4EFE6] transition-colors">
                  Icaraí e bairros
                </Link>
              </li>
              <li>
                <Link to="/a-corretora" className="hover:text-[#F4EFE6] transition-colors">
                  A corretora
                </Link>
              </li>
              <li>
                <Link to="/instagram" className="hover:text-[#F4EFE6] transition-colors">
                  Direto do @icarai.imoveis
                </Link>
              </li>
              <li>
                <Link to="/vender" className="hover:text-[#F4EFE6] transition-colors">
                  Quero vender meu imóvel
                </Link>
              </li>
              <li>
                <Link to="/contato" className="hover:text-[#F4EFE6] transition-colors">
                  Contato
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="editorial-kicker text-[#C2A15C]">Atendimento direto</p>
            <div className="space-y-2.5 text-sm text-[#F4EFE6]/80">
              <p>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F4EFE6] hover:text-[#C2A15C] transition-colors tabular-nums"
                >
                  WhatsApp: {formatWhatsAppDisplay(settings.whatsappNumber)}
                </a>
              </p>
              {settings.email && (
                <p>
                  <a
                    href={`mailto:${settings.email}`}
                    className="hover:text-[#F4EFE6] transition-colors"
                  >
                    {settings.email}
                  </a>
                </p>
              )}
              <p>
                <a
                  href="https://www.instagram.com/icarai.imoveis/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#F4EFE6] transition-colors"
                >
                  Instagram: {settings.instagramHandle}
                </a>
              </p>
              {settings.creci && <p className="text-xs text-[#F4EFE6]/60">CRECI: {settings.creci}</p>}
              {settings.officeAddress && (
                <p className="text-xs text-[#F4EFE6]/60">{settings.officeAddress}</p>
              )}
              {settings.businessHours && (
                <p className="text-xs text-[#F4EFE6]/60">{settings.businessHours}</p>
              )}
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F4EFE6]/55">
          <p>© {new Date().getFullYear()} {settings.brandName} — Niterói, RJ.</p>
          <div className="flex items-center gap-6">
            <Link to="/privacidade" className="hover:text-[#F4EFE6] transition-colors">
              Política de privacidade (LGPD)
            </Link>
            <Link to="/admin" className="hover:text-[#C2A15C] transition-colors">
              Área da corretora
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
