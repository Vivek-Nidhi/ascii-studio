import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Film, Lock, Terminal, XCircle } from 'lucide-react';
import { fetchHealth } from '../services/api';
import type { HealthResponse } from '../types';

export function About() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    fetchHealth()
      .then((data) => {
        setHealth(data);
        setOffline(false);
      })
      .catch(() => setOffline(true));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="font-mono text-xs uppercase tracking-widest text-[#A3FF6F]">
        Architecture & Engine
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F5F5F5] sm:text-4xl">
        About ASCII Studio
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#9297A3]">
        ASCII Studio pairs a responsive React + TypeScript workspace with a dedicated Python
        computer vision backend powered by FastAPI, OpenCV, NumPy, Pillow, and FFmpeg. Every pixel
        luminance calculation, character ramp mapping, PNG render, and video encode runs natively on
        the backend with zero mock data or paid external APIs.
      </p>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111318] p-5">
          <div className="mb-3 flex items-center gap-2 text-[#A3FF6F]">
            <Cpu className="h-5 w-5" />
            <h2 className="font-display text-base font-semibold text-[#F5F5F5]">
              Image Pipeline
            </h2>
          </div>
          <ol className="space-y-1.5 text-sm text-[#9297A3]">
            <li>1. Extension, MIME, magic-byte & Pillow integrity validation</li>
            <li>2. EXIF orientation fix & transparency compositing</li>
            <li>3. Aspect-ratio resizing accounting for monospace glyph height</li>
            <li>4. Vectorized Rec.601 luminance: <code className="text-[#F5F5F5]">0.299R + 0.587G + 0.114B</code></li>
            <li>5. Tone shaping, ramp normalization & per-style color mapping</li>
            <li>6. Pre-rendered NumPy glyph-atlas blitting to crisp PNG or TXT</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#111318] p-5">
          <div className="mb-3 flex items-center gap-2 text-[#00D9FF]">
            <Film className="h-5 w-5" />
            <h2 className="font-display text-base font-semibold text-[#F5F5F5]">
              Video Pipeline
            </h2>
          </div>
          <ol className="space-y-1.5 text-sm text-[#9297A3]">
            <li>1. Streaming upload validation & OpenCV VideoCapture probe</li>
            <li>2. Duration, resolution & bounded frame-rate sampling</li>
            <li>3. Sequential frame-by-frame ASCII conversion in worker pool</li>
            <li>4. Live bounded JPEG preview frames & cancellation events</li>
            <li>5. FFmpeg subprocess encoding to MP4, WebM, or GIF</li>
            <li>6. Immediate deletion of intermediate frame PNGs & expired jobs</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#111318] p-5">
          <div className="mb-3 flex items-center gap-2 text-[#A855F7]">
            <Lock className="h-5 w-5" />
            <h2 className="font-display text-base font-semibold text-[#F5F5F5]">
              Privacy & Security
            </h2>
          </div>
          <ul className="space-y-1.5 text-sm text-[#9297A3]">
            <li>• Strict size, dimension, duration, and frame limits</li>
            <li>• Container magic-byte inspection beyond filenames</li>
            <li>• Randomized alphanumeric job IDs & path traversal guards</li>
            <li>• Zero permanent storage, no accounts, no tracking</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#111318] p-5">
          <div className="mb-3 flex items-center gap-2 text-[#A3FF6F]">
            <Terminal className="h-5 w-5" />
            <h2 className="font-display text-base font-semibold text-[#F5F5F5]">
              Live Backend Status
            </h2>
          </div>
          {offline ? (
            <div className="flex items-center gap-2 text-sm text-red-300">
              <XCircle className="h-4 w-4" />
              <span>Backend unreachable. Start FastAPI on port 8000.</span>
            </div>
          ) : !health ? (
            <p className="font-mono text-xs text-[#9297A3]">Checking /api/health...</p>
          ) : (
            <div className="space-y-1.5 font-mono text-xs text-[#9297A3]">
              <div className="flex items-center gap-2 text-[#A3FF6F]">
                <CheckCircle2 className="h-4 w-4" />
                <span>API Online · Python {health.python_version}</span>
              </div>
              <div>OpenCV: {health.opencv_available ? `v${health.opencv_version}` : 'missing'}</div>
              <div>Pillow: {health.pillow_version} · NumPy: {health.numpy_version}</div>
              <div>
                FFmpeg: {health.ffmpeg_available ? `available (${health.ffmpeg_source})` : 'missing'}
              </div>
              <div>
                Video exports:{' '}
                <span className="uppercase text-[#F5F5F5]">
                  {health.supported_video_formats.join(', ') || 'none'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
