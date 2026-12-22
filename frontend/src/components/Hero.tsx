import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Film, Sparkles } from 'lucide-react';

const RAMP = ' .:-=+*#%@';

function AnimatedAsciiField() {
  const preRef = useRef<HTMLPreElement | null>(null);

  useEffect(() => {
    const cols = 74;
    const rows = 26;
    let rafId = 0;
    let start = performance.now();

    const renderFrame = (now: number) => {
      const t = (now - start) * 0.0012;
      const lines: string[] = [];
      for (let y = 0; y < rows; y++) {
        let row = '';
        const ny = (y / rows - 0.5) * 2;
        for (let x = 0; x < cols; x++) {
          const nx = (x / cols - 0.5) * 2.4;
          const dist = Math.sqrt(nx * nx + ny * ny);
          const wave =
            Math.sin(dist * 5.2 - t * 2.1) * 0.48 +
            Math.cos(nx * 3.1 + t * 1.1) * Math.sin(ny * 3.6 - t * 0.9) * 0.35 +
            0.25;
          const falloff = Math.max(0, 1 - dist * 0.58);
          const val = Math.max(0, Math.min(1, wave * falloff));
          const idx = Math.min(RAMP.length - 1, Math.floor(val * RAMP.length));
          row += RAMP[idx];
        }
        lines.push(row);
      }
      if (preRef.current) {
        preRef.current.textContent = lines.join('\n');
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      renderFrame(start);
      cancelAnimationFrame(rafId);
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <pre
      ref={preRef}
      aria-hidden="true"
      className="pointer-events-none select-none overflow-hidden whitespace-pre font-mono text-[11px] leading-[1.12] tracking-[0.06em] text-[#A3FF6F]/[0.18] sm:text-xs"
    />
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.06] bg-[#08090D]">
      <div className="studio-grid-bg pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute -top-40 right-1/4 h-96 w-96 rounded-full bg-[#A3FF6F]/[0.06] blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-[#00D9FF]/[0.06] blur-[120px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#A3FF6F]/25 bg-[#111318] px-3 py-1 font-mono text-xs text-[#A3FF6F]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>OpenCV · NumPy · Pillow · FFmpeg</span>
          </div>

          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F5F5F5] sm:text-5xl lg:text-[54px]">
            Turn Pixels Into{' '}
            <span className="text-[#A3FF6F]">Characters.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#9297A3] sm:text-lg">
            Transform your images and videos into stunning ASCII art. Experiment with creative styles,
            customize every character, and bring your media to life.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/image"
              className="inline-flex items-center gap-2 rounded-xl bg-[#A3FF6F] px-5 py-3 text-sm font-semibold text-[#08090D] transition-transform hover:brightness-105 active:scale-[0.98]"
            >
              <span>Start Creating</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#styles"
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-[#111318] px-5 py-3 text-sm font-medium text-[#F5F5F5] transition-colors hover:border-white/[0.25] hover:bg-[#171A21]"
            >
              Explore Styles
            </a>
            <Link
              to="/video"
              className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-[#00D9FF] transition-colors hover:bg-[#00D9FF]/[0.08]"
            >
              <Film className="h-4 w-4" />
              <span>Video Converter</span>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-[#9297A3]">
            <span>10 artistic styles</span>
            <span>Real FFmpeg video export</span>
            <span>100% local & private</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="lg:col-span-6"
        >
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111318] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#A3FF6F]/60" />
              </div>
              <span className="font-mono text-[11px] text-[#9297A3]">live-wave.ascii · 74×26</span>
            </div>
            <div className="relative overflow-hidden rounded-xl bg-[#08090D] p-3">
              <AnimatedAsciiField />
              <img
                src="/samples/showcase-cyberpunk.png"
                alt="Cyberpunk ASCII artwork preview generated by ASCII Studio"
                className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-90 mix-blend-screen"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
