import React from 'react';
import { motion, useScroll, useSpring } from 'motion/react';

export const LUXURY_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2px] z-50 origin-left bg-gradient-to-r from-[#C2A15C] via-[#F2D99B] to-[#C2A15C] pointer-events-none"
    />
  );
}

interface RevealSectionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export function RevealSection({
  children,
  className = '',
  delay = 0,
  y = 24,
}: RevealSectionProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.65, delay, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerGridProps {
  children: React.ReactNode;
  className?: string;
}

export function StaggerGrid({ children, className = '' }: StaggerGridProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: 0.07,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 22 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.55, ease: LUXURY_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const MARQUEE_ITEMS = [
  'Icaraí',
  'Praia das Flechas',
  'Jardim Icaraí',
  'São Francisco',
  'Charitas',
  'Piratininga',
  'Ingá',
  'Aldeia Curumim',
  'Niterói · RJ',
];

export function EditorialMarquee() {
  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden bg-[#0A1622] border-y border-[#C2A15C]/20 py-3.5 select-none"
    >
      <div className="animate-editorial-marquee">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center gap-8 pr-8 shrink-0">
            {MARQUEE_ITEMS.map((item, idx) => (
              <React.Fragment key={`${dup}-${item}-${idx}`}>
                <span className="font-serif-editorial italic text-sm sm:text-base text-[#F4EFE6]/85 tracking-wide whitespace-nowrap">
                  {item}
                </span>
                <span className="text-[#C2A15C]/70 text-xs">✦</span>
              </React.Fragment>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
