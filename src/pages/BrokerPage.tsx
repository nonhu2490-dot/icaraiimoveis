import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, MessageCircle } from 'lucide-react';
import { RevealSection, StaggerCard, StaggerGrid } from '../components/MotionPrimitives';
import { useSiteData } from '../context/SiteContext';
import { buildWhatsAppUrl, formatWhatsAppDisplay } from '../lib/whatsapp';

export function BrokerPage() {
  const { settings, pages, properties } = useSiteData();
  const brokerPage = pages.find((p) => p.id === 'corretora');

  useEffect(() => {
    document.title = brokerPage?.seoTitle || 'Luzanira Campos — Icaraí Imóveis Niterói';
  }, [brokerPage]);

  const featuredBuildings = properties
    .filter((p) => p.building)
    .map((p) => ({ name: p.building, street: p.street, slug: p.slug }));

  return (
    <div className="pt-24 sm:pt-32 pb-24 px-5 sm:px-8 max-w-[1360px] mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start pb-16 border-b border-[#14202B]/12">
        <RevealSection className="lg:col-span-6 space-y-6">
          <p className="editorial-kicker text-[#6B7A83]">A corretora · {settings.instagramHandle}</p>
          <h1 className="font-serif-editorial text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.1]">
            {settings.brokerName}
          </h1>
          <p className="font-serif-editorial italic text-2xl text-[#C2A15C]">
            “Será um prazer atendê-lo. Venha fazer uma visita.”
          </p>
          <p className="text-base text-[#14202B]/85 leading-relaxed max-w-[62ch]">
            {brokerPage?.body ||
              'Luzanira Campos é o rosto e a voz da Icaraí Imóveis nas apresentações em vídeo do @icarai.imoveis. Ela mesma grava os tours dos apartamentos e coberturas, detalha os ambientes e recebe pessoalmente os clientes em Niterói.'}
          </p>
          <p className="text-sm text-[#6B7A83] leading-relaxed max-w-[60ch]">
            Segundo as publicações do perfil oficial @icarai.imoveis, são 25 anos de atuação no mercado de alto padrão de Niterói.
          </p>

          {settings.creci && (
            <p className="text-xs font-medium text-[#14202B]">CRECI: {settings.creci}</p>
          )}

          <div className="pt-3 flex flex-wrap items-center gap-4">
            <a
              href={buildWhatsAppUrl(
                'Olá Luzanira, vi sua página no site da Icaraí Imóveis e gostaria de falar sobre um imóvel em Niterói.',
                settings.whatsappNumber
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] btn-luxury-navy"
            >
              <MessageCircle className="w-4 h-4 text-[#C2A15C]" aria-hidden="true" />
              <span>WhatsApp: {formatWhatsAppDisplay(settings.whatsappNumber)}</span>
            </a>
            <a
              href="https://www.instagram.com/icarai.imoveis/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] btn-luxury-outline"
            >
              <span>Ver perfil @icarai.imoveis</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </RevealSection>

        <RevealSection delay={0.1} className="lg:col-span-6 space-y-3">
          <figure className="space-y-3">
            <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#14202B]/12 bg-[#0A1622] shadow-[0_20px_50px_-24px_rgba(10,22,34,0.28)]">
              <img
                src="/images/bairro/praia-icarai-aereo.jpg"
                alt="Orla da Praia de Icaraí em Niterói"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-[#6B7A83] italic">
              Orla da Praia de Icaraí — região central dos tours apresentados no @icarai.imoveis.
            </figcaption>
          </figure>
        </RevealSection>
      </div>

      {/* Edifícios apresentados nas publicações */}
      <section className="pt-14">
        <RevealSection className="mb-8">
          <p className="editorial-kicker text-[#6B7A83] mb-2">Presença na orla e no miolo de Icaraí</p>
          <h2 className="font-serif-editorial text-2xl sm:text-3xl">
            Edifícios e endereços apresentados por ela
          </h2>
        </RevealSection>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredBuildings.map((b) => (
            <StaggerCard key={b.slug}>
              <Link
                to={`/imoveis/${b.slug}`}
                className="group p-6 border border-[#14202B]/12 bg-[#FBF9F4] rounded-2xl hover:border-[#C2A15C] hover:shadow-[0_18px_40px_-20px_rgba(10,22,34,0.22)] transition-all duration-300 flex flex-col justify-between gap-4 h-full"
              >
                <div>
                  <h3 className="font-serif-editorial text-xl text-[#14202B] group-hover:text-[#0A1622]">
                    {b.name}
                  </h3>
                  {b.street && <p className="text-xs text-[#6B7A83] mt-1">{b.street}</p>}
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-[#0A1622] group-hover:text-[#C2A15C] transition-colors">
                  <span>Ver imóvel</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </Link>
            </StaggerCard>
          ))}
        </StaggerGrid>
      </section>
    </div>
  );
}
