import { Link } from 'react-router-dom';
import { Github } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] bg-[#0B0D12]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-lg font-semibold text-[#F5F5F5]">
              ASCII<span className="text-[#A3FF6F]"> Studio</span>
            </span>
            <span className="rounded-full border border-white/[0.08] bg-[#171A21] px-2.5 py-0.5 font-mono text-[11px] text-[#9297A3]">
              v1.0
            </span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#9297A3]">
            Turn Pixels Into Characters. A local-first creative studio powered by React, FastAPI,
            OpenCV, NumPy, Pillow, and FFmpeg — no accounts, subscriptions, or external storage required.
          </p>
          <a
            href="https://github.com/Vivek-Nidhi/ascii-studio"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 text-sm text-[#9297A3] transition-colors hover:text-[#A3FF6F]"
          >
            <Github className="h-4 w-4" />
            <span>github.com/Vivek-Nidhi/ascii-studio</span>
          </a>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]">Studio</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#9297A3]">
            <li>
              <Link to="/" className="transition-colors hover:text-[#F5F5F5]">
                Home
              </Link>
            </li>
            <li>
              <Link to="/image" className="transition-colors hover:text-[#F5F5F5]">
                Image Converter
              </Link>
            </li>
            <li>
              <Link to="/video" className="transition-colors hover:text-[#F5F5F5]">
                Video Converter
              </Link>
            </li>
            <li>
              <Link to="/about" className="transition-colors hover:text-[#F5F5F5]">
                About & Architecture
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]">Stack</h3>
          <ul className="mt-3 space-y-2 font-mono text-xs text-[#9297A3]">
            <li>React 18 + TypeScript + Vite</li>
            <li>Tailwind CSS + Framer Motion</li>
            <li>FastAPI + Python + Pydantic</li>
            <li>OpenCV + NumPy + Pillow</li>
            <li>FFmpeg Video Encoding</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/[0.05] px-4 py-4 text-center text-xs text-[#9297A3]">
        © {new Date().getFullYear()} ASCII Studio. Built for creative experimentation with pixels and characters.
      </div>
    </footer>
  );
}
