import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface CinemaIntroProps {
  heroImageUrl?: string;
  brandTitle?: string;
  onComplete: () => void;
}

const DEFAULT_HERO_IMAGE = '/images/hero-orla-icarai.jpg';
const INTRO_DURATION_MS = 7000;

let introDismissedInCurrentLoad = false;

export function markIntroDismissed(): void {
  introDismissedInCurrentLoad = true;
}

export function resetIntroForReplay(): void {
  introDismissedInCurrentLoad = false;
}

export function shouldPlayIntro(introEnabled: boolean, pathname: string, hash: string): boolean {
  if (!introEnabled) return false;
  if (pathname !== '/' || Boolean(hash)) return false;
  return !introDismissedInCurrentLoad;
}

export function CinemaIntro({
  heroImageUrl = DEFAULT_HERO_IMAGE,
  brandTitle = 'Icaraí Imóveis',
  onComplete,
}: CinemaIntroProps) {
  const sketchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const writeClipRef = useRef<HTMLDivElement | null>(null);
  const flourishPathRef = useRef<SVGPathElement | null>(null);
  const subtitleRef = useRef<HTMLParagraphElement | null>(null);

  const [exiting, setExiting] = useState(false);
  const [showSkip, setShowSkip] = useState(false);

  const finishedRef = useRef(false);

  const triggerExit = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    introDismissedInCurrentLoad = true;
    setExiting(true);

    window.setTimeout(() => {
      document.body.style.overflow = '';
      onComplete();
      const mainEl = document.querySelector('main');
      if (mainEl instanceof HTMLElement) {
        mainEl.focus({ preventScroll: true });
      }
    }, 650);
  }, [onComplete]);

  // Lock body scroll while intro overlay covers the viewport
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Show Skip control immediately after first paint
  useEffect(() => {
    const timer = window.setTimeout(() => setShowSkip(true), 200);
    return () => window.clearTimeout(timer);
  }, []);

  // Escape key exits immediately
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerExit]);

  // Zero-rerender 7-second timeline: pure DOM refs + lightweight 540px Manhattan Sobel sketch
  useEffect(() => {
    let rafId = 0;
    let cancelled = false;
    const startTime = performance.now();

    const canvas = sketchCanvasRef.current;
    let edgeBuffer: HTMLCanvasElement | null = null;
    let sketchCompleted = false;

    const buildEdgeSketchFromHero = (img: HTMLImageElement) => {
      if (!canvas || cancelled) return;
      const vw = Math.max(window.innerWidth, 320);
      const vh = Math.max(window.innerHeight, 320);
      // 540px cap makes edge extraction take ~2ms instead of 35ms while keeping crisp lines
      const scale = Math.min(1, 540 / Math.max(vw, vh));
      const w = Math.max(240, Math.round(vw * scale));
      const h = Math.max(180, Math.round(vh * scale));

      canvas.width = w;
      canvas.height = h;

      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const offCtx = off.getContext('2d', { willReadFrequently: true });
      if (!offCtx) return;

      const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const viewAspect = w / h;
      let drawW = w;
      let drawH = h;
      let offsetX = 0;
      let offsetY = 0;
      if (imgAspect > viewAspect) {
        drawH = h;
        drawW = h * imgAspect;
        offsetX = (w - drawW) / 2;
      } else {
        drawW = w;
        drawH = w / imgAspect;
        offsetY = (h - drawH) / 2;
      }

      offCtx.drawImage(img, offsetX, offsetY, drawW, drawH);
      const src = offCtx.getImageData(0, 0, w, h);
      const data = src.data;

      const lum = new Uint8Array(w * h);
      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        lum[p] = (77 * data[i] + 150 * data[i + 1] + 29 * data[i + 2]) >> 8;
      }

      const edgesCanvas = document.createElement('canvas');
      edgesCanvas.width = w;
      edgesCanvas.height = h;
      const edgesCtx = edgesCanvas.getContext('2d');
      if (!edgesCtx) return;
      const out = edgesCtx.createImageData(w, h);
      const outData = out.data;

      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        for (let x = 1; x < w - 1; x++) {
          const idx = row + x;
          const gx =
            -lum[idx - w - 1] +
            lum[idx - w + 1] -
            2 * lum[idx - 1] +
            2 * lum[idx + 1] -
            lum[idx + w - 1] +
            lum[idx + w + 1];
          const gy =
            -lum[idx - w - 1] -
            2 * lum[idx - w] -
            lum[idx - w + 1] +
            lum[idx + w - 1] +
            2 * lum[idx + w] +
            lum[idx + w + 1];

          // Fast integer Manhattan gradient (avoids Math.sqrt per pixel)
          const mag = (gx < 0 ? -gx : gx) + (gy < 0 ? -gy : gy);
          if (mag > 36) {
            const strength = Math.min(1, (mag - 36) / 185);
            const p = idx * 4;
            outData[p] = Math.round(220 + 28 * strength);
            outData[p + 1] = Math.round(196 + 38 * strength);
            outData[p + 2] = Math.round(145 + 65 * strength);
            outData[p + 3] = Math.round(235 * strength);
          }
        }
      }

      edgesCtx.putImageData(out, 0, 0);
      edgeBuffer = edgesCanvas;
    };

    const img = new Image();
    img.decoding = 'async';
    img.src = heroImageUrl;

    const initSketch = () => {
      if (cancelled) return;
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => buildEdgeSketchFromHero(img))
          .catch(() => buildEdgeSketchFromHero(img));
      } else {
        buildEdgeSketchFromHero(img);
      }
    };

    if (img.complete && img.naturalWidth > 0) {
      initSketch();
    } else {
      img.onload = initSketch;
    }

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / INTRO_DURATION_MS);

      const photoReveal = Math.max(0, Math.min(1, (p - 0.18) / 0.5));
      const easedPhotoReveal = 1 - Math.pow(1 - photoReveal, 2);
      const heroScale = 1.06 - p * 0.06;

      // Update DOM directly with zero React re-renders
      if (heroImgRef.current) {
        heroImgRef.current.style.opacity = String(easedPhotoReveal * 0.9);
        heroImgRef.current.style.transform = `scale3d(${heroScale}, ${heroScale}, 1)`;
      }

      if (veilRef.current) {
        veilRef.current.style.opacity = String(0.74 - easedPhotoReveal * 0.36);
      }

      if (writeClipRef.current) {
        const writeProgress = Math.max(0, Math.min(1, (p - 0.16) / 0.5));
        const easedWrite =
          writeProgress < 0.5
            ? 2 * writeProgress * writeProgress
            : 1 - Math.pow(-2 * writeProgress + 2, 2) / 2;
        writeClipRef.current.style.clipPath = `inset(-18% ${(1 - easedWrite) * 100}% -22% -4%)`;
      }

      if (flourishPathRef.current) {
        const flourishProgress = Math.max(0, Math.min(1, (p - 0.54) / 0.24));
        flourishPathRef.current.style.strokeDashoffset = String(680 * (1 - flourishProgress));
      }

      if (subtitleRef.current) {
        const subOpacity = Math.max(0, Math.min(1, (p - 0.62) / 0.18));
        subtitleRef.current.style.opacity = String(subOpacity);
      }

      // Draw edge sketch progressively until complete, then blend on GPU via opacity/transform
      if (canvas && edgeBuffer) {
        const sketchOpacity =
          p < 0.38 ? 0.95 : Math.max(0.08, 0.95 - ((p - 0.38) / 0.44) * 0.87);
        canvas.style.opacity = String(sketchOpacity);
        canvas.style.transform = `scale3d(${heroScale}, ${heroScale}, 1)`;

        if (!sketchCompleted) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);

            const drawPct = Math.min(1, p / 0.44);
            const easedDraw = 1 - Math.pow(1 - drawPct, 2.1);

            if (drawPct >= 1) {
              ctx.drawImage(edgeBuffer, 0, 0);
              sketchCompleted = true;
            } else if (easedDraw > 0) {
              ctx.save();
              ctx.beginPath();
              const revealX = easedDraw * (w + h * 0.35);
              ctx.moveTo(0, 0);
              ctx.lineTo(revealX, 0);
              ctx.lineTo(revealX - h * 0.35, h);
              ctx.lineTo(0, h);
              ctx.closePath();
              ctx.clip();
              ctx.drawImage(edgeBuffer, 0, 0);

              if (drawPct < 0.99) {
                const grad = ctx.createLinearGradient(revealX - 90, 0, revealX + 10, 0);
                grad.addColorStop(0, 'rgba(194, 161, 92, 0)');
                grad.addColorStop(0.75, 'rgba(229, 197, 123, 0.24)');
                grad.addColorStop(1, 'rgba(244, 239, 230, 0)');
                ctx.fillStyle = grad;
                ctx.fillRect(revealX - h * 0.35 - 100, 0, h * 0.35 + 120, h);
              }
              ctx.restore();
            }
          }
        }
      }

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        triggerExit();
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [heroImageUrl, triggerExit]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Abertura Icaraí Imóveis"
      className={`fixed inset-0 z-[100] w-screen h-[100dvh] bg-[#0A1622] overflow-hidden select-none transition-opacity duration-600 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Layer 1: Real hero photograph blooming from drawn lines */}
      <img
        ref={heroImgRef}
        src={heroImageUrl}
        alt="Orla da Praia de Icaraí e Pão de Açúcar ao entardecer"
        fetchPriority="high"
        decoding="async"
        referrerPolicy="no-referrer"
        style={{ opacity: 0, transform: 'scale3d(1.06, 1.06, 1)' }}
        className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
      />

      {/* Soft cinematic tone & legibility veil */}
      <div
        ref={veilRef}
        aria-hidden="true"
        style={{ opacity: 0.74 }}
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0A1622]/75 via-[#0A1622]/45 to-[#0A1622]/85"
      />

      {/* Layer 2: Real-time architectural sketch drawn from the hero photo */}
      <canvas
        ref={sketchCanvasRef}
        aria-hidden="true"
        style={{ opacity: 0.95, transform: 'scale3d(1.06, 1.06, 1)' }}
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center will-change-transform"
      />

      {/* Layer 3: Large free-standing handwritten golden signature ("Icaraí Imóveis") */}
      <div className="pointer-events-none relative z-20 w-full h-full flex flex-col items-center justify-center px-6 sm:px-12 text-center">
        <div className="relative inline-block max-w-full">
          <div
            ref={writeClipRef}
            style={{ clipPath: 'inset(-18% 100% -22% -4%)' }}
            className="relative"
          >
            <p
              style={{
                fontFamily: "'Great Vibes', 'Brush Script MT', Georgia, cursive",
                fontSize: 'clamp(3.3rem, 9.2vw, 7.6rem)',
                lineHeight: 1.18,
                backgroundImage:
                  'linear-gradient(135deg, #FFF0BF 0%, #E4C06E 42%, #C2A15C 75%, #F7E5AC 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 6px 26px rgba(10, 22, 34, 0.88))',
              }}
              className="font-normal tracking-wide px-3"
            >
              {brandTitle}
            </p>
          </div>

          <svg
            viewBox="0 0 680 64"
            fill="none"
            aria-hidden="true"
            className="w-[min(86vw,540px)] h-auto mx-auto -mt-2 sm:-mt-4 overflow-visible"
            style={{ filter: 'drop-shadow(0 3px 12px rgba(10,22,34,0.85))' }}
          >
            <defs>
              <linearGradient id="sigGoldGrad" x1="0" y1="0" x2="680" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#E4C06E" stopOpacity="0.2" />
                <stop offset="35%" stopColor="#F7E5AC" stopOpacity="0.95" />
                <stop offset="75%" stopColor="#C2A15C" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FFF0BF" stopOpacity="0.3" />
              </linearGradient>
            </defs>
            <path
              ref={flourishPathRef}
              d="M28 36 C 175 10, 420 6, 635 28 C 655 30, 648 44, 608 42 C 510 37, 290 44, 150 54"
              stroke="url(#sigGoldGrad)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="680"
              strokeDashoffset="680"
            />
          </svg>
        </div>

        <p
          ref={subtitleRef}
          style={{ opacity: 0 }}
          className="mt-2 text-xs sm:text-sm uppercase tracking-[0.28em] text-[#F4EFE6]/90 drop-shadow-[0_2px_10px_rgba(10,22,34,0.9)]"
        >
          Niterói · Alto Padrão
        </p>
      </div>

      {/* Subtle transition veil on exit */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 z-30 bg-[#0A1622] pointer-events-none transition-opacity duration-600 ease-out ${
          exiting ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Minimal Skip button */}
      <button
        type="button"
        onClick={triggerExit}
        aria-label="Pular introdução"
        style={{
          bottom: 'max(22px, env(safe-area-inset-bottom))',
          right: '22px',
        }}
        className={`fixed z-40 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 btn-luxury-glass text-[13px] tracking-[0.06em] font-medium cursor-pointer whitespace-nowrap ${
          showSkip ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <span>Pular intro</span>
        <ArrowRight className="w-3.5 h-3.5 text-[#C2A15C]" aria-hidden="true" />
      </button>
    </div>
  );
}
