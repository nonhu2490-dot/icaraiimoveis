import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, Film, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { LeadForm } from '../components/LeadForm';
import {
  EditorialMarquee,
  LUXURY_EASE,
  RevealSection,
  StaggerCard,
  StaggerGrid,
} from '../components/MotionPrimitives';
import { PropertyCard } from '../components/PropertyCard';
import { ReelModal } from '../components/ReelModal';
import { useSiteData } from '../context/SiteContext';
import { buildWhatsAppUrl, formatPropertyPrice, formatWhatsAppDisplay } from '../lib/whatsapp';
import type { InstagramMediaItem } from '../types/domain';

export function HomePage() {
  const { properties, instagramMedia, neighborhoods, settings, pages } = useSiteData();
  const navigate = useNavigate();

  const [selectedNeighborhood, setSelectedNeighborhood] = useState('Todos');
  const [heroNeighborhood, setHeroNeighborhood] = useState('');
  const [heroBedrooms, setHeroBedrooms] = useState('');
  const [heroPrice, setHeroPrice] = useState('');
  const [reelModal, setReelModal] = useState<{
    title: string;
    url: string;
    caption?: string;
  } | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);

  const homePage = pages.find((p) => p.id === 'home');

  useEffect(() => {
    document.title = homePage?.seoTitle || 'Icaraí Imóveis — Imóveis em Niterói | @icarai.imoveis';
  }, [homePage]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroNeighborhood) params.set('bairro', heroNeighborhood);
    if (heroBedrooms) params.set('quartos', heroBedrooms);
    if (heroPrice) params.set('preco', heroPrice);
    navigate(`/imoveis${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const visibleProperties = properties.filter((p) =>
    selectedNeighborhood === 'Todos' ? true : p.neighborhood === selectedNeighborhood
  );
  const leadProperty = visibleProperties[0];
  const secondaryProperties = visibleProperties.slice(1, 5);
  const visibleInstagram = instagramMedia.filter((i) => !i.hidden).slice(0, 6);

  const allNeighborhoodNames = Array.from(
    new Set([
      ...neighborhoods.map((n) => n.name),
      ...properties.map((p) => p.neighborhood).filter(Boolean),
    ])
  );
  const neighborhoodFilters = [
    'Todos',
    ...Array.from(new Set(properties.map((p) => p.neighborhood).filter(Boolean))),
  ];

  const whatsappDirectUrl = buildWhatsAppUrl(
    'Olá, estou procurando um imóvel em Niterói.',
    settings.whatsappNumber
  );

  return (
    <div ref={rootRef} className="bg-[#F4EFE6] text-[#14202B]">
      {/* ATO 1 — HERO CINEMATOGRÁFICO COM MOTION */}
      <section className="relative min-h-[100dvh] w-full bg-[#0A1622] text-[#F4EFE6] overflow-hidden flex flex-col justify-end">
        <img
          src="/images/hero-orla-icarai.jpg"
          alt="Vista aérea da orla da Praia de Icaraí e da Baía de Guanabara ao entardecer"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center hero-ken-burns opacity-75"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0A1622] via-[#0A1622]/55 to-[#0A1622]/40"
        />
        <div aria-hidden="true" className="film-grain" />

        <div className="relative z-10 max-w-[1360px] mx-auto w-full px-5 sm:px-8 pt-28 pb-10 sm:pb-14">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05, ease: LUXURY_EASE }}
            className="editorial-kicker text-[#C2A15C] mb-4"
          >
            {settings.brandName} · Niterói, RJ
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: LUXURY_EASE }}
            className="font-serif-editorial text-[clamp(2.35rem,5.2vw,5.15rem)] leading-[1.06] tracking-[-0.015em] max-w-4xl"
          >
            Conectando pessoas aos endereços mais{' '}
            <em className="italic text-[#C2A15C] font-normal">desejados</em> de Niterói.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.22, ease: LUXURY_EASE }}
            className="mt-5 text-base sm:text-lg text-[#F4EFE6]/82 max-w-[58ch] leading-relaxed"
          >
            {homePage?.subheadline ||
              'Apartamentos e coberturas em Icaraí e na orla de Niterói, apresentados pessoalmente, imóvel a imóvel.'}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: LUXURY_EASE }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <Link
              to="/imoveis"
              className="inline-flex items-center gap-2 min-h-[48px] px-7 py-3 btn-luxury-gold text-xs font-semibold uppercase tracking-[0.14em]"
            >
              <span>Ver imóveis</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center min-h-[48px] px-7 py-3 btn-luxury-glass text-xs font-semibold uppercase tracking-[0.14em]"
            >
              Falar no WhatsApp
            </a>
          </motion.div>

          {/* Barra de busca glassmorphic arredondada */}
          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.38, ease: LUXURY_EASE }}
            onSubmit={handleHeroSearch}
            aria-label="Busca rápida de imóveis"
            className="mt-10 sm:mt-14 p-4 sm:p-5 rounded-2xl bg-[#0A1622]/78 backdrop-blur-md border border-[#F4EFE6]/16 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4">
              <label htmlFor="hero-bairro" className="block text-[11px] tracking-[0.14em] uppercase text-[#F4EFE6]/65 mb-1.5">
                Bairro
              </label>
              <select
                id="hero-bairro"
                value={heroNeighborhood}
                onChange={(e) => setHeroNeighborhood(e.target.value)}
                className="w-full h-11 px-4 bg-[#0A1622]/85 border border-[#F4EFE6]/20 text-[#F4EFE6] text-sm rounded-xl focus:border-[#C2A15C] focus:outline-none"
              >
                <option value="">Todos os bairros</option>
                {allNeighborhoodNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="hero-quartos" className="block text-[11px] tracking-[0.14em] uppercase text-[#F4EFE6]/65 mb-1.5">
                Quartos
              </label>
              <select
                id="hero-quartos"
                value={heroBedrooms}
                onChange={(e) => setHeroBedrooms(e.target.value)}
                className="w-full h-11 px-4 bg-[#0A1622]/85 border border-[#F4EFE6]/20 text-[#F4EFE6] text-sm rounded-xl focus:border-[#C2A15C] focus:outline-none"
              >
                <option value="">Qualquer</option>
                <option value="2">2+ quartos</option>
                <option value="3">3+ quartos</option>
                <option value="4">4+ quartos</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="hero-preco" className="block text-[11px] tracking-[0.14em] uppercase text-[#F4EFE6]/65 mb-1.5">
                Faixa de valor
              </label>
              <select
                id="hero-preco"
                value={heroPrice}
                onChange={(e) => setHeroPrice(e.target.value)}
                className="w-full h-11 px-4 bg-[#0A1622]/85 border border-[#F4EFE6]/20 text-[#F4EFE6] text-sm rounded-xl focus:border-[#C2A15C] focus:outline-none"
              >
                <option value="">Qualquer valor</option>
                <option value="ate-2m">Até R$ 2.000.000</option>
                <option value="2m-4m">R$ 2M a R$ 4M</option>
                <option value="acima-4m">Acima de R$ 4M</option>
              </select>
            </div>

            <div className="sm:col-span-2 flex items-center gap-3">
              <button
                type="submit"
                className="w-full h-11 inline-flex items-center justify-center gap-2 px-5 btn-luxury-gold text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Buscar</span>
              </button>
            </div>
          </motion.form>

          <div className="hidden sm:flex items-center gap-2 mt-6 text-[11px] tracking-[0.18em] uppercase text-[#F4EFE6]/50">
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Role para ver os imóveis</span>
          </div>
        </div>
      </section>

      {/* Faixa contínua de bairros */}
      <EditorialMarquee />

      {/* ATO 2 — 01 · IMÓVEIS EM CENA */}
      <section className="py-20 sm:py-28 px-5 sm:px-8 max-w-[1360px] mx-auto">
        <RevealSection className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#14202B]/12">
          <div>
            <p className="editorial-kicker text-[#6B7A83] mb-2">01 — Imóveis em cena</p>
            <h2 className="font-serif-editorial text-[clamp(2rem,3.6vw,3.3rem)] leading-[1.12] max-w-2xl">
              Seleção direta do catálogo de <em className="italic font-normal">@icarai.imoveis</em>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {neighborhoodFilters.map((b) => {
              const active = selectedNeighborhood === b;
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSelectedNeighborhood(b)}
                  className={`relative px-4 py-2 text-xs font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'text-[#F4EFE6]'
                      : 'text-[#6B7A83] hover:text-[#14202B] bg-[#FBF9F4] border border-[#14202B]/12'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="homeNeighborhoodActive"
                      transition={{ duration: 0.3, ease: LUXURY_EASE }}
                      className="absolute inset-0 bg-[#0A1622] rounded-full shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{b}</span>
                </button>
              );
            })}
          </div>
        </RevealSection>

        {leadProperty ? (
          <div className="mt-12 space-y-14">
            {/* Asymmetric Lead Property */}
            <RevealSection className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-7">
                <PropertyCard property={leadProperty} variant="hero" />
              </div>

              <div className="lg:col-span-5 lg:pt-4 space-y-5 bg-[#FBF9F4] border border-[#14202B]/10 rounded-2xl p-6 sm:p-8 shadow-[0_12px_32px_-20px_rgba(10,22,34,0.2)]">
                <p className="editorial-kicker text-[#6B7A83]">Destaque em cartaz</p>
                <h3 className="font-serif-editorial text-2xl text-[#0A1622] leading-snug">
                  {leadProperty.title}
                </h3>
                <p className="text-base text-[#14202B]/85 leading-relaxed">
                  {leadProperty.descriptionOriginal}
                </p>
                <div className="pt-4 border-t border-[#14202B]/12 grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="block text-[#6B7A83] uppercase tracking-wider mb-1">Valor</span>
                    <span className="font-semibold text-[#0A1622] text-base tabular-nums">
                      {formatPropertyPrice(leadProperty.price, leadProperty.priceText)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#6B7A83] uppercase tracking-wider mb-1">Bairro</span>
                    <span className="font-medium text-[#14202B]">{leadProperty.neighborhood}</span>
                  </div>
                  <div>
                    <span className="block text-[#6B7A83] uppercase tracking-wider mb-1">Status</span>
                    <span className="font-medium text-[#14202B]">{leadProperty.status}</span>
                  </div>
                  {leadProperty.code && (
                    <div>
                      <span className="block text-[#6B7A83] uppercase tracking-wider mb-1">Código</span>
                      <span className="font-medium text-[#14202B] uppercase">{leadProperty.code}</span>
                    </div>
                  )}
                </div>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <Link
                    to={`/imoveis/${leadProperty.slug}`}
                    className="inline-flex items-center justify-center min-h-[46px] px-6 py-2.5 btn-luxury-navy text-xs font-semibold uppercase tracking-[0.12em]"
                  >
                    Ver ficha completa
                  </Link>
                  <a
                    href={buildWhatsAppUrl(
                      `Olá Luzanira, vi o imóvel "${leadProperty.title}" no site (${leadProperty.instagramUrl}) e gostaria de saber mais.`,
                      settings.whatsappNumber
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center min-h-[46px] px-6 py-2.5 btn-luxury-outline text-xs font-semibold uppercase tracking-[0.12em]"
                  >
                    Agendar visita
                  </a>
                </div>
              </div>
            </RevealSection>

            {/* Asymmetric editorial secondary grid */}
            {secondaryProperties.length > 0 && (
              <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12 pt-8 border-t border-[#14202B]/10">
                {secondaryProperties.map((prop) => (
                  <StaggerCard key={prop.id}>
                    <PropertyCard property={prop} variant="editorial" />
                  </StaggerCard>
                ))}
              </StaggerGrid>
            )}

            <div className="pt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#14202B]/12">
              <p className="text-sm text-[#6B7A83] tabular-nums">
                Exibindo {Math.min(visibleProperties.length, 5)} de {properties.length} imóveis publicados
              </p>
              <Link
                to="/imoveis"
                className="inline-flex items-center gap-2 px-6 py-3 btn-luxury-navy text-xs font-semibold uppercase tracking-[0.12em]"
              >
                <span>Explorar todos os imóveis</span>
                <ArrowRight className="w-4 h-4 text-[#C2A15C]" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="py-12 text-center text-[#6B7A83]">
            Nenhum imóvel neste filtro no momento.
          </div>
        )}
      </section>

      {/* ATO 3 — 02 · ICARAÍ, O BAIRRO */}
      <section className="bg-[#FBF9F4] py-20 sm:py-28 border-y border-[#14202B]/10">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
          <RevealSection className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 space-y-6">
              <p className="editorial-kicker text-[#6B7A83]">02 — Icaraí e Niterói</p>
              <h2 className="font-serif-editorial text-[clamp(2rem,3.4vw,3.2rem)] leading-[1.12]">
                A luz da Praia de Icaraí e a vida a poucos metros da orla
              </h2>
              <p className="text-base text-[#14202B]/80 leading-relaxed max-w-[60ch]">
                Entre o calçadão voltado para o Pão de Açúcar, os jardins do Campo de São Bento e o comércio da Rua Coronel Moreira César, Icaraí organiza o ritmo de Niterói. A atuação da Icaraí Imóveis acompanha esse eixo até Jardim Icaraí, Ingá, São Francisco, Charitas e Piratininga.
              </p>

              <div className="pt-4 border-t border-[#14202B]/12">
                <p className="editorial-kicker text-[#6B7A83] mb-3">Pontos de referência reais</p>
                <ul className="space-y-2.5 text-sm text-[#14202B]/85">
                  <li className="flex items-center justify-between py-1.5 border-b border-[#14202B]/8">
                    <span>Praia de Icaraí e calçadão</span>
                    <span className="text-xs text-[#6B7A83]">Orla · Icaraí</span>
                  </li>
                  <li className="flex items-center justify-between py-1.5 border-b border-[#14202B]/8">
                    <span>Campo de São Bento</span>
                    <span className="text-xs text-[#6B7A83]">Parque · Icaraí / Jardim Icaraí</span>
                  </li>
                  <li className="flex items-center justify-between py-1.5 border-b border-[#14202B]/8">
                    <span>Rua Coronel Moreira César</span>
                    <span className="text-xs text-[#6B7A83]">Comércio e serviços · Icaraí</span>
                  </li>
                  <li className="flex items-center justify-between py-1.5 border-b border-[#14202B]/8">
                    <span>MAC — Museu de Arte Contemporânea</span>
                    <span className="text-xs text-[#6B7A83]">Boa Viagem / Ingá</span>
                  </li>
                </ul>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                {neighborhoods.map((n) => (
                  <Link
                    key={n.slug}
                    to={`/bairros/${n.slug}`}
                    className="px-4 py-2 text-xs font-medium btn-luxury-outline"
                  >
                    {n.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-5">
              <figure className="sm:col-span-7 space-y-2 group">
                <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#14202B]/12 shadow-md">
                  <img
                    src="/images/bairro/icarai-arquitetura.jpg"
                    alt="Rua residencial arborizada em Icaraí, Niterói"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover property-photo-zoom"
                  />
                </div>
                <figcaption className="text-xs text-[#6B7A83] italic">
                  Fig. 01 — Atmosfera residencial das ruas arborizadas de Icaraí.
                </figcaption>
              </figure>

              <figure className="sm:col-span-5 space-y-2 group">
                <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-[#14202B]/12 shadow-md">
                  <img
                    src="/images/bairro/campo-sao-bento.jpg"
                    alt="Vista aérea do lago do Campo de São Bento em Icaraí"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover property-photo-zoom"
                  />
                </div>
                <figcaption className="text-xs text-[#6B7A83] italic">
                  Fig. 02 — Campo de São Bento, no coração de Icaraí.
                </figcaption>
              </figure>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* ATO 4 — 03 · A CORRETORA */}
      <section className="relative bg-[#0A1622] text-[#F4EFE6] py-20 sm:py-28 overflow-hidden">
        <div aria-hidden="true" className="film-grain" />
        <div className="relative z-10 max-w-[1360px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <RevealSection className="lg:col-span-5">
            <figure className="space-y-3 group">
              <div className="aspect-[4/5] max-w-md overflow-hidden rounded-2xl border border-[#C2A15C]/25 bg-[#10222F] shadow-[0_28px_60px_-24px_rgba(0,0,0,0.8)]">
                <img
                  src="/images/bairro/entardecer-baia.jpg"
                  alt="Entardecer na Baía de Guanabara com o Pão de Açúcar ao fundo"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover property-photo-zoom"
                />
              </div>
              <figcaption className="text-xs text-[#F4EFE6]/60">
                Orla de Niterói ao pôr do sol — cenário dos imóveis apresentados por {settings.brokerName}.
              </figcaption>
            </figure>
          </RevealSection>

          <RevealSection delay={0.1} className="lg:col-span-7 space-y-6">
            <p className="editorial-kicker text-[#C2A15C]">03 — A corretora</p>
            <h2 className="font-serif-editorial text-[clamp(2rem,3.6vw,3.4rem)] leading-[1.12]">
              Quem apresenta os imóveis é quem recebe você na visita.
            </h2>
            <p className="font-serif-editorial italic text-2xl text-[#C2A15C]">
              “Será um prazer atendê-lo.”
            </p>
            <p className="text-base text-[#F4EFE6]/80 leading-relaxed max-w-[60ch]">
              À frente da Icaraí Imóveis, {settings.brokerName} conduz pessoalmente a apresentação dos apartamentos, casas e coberturas e atende diretamente cada cliente interessado em conhecer e visitar os endereços em Niterói.
            </p>
            <p className="text-xs text-[#F4EFE6]/55 leading-relaxed max-w-[60ch]">
              São 25 anos de atuação no mercado de alto padrão de Niterói.
            </p>

            <div className="pt-4 flex flex-wrap items-center gap-4">
              <a
                href={buildWhatsAppUrl(
                  'Olá Luzanira, gostaria de conversar sobre imóveis em Niterói.',
                  settings.whatsappNumber
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center min-h-[48px] px-7 py-3 btn-luxury-gold text-xs font-semibold uppercase tracking-[0.14em]"
              >
                Falar com Luzanira no WhatsApp
              </a>
              <Link
                to="/a-corretora"
                className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 btn-luxury-glass text-xs font-semibold uppercase tracking-[0.14em]"
              >
                <span>Conhecer a atuação</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#C2A15C]" aria-hidden="true" />
              </Link>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* ATO 5 — 04 · DIRETO DO INSTAGRAM */}
      <section className="py-20 sm:py-28 px-5 sm:px-8 max-w-[1360px] mx-auto">
        <RevealSection className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#14202B]/12">
          <div>
            <p className="editorial-kicker text-[#6B7A83] mb-2">04 — Publicações reais</p>
            <h2 className="font-serif-editorial text-[clamp(2rem,3.4vw,3.1rem)] leading-[1.12]">
              Direto do {settings.instagramHandle}
            </h2>
          </div>
          <Link
            to="/instagram"
            className="inline-flex items-center gap-2 px-5 py-2.5 btn-luxury-outline text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
          >
            <span>Ver todas as publicações</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </RevealSection>

        <StaggerGrid className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleInstagram.map((item: InstagramMediaItem) => (
            <StaggerCard key={item.id}>
              <article className="h-full border border-[#14202B]/10 bg-[#FBF9F4] rounded-2xl p-6 flex flex-col justify-between gap-5 hover:shadow-[0_18px_38px_-18px_rgba(10,22,34,0.22)] hover:-translate-y-1 transition-all duration-300">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] tracking-[0.14em] uppercase text-[#6B7A83]">
                    <span>
                      {item.mediaType === 'REEL' ? 'Reel' : 'Publicação'} · {item.neighborhood}
                    </span>
                    <span>{settings.instagramHandle}</span>
                  </div>
                  <p className="text-sm text-[#14202B]/85 leading-relaxed line-clamp-4">
                    {item.caption}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#14202B]/10 flex items-center justify-between gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setReelModal({
                        title: `${item.neighborhood} — @icarai.imoveis`,
                        url: item.permalink,
                        caption: item.caption,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 btn-luxury-navy text-[11px] font-medium cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5 text-[#C2A15C]" aria-hidden="true" />
                    <span>Assistir Reel</span>
                  </button>
                  <a
                    href={item.permalink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3.5 py-2 btn-luxury-outline text-[11px] font-medium"
                  >
                    <span>Abrir post</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            </StaggerCard>
          ))}
        </StaggerGrid>
      </section>

      {/* ATO 6 — 05 · COMO FUNCIONA COMPRAR COM ELA */}
      <section className="bg-[#FBF9F4] py-20 sm:py-24 border-y border-[#14202B]/10">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
          <RevealSection className="max-w-2xl mb-12">
            <p className="editorial-kicker text-[#6B7A83] mb-2">05 — Atendimento passo a passo</p>
            <h2 className="font-serif-editorial text-[clamp(1.9rem,3.2vw,2.9rem)] leading-[1.15]">
              Como funciona comprar ou visitar um imóvel
            </h2>
          </RevealSection>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StaggerCard>
              <div className="h-full p-7 rounded-2xl bg-[#F4EFE6]/65 border border-[#14202B]/10 space-y-3 hover:border-[#C2A15C]/70 transition-colors">
                <p className="font-serif-editorial text-3xl text-[#C2A15C]">01.</p>
                <h3 className="font-serif-editorial text-xl text-[#14202B]">
                  Você conta o que procura no WhatsApp
                </h3>
                <p className="text-sm text-[#6B7A83] leading-relaxed">
                  Bairro, metragem, número de quartos ou um endereço que chamou sua atenção. Luzanira confirma disponibilidade e detalhes atualizados.
                </p>
              </div>
            </StaggerCard>
            <StaggerCard>
              <div className="h-full p-7 rounded-2xl bg-[#F4EFE6]/65 border border-[#14202B]/10 space-y-3 hover:border-[#C2A15C]/70 transition-colors">
                <p className="font-serif-editorial text-3xl text-[#C2A15C]">02.</p>
                <h3 className="font-serif-editorial text-xl text-[#14202B]">
                  Visita acompanhada ao imóvel
                </h3>
                <p className="text-sm text-[#6B7A83] leading-relaxed">
                  Horário combinado diretamente com a corretora para conhecer a planta, iluminação, vista e condomínio pessoalmente.
                </p>
              </div>
            </StaggerCard>
            <StaggerCard>
              <div className="h-full p-7 rounded-2xl bg-[#F4EFE6]/65 border border-[#14202B]/10 space-y-3 hover:border-[#C2A15C]/70 transition-colors">
                <p className="font-serif-editorial text-3xl text-[#C2A15C]">03.</p>
                <h3 className="font-serif-editorial text-xl text-[#14202B]">
                  Proposta e documentação até a escritura
                </h3>
                <p className="text-sm text-[#6B7A83] leading-relaxed">
                  Negociação transparente entre comprador e proprietário, com acompanhamento próximo das etapas documentais até a escritura.
                </p>
              </div>
            </StaggerCard>
          </StaggerGrid>

          <div className="mt-12 pt-8 border-t border-[#14202B]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-[#6B7A83]">
              Tem um apartamento ou casa em Niterói para venda?
            </p>
            <Link
              to="/vender"
              className="inline-flex items-center gap-2 px-6 py-3 btn-luxury-outline text-xs font-semibold uppercase tracking-wider"
            >
              <span>Quero anunciar meu imóvel com a Luzanira</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ATO 7 — FECHAMENTO & CAPTAÇÃO DE CONTATO */}
      <section className="relative bg-[#0A1622] text-[#F4EFE6] py-20 sm:py-28 overflow-hidden">
        <div aria-hidden="true" className="film-grain" />
        <div className="relative z-10 max-w-[1360px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <RevealSection className="lg:col-span-5 space-y-6">
            <p className="editorial-kicker text-[#C2A15C]">06 — Contato</p>
            <h2 className="font-serif-editorial text-[clamp(2rem,3.4vw,3.1rem)] leading-[1.12]">
              {settings.slogan}
            </h2>
            <div className="space-y-3 pt-2 text-sm text-[#F4EFE6]/80">
              <p>
                <span className="block text-[11px] uppercase tracking-wider text-[#F4EFE6]/50 mb-0.5">
                  WhatsApp oficial
                </span>
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lg font-medium text-[#C2A15C] hover:underline tabular-nums"
                >
                  {formatWhatsAppDisplay(settings.whatsappNumber)}
                </a>
              </p>
              {settings.email && (
                <p>
                  <span className="block text-[11px] uppercase tracking-wider text-[#F4EFE6]/50 mb-0.5">
                    E-mail
                  </span>
                  <a href={`mailto:${settings.email}`} className="hover:text-[#C2A15C]">
                    {settings.email}
                  </a>
                </p>
              )}
              <p>
                <span className="block text-[11px] uppercase tracking-wider text-[#F4EFE6]/50 mb-0.5">
                  Instagram oficial
                </span>
                <a
                  href="https://www.instagram.com/icarai.imoveis/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#C2A15C]"
                >
                  {settings.instagramHandle}
                </a>
              </p>
              {settings.businessHours && (
                <p>
                  <span className="block text-[11px] uppercase tracking-wider text-[#F4EFE6]/50 mb-0.5">
                    Horário de atendimento
                  </span>
                  <span>{settings.businessHours}</span>
                </p>
              )}
            </div>
          </RevealSection>

          <RevealSection delay={0.1} className="lg:col-span-7">
            <div className="p-6 sm:p-8 border border-[#F4EFE6]/14 bg-[#10222F]/65 backdrop-blur-md rounded-2xl shadow-2xl">
              <p className="editorial-kicker text-[#C2A15C] mb-2">Enviar mensagem</p>
              <h3 className="font-serif-editorial text-2xl mb-6">
                Fale diretamente com a corretora
              </h3>
              <LeadForm interestType="contato" darkSurface />
            </div>
          </RevealSection>
        </div>
      </section>

      {reelModal && (
        <ReelModal
          title={reelModal.title}
          instagramUrl={reelModal.url}
          caption={reelModal.caption}
          onClose={() => setReelModal(null)}
        />
      )}
    </div>
  );
}
