import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Download,
  Film,
  Image as ImageIcon,
  Palette,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { Hero } from '../components/Hero';

const FEATURES = [
  {
    icon: ImageIcon,
    title: 'Image to ASCII',
    description: 'Convert PNG, JPG, JPEG, and WEBP images using vectorized NumPy luminance mapping.',
    accent: '#A3FF6F',
  },
  {
    icon: Film,
    title: 'Video to ASCII',
    description: 'Extract frames with OpenCV, convert every frame into genuine ASCII art, and encode with FFmpeg.',
    accent: '#00D9FF',
  },
  {
    icon: Palette,
    title: '10 Creative Styles',
    description: 'Classic, Colored, Matrix, Cyberpunk, Gradient, Minimal, Blocks, Binary, Retro Terminal, and Custom.',
    accent: '#A855F7',
  },
  {
    icon: Sliders,
    title: 'Live Customization',
    description: 'Tune width, brightness, contrast, spacing, custom ramps, and colors with debounced previews.',
    accent: '#A3FF6F',
  },
  {
    icon: Download,
    title: 'High-Quality Exports',
    description: 'Export crisp PNG artwork, raw TXT files, social-framed renders, MP4, WebM, and animated GIFs.',
    accent: '#00D9FF',
  },
  {
    icon: ShieldCheck,
    title: 'Private Local Handling',
    description: 'Magic-byte validation, isolated temp job directories, and automatic cleanup after processing.',
    accent: '#A855F7',
  },
];

const SHOWCASE_STYLES = [
  {
    id: 'classic',
    name: 'Classic',
    desc: 'Balanced monochrome ramp',
    image: '/samples/showcase-classic.png',
    accent: '#F5F5F5',
  },
  {
    id: 'matrix',
    name: 'Matrix',
    desc: 'Luminance phosphor green',
    image: '/samples/showcase-matrix.png',
    accent: '#A3FF6F',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    desc: 'Cyan, magenta & violet gradient',
    image: '/samples/showcase-cyberpunk.png',
    accent: '#A855F7',
  },
  {
    id: 'colored',
    name: 'Colored',
    desc: 'Per-character source RGB',
    image: '/samples/showcase-colored.png',
    accent: '#00D9FF',
  },
  {
    id: 'gradient',
    name: 'Gradient',
    desc: 'High-density 70-char shading',
    image: '/samples/showcase-gradient.png',
    accent: '#7DD3FC',
  },
  {
    id: 'retro',
    name: 'Retro Terminal',
    desc: 'Vintage amber CRT aesthetic',
    image: '/samples/showcase-retro.png',
    accent: '#FFB000',
  },
];

const STEPS = [
  { num: '01', title: 'Upload your media', desc: 'Drop an image or short video clip, or start with a sample.' },
  { num: '02', title: 'Choose your style', desc: 'Pick Classic, Matrix, Cyberpunk, Colored, Blocks, and more.' },
  { num: '03', title: 'Customize artwork', desc: 'Dial in width, contrast, font spacing, colors, and ramps.' },
  { num: '04', title: 'Preview the result', desc: 'Compare side-by-side or inspect in fullscreen mode.' },
  { num: '05', title: 'Export your creation', desc: 'Download PNG, TXT, MP4, WebM, GIF, or copy raw ASCII.' },
];

export function Home() {
  return (
    <div>
      <Hero />

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-[#A3FF6F]">
            Capabilities
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F5F5F5] sm:text-3xl">
            Built like a real creative instrument
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#9297A3]">
            Every preview, frame, and download is processed by a real Python computer vision backend — zero mock outputs.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                className="rounded-2xl border border-white/[0.07] bg-[#111318] p-5 transition-colors hover:border-white/[0.15]"
              >
                <div
                  className="mb-3.5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#171A21]"
                  style={{ color: feat.accent }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-base font-semibold text-[#F5F5F5]">
                  {feat.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#9297A3]">
                  {feat.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Style Showcase */}
      <section id="styles" className="border-y border-white/[0.06] bg-[#0B0D12]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="font-mono text-xs uppercase tracking-widest text-[#00D9FF]">
                Style Showcase
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F5F5F5] sm:text-3xl">
                Real outputs rendered by the engine
              </h2>
            </div>
            <Link
              to="/image"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A3FF6F] hover:underline"
            >
              <span>Open Image Studio</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SHOWCASE_STYLES.map((item) => (
              <Link
                key={item.id}
                to={`/image?style=${item.id}`}
                className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111318] transition-all hover:border-white/[0.2]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#08090D] p-2">
                  <img
                    src={item.image}
                    alt={`${item.name} ASCII art showcase`}
                    className="h-full w-full rounded-lg object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-3">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#F5F5F5]">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#9297A3]">{item.desc}</p>
                  </div>
                  <span
                    className="h-2.5 w-2.5 rounded-full ring-2 ring-white/10"
                    style={{ backgroundColor: item.accent }}
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-[#A855F7]">
            Workflow
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F5F5F5] sm:text-3xl">
            How it works
          </h2>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="rounded-xl border border-white/[0.07] bg-[#111318] p-4"
            >
              <span className="font-mono text-xs font-semibold text-[#A3FF6F]">
                {step.num}
              </span>
              <h3 className="mt-2 font-display text-sm font-semibold text-[#F5F5F5]">
                {step.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#9297A3]">
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#A3FF6F]/20 bg-[#111318] p-7 sm:flex-row">
          <div>
            <h3 className="font-display text-xl font-bold text-[#F5F5F5]">
              Ready to transform your first image or video?
            </h3>
            <p className="mt-1 text-sm text-[#9297A3]">
              No login required. Open either workspace and start experimenting immediately.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/image"
              className="rounded-xl bg-[#A3FF6F] px-5 py-2.5 text-sm font-semibold text-[#08090D] hover:brightness-105"
            >
              Image Converter
            </Link>
            <Link
              to="/video"
              className="rounded-xl border border-[#00D9FF]/40 bg-[#00D9FF]/10 px-5 py-2.5 text-sm font-semibold text-[#00D9FF] hover:bg-[#00D9FF]/15"
            >
              Video Converter
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
