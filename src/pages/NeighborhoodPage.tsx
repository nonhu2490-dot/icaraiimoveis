import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight, Film, MessageCircle } from 'lucide-react';
import { RevealSection, StaggerCard, StaggerGrid } from '../components/MotionPrimitives';
import { PropertyCard } from '../components/PropertyCard';
import { ReelModal } from '../components/ReelModal';
import { useSiteData } from '../context/SiteContext';
import { buildWhatsAppUrl } from '../lib/whatsapp';

export function NeighborhoodPage() {
  const { slug } = useParams<{ slug: string }>();
  const { neighborhoods, properties, instagramMedia, settings } = useSiteData();
  const [reelModal, setReelModal] = useState<{ title: string; url: string; caption?: string } | null>(
    null
  );

  const guide = neighborhoods.find((n) => n.slug === slug) || neighborhoods[0];

  useEffect(() => {
    if (guide) {
      document.title = `${guide.name}, Niterói | Icaraí Imóveis`;
    }
  }, [guide]);

  if (!guide) return null;

  const bairroProperties = properties.filter(
    (p) => p.neighborhood.toLowerCase() === guide.name.toLowerCase()
  );
  const bairroPosts = instagramMedia.filter(
    (m) => !m.hidden && m.neighborhood.toLowerCase() === guide.name.toLowerCase()
  );

  return (
    <div className="pt-24 sm:pt-32 pb-24 px-5 sm:px-8 max-w-[1360px] mx-auto">
      {/* Neighborhood switcher */}
      <div className="flex flex-wrap items-center gap-2 pb-8 border-b border-[#14202B]/12">
        {neighborhoods.map((n) => {
          const active = n.slug === guide.slug;
          return (
            <Link
              key={n.slug}
              to={`/bairros/${n.slug}`}
              className={`px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] rounded-full transition-all duration-200 ${
                active
                  ? 'btn-luxury-navy'
                  : 'btn-luxury-outline'
              }`}
            >
              {n.name}
            </Link>
          );
        })}
      </div>

      {/* Hero editorial do bairro */}
      <div className="py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start border-b border-[#14202B]/12">
        <RevealSection className="lg:col-span-6 space-y-5">
          <p className="editorial-kicker text-[#6B7A83]">Bairros de Niterói</p>
          <h1 className="font-serif-editorial text-[clamp(2.2rem,4vw,3.7rem)] leading-[1.08]">
            {guide.name}
          </h1>
          <p className="text-lg text-[#14202B]/85 leading-relaxed">{guide.summary}</p>
          <p className="text-base text-[#6B7A83] leading-relaxed max-w-[62ch]">
            {guide.editorialText}
          </p>

          {guide.highlights.length > 0 && (
            <ul className="pt-3 space-y-2 text-sm text-[#14202B]/85">
              {guide.highlights.map((h) => (
                <li key={h} className="py-1.5 border-b border-[#14202B]/8">
                  {h}
                </li>
              ))}
            </ul>
          )}

          <div className="pt-4">
            <a
              href={buildWhatsAppUrl(
                `Olá Luzanira, estou buscando um imóvel em ${guide.name}, Niterói.`,
                settings.whatsappNumber
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] btn-luxury-navy"
            >
              <MessageCircle className="w-4 h-4 text-[#C2A15C]" aria-hidden="true" />
              <span>Consultar opções em {guide.name}</span>
            </a>
          </div>
        </RevealSection>

        <RevealSection delay={0.1} className="lg:col-span-6 space-y-2">
          <figure className="space-y-2">
            <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#14202B]/12 bg-[#0A1622] shadow-[0_20px_50px_-24px_rgba(10,22,34,0.28)]">
              <img
                src={guide.atmosphereImage}
                alt={`${guide.name}, Niterói`}
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-[#6B7A83] italic">
              {guide.atmosphereCaption}
            </figcaption>
          </figure>
        </RevealSection>
      </div>

      {/* Imóveis no bairro */}
      <section className="py-14">
        <RevealSection className="mb-8">
          <h2 className="font-serif-editorial text-2xl sm:text-3xl">
            Imóveis em {guide.name}
          </h2>
        </RevealSection>
        {bairroProperties.length > 0 ? (
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {bairroProperties.map((prop) => (
              <StaggerCard key={prop.id}>
                <PropertyCard property={prop} />
              </StaggerCard>
            ))}
          </StaggerGrid>
        ) : (
          <RevealSection className="p-8 border border-[#14202B]/15 bg-[#FBF9F4] rounded-2xl max-w-2xl space-y-4 shadow-[0_12px_32px_-20px_rgba(10,22,34,0.16)]">
            <p className="text-sm text-[#14202B]/80 leading-relaxed">
              No momento não há um imóvel específico deste bairro destacado nesta página, mas atuamos diretamente em {guide.name}. Fale com {settings.brokerName} para consultar opções recentes ou fora de catálogo.
            </p>
            <a
              href={buildWhatsAppUrl(
                `Olá Luzanira, gostaria de consultar imóveis disponíveis em ${guide.name}.`,
                settings.whatsappNumber
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-7 py-2.5 text-xs font-semibold uppercase tracking-wider btn-luxury-navy"
            >
              <MessageCircle className="w-4 h-4 text-[#C2A15C]" aria-hidden="true" />
              <span>Falar no WhatsApp</span>
            </a>
          </RevealSection>
        )}
      </section>

      {/* Publicações do Instagram do bairro */}
      {bairroPosts.length > 0 && (
        <section className="pt-10 border-t border-[#14202B]/12">
          <RevealSection className="mb-6">
            <h2 className="font-serif-editorial text-2xl">
              Publicações de {guide.name} no {settings.instagramHandle}
            </h2>
          </RevealSection>
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {bairroPosts.map((post) => (
              <StaggerCard key={post.id}>
                <article className="p-6 border border-[#14202B]/12 bg-[#FBF9F4] rounded-2xl flex flex-col justify-between gap-4 h-full shadow-[0_10px_28px_-18px_rgba(10,22,34,0.14)]">
                  <p className="text-sm text-[#14202B]/85 leading-relaxed">{post.caption}</p>
                  <div className="flex items-center justify-between text-xs pt-3 border-t border-[#14202B]/10 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setReelModal({
                          title: `${guide.name} — @icarai.imoveis`,
                          url: post.permalink,
                          caption: post.caption,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] btn-luxury-navy cursor-pointer"
                    >
                      <Film className="w-3.5 h-3.5 text-[#C2A15C]" aria-hidden="true" />
                      <span>Ver Reel</span>
                    </button>
                    <a
                      href={post.permalink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] btn-luxury-outline"
                    >
                      <span>Instagram</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              </StaggerCard>
            ))}
          </StaggerGrid>
        </section>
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
