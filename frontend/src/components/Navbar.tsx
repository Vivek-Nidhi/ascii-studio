import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Github, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/image', label: 'Image Converter', end: false },
  { to: '/video', label: 'Video Converter', end: false },
  { to: '/about', label: 'About', end: false },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#08090D]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="group flex items-center gap-2.5 focus:outline-none">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#A3FF6F]/30 bg-[#111318] font-mono text-[10px] font-semibold leading-[1.05] text-[#A3FF6F] transition-colors group-hover:border-[#A3FF6F]/60">
            <div className="flex flex-col items-center">
              <span>@#*</span>
              <span className="text-[#00D9FF]">+=:</span>
            </div>
          </div>
          <span className="font-display text-lg font-semibold tracking-tight text-[#F5F5F5]">
            ASCII<span className="text-[#A3FF6F]"> Studio</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white/[0.07] text-[#F5F5F5]'
                    : 'text-[#9297A3] hover:bg-white/[0.04] hover:text-[#F5F5F5]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <a
            href="https://github.com/Vivek-Nidhi/ascii-studio"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#111318] px-3 py-1.5 text-sm text-[#9297A3] transition-colors hover:border-white/[0.16] hover:text-[#F5F5F5]"
          >
            <Github className="h-4 w-4" />
            <span>GitHub</span>
          </a>
          <Link
            to="/image"
            className="rounded-lg bg-[#A3FF6F] px-3.5 py-1.5 text-sm font-semibold text-[#08090D] transition-transform hover:brightness-105 active:scale-[0.98]"
          >
            Launch Studio
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] text-[#F5F5F5] md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden border-t border-white/[0.06] bg-[#111318] md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1 px-4 py-3">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive ? 'bg-white/[0.08] text-[#A3FF6F]' : 'text-[#9297A3] hover:text-[#F5F5F5]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <a
                href="https://github.com/Vivek-Nidhi/ascii-studio"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#9297A3] hover:text-[#F5F5F5]"
              >
                <Github className="h-4 w-4" />
                GitHub
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
