import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { SAMPLE_GALLERY } from '../utils/presets';
import type { SampleImageItem } from '../types';

interface SampleGalleryProps {
  onSelectSample: (file: File, sample: SampleImageItem) => void;
}

export function SampleGallery({ onSelectSample }: SampleGalleryProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleLoad = async (sample: SampleImageItem) => {
    setLoadingId(sample.id);
    try {
      const response = await fetch(sample.path);
      const blob = await response.blob();
      const file = new File([blob], `${sample.id}.png`, { type: 'image/png' });
      onSelectSample(file, sample);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5 text-xs font-medium text-[#9297A3]">
        <Sparkles className="h-3.5 w-3.5 text-[#A3FF6F]" />
        <span>Try an original sample</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {SAMPLE_GALLERY.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => void handleLoad(sample)}
            disabled={loadingId !== null}
            className="group relative overflow-hidden rounded-lg border border-white/[0.08] bg-[#111318] text-left transition-colors hover:border-[#A3FF6F]/50 disabled:opacity-60"
          >
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#08090D]">
              <img
                src={sample.path}
                alt={sample.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5">
              <span className="truncate text-[11px] font-medium text-[#F5F5F5]">
                {sample.title}
              </span>
              {loadingId === sample.id && (
                <Loader2 className="h-3 w-3 shrink-0 animate-spin text-[#A3FF6F]" />
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
