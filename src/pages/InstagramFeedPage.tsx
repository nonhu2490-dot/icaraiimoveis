import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Film } from 'lucide-react';
import { motion } from 'motion/react';
import { RevealSection, StaggerCard, StaggerGrid } from '../components/MotionPrimitives';
import { ReelModal } from '../components/ReelModal';
import { useSiteData } from '../context/SiteContext';

export function InstagramFeedPage() {
  const { instagramMedia, settings } = useSiteData();
  const [filterNeighborhood, setFilterNeighborhood] = useState('Todos');
  const [reelModal, setReelModal] = useState<{ title: string; url: string; caption?: string } | null>(
    null
  );

  useEffect(() => {
    document.title = 'Instagram @icarai.imoveis | Icaraí Imóveis';
  }, []);

  const visibleItems = instagramMedia.filter((item) => {
    if (item.hidden) return false;
    if (filterNeighborhood !== 'Todos' && item.neighborhood !== filterNeighborhood) return false;
    return true;
  });

  const neighborhoods = ['Todos', ...Array.from(new Set(instagramMedia.map((i) => i.neighborhood)))];

  return (
    <div className="pt-24 sm:pt-32 pb-24 px-5 sm:px-8 max-w-[1360px] mx-auto">
      <RevealSection className="pb-8 border-b border-[#14202B]/12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="editorial-kicker text-[#6B7A83] mb-2">Publicações oficiais</p>
          <h1 className="font-serif-editorial text-[clamp(2.2rem,4vw,3.5rem)] leading-[1.1]">
            Direto do {settings.instagramHandle}
          </h1>
          <p className="mt-2 text-sm text-[#6B7A83] max-w-xl">
            Somente publicações reais e links permanentes do perfil oficial no Instagram.
          </p>
        </div>

        <a
          href="https://www.instagram.com/icarai.imoveis/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider btn-luxury-navy shrink-0"
        >
          <span>Abrir @icarai.imoveis</span>
          <ArrowUpRight className="w-4 h-4 text-[#C2A15C]" aria-hidden="true" />
        </a>
      </RevealSection>

      <div className="py-6 flex flex-wrap items-center gap-2">
        {neighborhoods.map((n) => {
          const active = filterNeighborhood === n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => setFilterNeighborhood(n)}
              className={`relative px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] rounded-full cursor-pointer transition-colors duration-200 ${
                active ? 'text-[#F4EFE6]' : 'text-[#6B7A83] hover:text-[#14202B] border border-[#14202B]/15'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="instagramFilterPill"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 bg-[#0A1622] rounded-full shadow-md"
                />
              )}
              <span className="relative z-10">{n}</span>
            </button>
          );
        })}
      </div>

      {visibleItems.length > 0 ? (
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
          {visibleItems.map((item) => (
            <StaggerCard key={item.id}>
              <article className="border border-[#14202B]/12 bg-[#FBF9F4] rounded-2xl p-6 flex flex-col justify-between gap-5 h-full shadow-[0_10px_28px_-18px_rgba(10,22,34,0.14)] hover:border-[#C2A15C]/50 transition-colors">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-[#6B7A83]">
                    <span>
                      {item.mediaType === 'REEL' ? 'Reel' : 'Post'} · {item.neighborhood}
                    </span>
                    {item.publishedAt && <span>{item.publishedAt.slice(0, 10)}</span>}
                  </div>
                  <p className="text-sm text-[#14202B]/85 leading-relaxed">{item.caption}</p>
                </div>

                <div className="pt-4 border-t border-[#14202B]/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setReelModal({
                        title: `${item.neighborhood} — @icarai.imoveis`,
                        url: item.permalink,
                        caption: item.caption,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] btn-luxury-navy cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5 text-[#C2A15C]" aria-hidden="true" />
                    <span>Assistir aqui</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {item.propertySlug && (
                      <Link
                        to={`/imoveis/${item.propertySlug}`}
                        className="inline-flex items-center px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] btn-luxury-outline"
                      >
                        Ver imóvel
                      </Link>
                    )}
                    <a
                      href={item.permalink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#6B7A83] hover:text-[#14202B] px-2 py-1"
                    >
                      <span>Instagram</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            </StaggerCard>
          ))}
        </StaggerGrid>
      ) : (
        <p className="py-12 text-sm text-[#6B7A83]">Nenhuma publicação visível para este filtro.</p>
      )}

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
