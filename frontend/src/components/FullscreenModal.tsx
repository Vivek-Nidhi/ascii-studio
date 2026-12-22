import { useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface FullscreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  imageSrc: string | null;
  asciiText: string | null;
  foregroundColor: string;
  backgroundColor: string;
}

export function FullscreenModal({
  isOpen,
  onClose,
  title,
  imageSrc,
  asciiText,
  foregroundColor,
  backgroundColor,
}: FullscreenModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex flex-col bg-[#08090D]/96 p-4 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen ASCII preview"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#F5F5F5]">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#171A21] px-3 py-1.5 text-xs text-[#F5F5F5] hover:border-white/[0.25]"
            >
              <X className="h-4 w-4" />
              Close (Esc)
            </button>
          </div>
          <div
            className="flex flex-1 items-center justify-center overflow-auto rounded-2xl border border-white/[0.08] p-4"
            style={{ backgroundColor }}
          >
            {imageSrc ? (
              <img src={imageSrc} alt={title} className="max-h-full max-w-full object-contain" />
            ) : asciiText ? (
              <pre
                className="whitespace-pre font-mono text-[10px] leading-[1.08]"
                style={{ color: foregroundColor }}
              >
                {asciiText}
              </pre>
            ) : null}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
