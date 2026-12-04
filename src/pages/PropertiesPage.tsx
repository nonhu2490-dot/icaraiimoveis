import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { motion } from 'motion/react';
import { LUXURY_EASE, RevealSection } from '../components/MotionPrimitives';
import { PropertyCard } from '../components/PropertyCard';
import { useSiteData } from '../context/SiteContext';
import { buildWhatsAppUrl } from '../lib/whatsapp';

const PAGE_SIZE = 24;

export function PropertiesPage() {
  const { properties, neighborhoods, settings } = useSiteData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [neighborhood, setNeighborhood] = useState(searchParams.get('bairro') || '');
  const [propType, setPropType] = useState(searchParams.get('tipo') || '');
  const [minBedrooms, setMinBedrooms] = useState(searchParams.get('quartos') || '');
  const [priceRange, setPriceRange] = useState(searchParams.get('preco') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('ordem') || 'recentes');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    document.title = 'Imóveis em Niterói | Icaraí Imóveis (@icarai.imoveis)';
  }, []);

  // Sync filters to URL query params for shareable URLs
  useEffect(() => {
    const next = new URLSearchParams();
    if (queryText.trim()) next.set('q', queryText.trim());
    if (neighborhood) next.set('bairro', neighborhood);
    if (propType) next.set('tipo', propType);
    if (minBedrooms) next.set('quartos', minBedrooms);
    if (priceRange) next.set('preco', priceRange);
    if (sortBy !== 'recentes') next.set('ordem', sortBy);
    setSearchParams(next, { replace: true });
  }, [queryText, neighborhood, propType, minBedrooms, priceRange, sortBy, setSearchParams]);

  const availableNeighborhoods = useMemo(() => {
    const set = new Set<string>();
    neighborhoods.forEach((n) => set.add(n.name));
    properties.forEach((p) => {
      if (p.neighborhood) set.add(p.neighborhood);
    });
    return Array.from(set);
  }, [neighborhoods, properties]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const minBed = minBedrooms ? Number(minBedrooms) : 0;

    const result = properties.filter((p) => {
      if (q) {
        const hay = `${p.title} ${p.building} ${p.street} ${p.neighborhood} ${p.code || ''} ${p.descriptionOriginal}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (neighborhood && p.neighborhood.toLowerCase() !== neighborhood.toLowerCase()) {
        return false;
      }
      if (propType && p.type !== propType) {
        return false;
      }
      if (minBed > 0 && (p.bedrooms ?? 0) < minBed) {
        return false;
      }
      if (priceRange) {
        if (p.price === null) return false;
        if (priceRange === 'ate-2m' && p.price > 2_000_000) return false;
        if (priceRange === '2m-4m' && (p.price < 2_000_000 || p.price > 4_000_000)) return false;
        if (priceRange === 'acima-4m' && p.price <= 4_000_000) return false;
      }
      return true;
    });

    if (sortBy === 'menor-preco') {
      return [...result].sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
    }
    if (sortBy === 'maior-area') {
      return [...result].sort((a, b) => (b.areaM2 ?? 0) - (a.areaM2 ?? 0));
    }
    return [...result].sort((a, b) => a.order - b.order);
  }, [properties, queryText, neighborhood, propType, minBedrooms, priceRange, sortBy]);

  const clearFilters = () => {
    setQueryText('');
    setNeighborhood('');
    setPropType('');
    setMinBedrooms('');
    setPriceRange('');
    setSortBy('recentes');
    setVisibleCount(PAGE_SIZE);
  };

  const shown = filtered.slice(0, visibleCount);

  const filterControls = (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
      <div className="lg:col-span-2">
        <label htmlFor="filter-q" className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
          Busca (rua, edifício, bairro, código)
        </label>
        <input
          id="filter-q"
          type="text"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Ex.: Strauss, AP4397, Icaraí..."
          className="w-full h-11 px-4 bg-[#FBF9F4] border border-[#14202B]/18 text-sm rounded-xl focus:border-[#C2A15C] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="filter-bairro" className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
          Bairro
        </label>
        <select
          id="filter-bairro"
          value={neighborhood}
          onChange={(e) => setNeighborhood(e.target.value)}
          className="w-full h-11 px-3.5 bg-[#FBF9F4] border border-[#14202B]/18 text-sm rounded-xl focus:border-[#C2A15C] focus:outline-none"
        >
          <option value="">Todos</option>
          {availableNeighborhoods.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-tipo" className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
          Tipo
        </label>
        <select
          id="filter-tipo"
          value={propType}
          onChange={(e) => setPropType(e.target.value)}
          className="w-full h-11 px-3.5 bg-[#FBF9F4] border border-[#14202B]/18 text-sm rounded-xl focus:border-[#C2A15C] focus:outline-none"
        >
          <option value="">Todos</option>
          <option value="Apartamento">Apartamento</option>
          <option value="Cobertura">Cobertura</option>
          <option value="Casa">Casa</option>
          <option value="Chácara / Casa">Chácara / Casa</option>
          <option value="Comercial">Comercial</option>
        </select>
      </div>

      <div>
        <label htmlFor="filter-quartos" className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
          Quartos
        </label>
        <select
          id="filter-quartos"
          value={minBedrooms}
          onChange={(e) => setMinBedrooms(e.target.value)}
          className="w-full h-11 px-3.5 bg-[#FBF9F4] border border-[#14202B]/18 text-sm rounded-xl focus:border-[#C2A15C] focus:outline-none"
        >
          <option value="">Qualquer</option>
          <option value="2">2+ quartos</option>
          <option value="3">3+ quartos</option>
          <option value="4">4+ quartos</option>
        </select>
      </div>

      <div>
        <label htmlFor="filter-preco" className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
          Faixa de valor
        </label>
        <select
          id="filter-preco"
          value={priceRange}
          onChange={(e) => setPriceRange(e.target.value)}
          className="w-full h-11 px-3.5 bg-[#FBF9F4] border border-[#14202B]/18 text-sm rounded-xl focus:border-[#C2A15C] focus:outline-none"
        >
          <option value="">Qualquer</option>
          <option value="ate-2m">Até R$ 2.000.000</option>
          <option value="2m-4m">R$ 2M a R$ 4M</option>
          <option value="acima-4m">Acima de R$ 4M</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="pt-24 sm:pt-32 pb-24 px-5 sm:px-8 max-w-[1360px] mx-auto min-h-screen">
      <RevealSection className="pb-8 border-b border-[#14202B]/12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker text-[#6B7A83] mb-2">Portfólio · Niterói, RJ</p>
          <h1 className="font-serif-editorial text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.1]">
            Imóveis selecionados
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-5 py-2 btn-luxury-outline text-xs font-semibold uppercase tracking-wider"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>Filtros</span>
          </button>

          <select
            aria-label="Ordenar imóveis"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-11 px-4 bg-[#FBF9F4] border border-[#14202B]/18 text-xs font-medium rounded-full focus:border-[#C2A15C] focus:outline-none"
          >
            <option value="recentes">Mais recentes</option>
            <option value="menor-preco">Menor valor informado</option>
            <option value="maior-area">Maior área (m²)</option>
          </select>
        </div>
      </RevealSection>

      {/* Quick Neighborhood Interactive Buttons with spring pill */}
      <div className="py-4 border-b border-[#14202B]/10 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setNeighborhood('');
            setVisibleCount(PAGE_SIZE);
          }}
          className={`relative px-4 py-2 text-xs font-medium rounded-full cursor-pointer transition-colors ${
            neighborhood === ''
              ? 'text-[#F4EFE6]'
              : 'bg-[#FBF9F4] border border-[#14202B]/15 text-[#6B7A83] hover:text-[#14202B]'
          }`}
        >
          {neighborhood === '' && (
            <motion.span
              layoutId="catalogNeighborhoodActive"
              transition={{ duration: 0.3, ease: LUXURY_EASE }}
              className="absolute inset-0 bg-[#0A1622] rounded-full shadow-sm"
            />
          )}
          <span className="relative z-10">Todos os bairros</span>
        </button>

        {availableNeighborhoods.map((name) => {
          const active = neighborhood.toLowerCase() === name.toLowerCase();
          return (
            <button
              key={name}
              type="button"
              onClick={() => {
                setNeighborhood(active ? '' : name);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`relative px-4 py-2 text-xs font-medium rounded-full cursor-pointer transition-colors ${
                active
                  ? 'text-[#F4EFE6]'
                  : 'bg-[#FBF9F4] border border-[#14202B]/15 text-[#6B7A83] hover:text-[#14202B]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="catalogNeighborhoodActive"
                  transition={{ duration: 0.3, ease: LUXURY_EASE }}
                  className="absolute inset-0 bg-[#0A1622] rounded-full shadow-sm"
                />
              )}
              <span className="relative z-10">{name}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop Filters */}
      <div className="hidden lg:block my-6 p-5 bg-[#FBF9F4] border border-[#14202B]/10 rounded-2xl shadow-sm">
        {filterControls}
      </div>

      {/* Mobile Filter Drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filtros de imóveis"
          className="fixed inset-0 z-50 bg-[#0A1622]/70 backdrop-blur-sm flex items-end sm:items-center justify-center lg:hidden"
        >
          <div className="w-full max-w-lg bg-[#F4EFE6] p-6 rounded-t-3xl sm:rounded-2xl space-y-5 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-editorial text-xl">Filtrar imóveis</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar filtros"
                className="w-10 h-10 rounded-full inline-flex items-center justify-center hover:bg-[#14202B]/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterControls}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={clearFilters}
                className="flex-1 min-h-[44px] btn-luxury-outline text-xs font-semibold uppercase tracking-wider"
              >
                Limpar
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex-1 min-h-[44px] btn-luxury-navy text-xs font-semibold uppercase tracking-wider"
              >
                Ver {filtered.length} resultados
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results count & reset */}
      <div className="py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B7A83]">
        <p className="tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'imóvel encontrado' : 'imóveis encontrados'}
        </p>
        {(queryText || neighborhood || propType || minBedrooms || priceRange) && (
          <button
            type="button"
            onClick={clearFilters}
            className="px-4 py-1.5 btn-luxury-outline text-xs font-medium cursor-pointer"
          >
            Limpar filtros ativos
          </button>
        )}
      </div>

      {/* Results grid or human empty state */}
      {shown.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12 mt-4">
            {shown.map((prop, index) => (
              <motion.div
                key={prop.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{
                  duration: 0.5,
                  delay: Math.min((index % 4) * 0.06, 0.18),
                  ease: LUXURY_EASE,
                }}
              >
                <PropertyCard property={prop} />
              </motion.div>
            ))}
          </div>

          {visibleCount < filtered.length && (
            <div className="mt-14 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="min-h-[46px] px-8 py-3 btn-luxury-navy text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
              >
                Carregar mais imóveis
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="my-12 p-8 sm:p-12 border border-[#14202B]/12 bg-[#FBF9F4] rounded-2xl max-w-2xl">
          <p className="editorial-kicker text-[#6B7A83] mb-3">Sem correspondência exata</p>
          <h2 className="font-serif-editorial text-2xl mb-3">
            Nenhum imóvel bate com esses filtros agora.
          </h2>
          <p className="text-sm text-[#6B7A83] leading-relaxed mb-6">
            Fale com a Luzanira no WhatsApp — nem tudo entra no site no mesmo dia.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={buildWhatsAppUrl(
                `Olá Luzanira, procurei no site por imóveis (${[neighborhood, propType, minBedrooms ? `${minBedrooms}+ quartos` : ''].filter(Boolean).join(', ') || 'em Niterói'}) e gostaria de saber das opções disponíveis.`,
                settings.whatsappNumber
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center min-h-[46px] px-7 py-2.5 btn-luxury-navy text-xs font-semibold uppercase tracking-[0.12em]"
            >
              Falar com Luzanira no WhatsApp
            </a>
            <button
              type="button"
              onClick={clearFilters}
              className="px-5 py-2.5 btn-luxury-outline text-xs font-medium cursor-pointer"
            >
              Ver todos os imóveis
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
