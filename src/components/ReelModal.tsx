import React, { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { motion } from 'motion/react';
import { getInstagramEmbedUrl } from '../lib/whatsapp';
import { LUXURY_EASE } from './MotionPrimitives';

interface ReelModalProps {
  title: string;
  instagramUrl: string;
  caption?: string;
  onClose: () => void;
}

export function ReelModal({ title, instagramUrl, caption, onClose }: ReelModalProps) {
  const embedUrl = getInstagramEmbedUrl(instagramUrl);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Tour em vídeo: ${title}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 bg-[#0A1622]/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: LUXURY_EASE }}
        className="w-full max-w-3xl bg-[#0A1622] border border-[#F4EFE6]/15 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:col-span-6 bg-black aspect-[9/16] max-h-[75vh] w-full mx-auto">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={title}
              className="w-full h-full border-0"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#F4EFE6]">
              <p className="font-serif-editorial text-lg mb-4">{title}</p>
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-2.5 text-xs font-semibold uppercase tracking-widest btn-luxury-gold"
              >
                Abrir no Instagram
              </a>
            </div>
          )}
        </div>

        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between text-[#F4EFE6]">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="editorial-kicker text-[#C2A15C] mb-2">Reel oficial · @icarai.imoveis</p>
                <h3 className="font-serif-editorial text-2xl leading-snug">{title}</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar prévia do Reel"
                className="w-10 h-10 rounded-full border border-[#F4EFE6]/15 bg-[#F4EFE6]/5 inline-flex items-center justify-center text-[#F4EFE6]/80 hover:text-[#F4EFE6] hover:bg-[#F4EFE6]/15 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {caption && (
              <p className="mt-5 text-sm text-[#F4EFE6]/75 leading-relaxed whitespace-pre-line">
                {caption}
              </p>
            )}
          </div>

          <div className="pt-6 border-t border-[#F4EFE6]/12 mt-6 flex flex-wrap items-center gap-3">
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold tracking-wider uppercase btn-luxury-gold"
            >
              <span>Abrir publicação no Instagram</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
