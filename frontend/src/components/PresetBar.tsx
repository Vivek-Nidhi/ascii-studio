import { useState } from 'react';
import { Bookmark, Shuffle, Trash2 } from 'lucide-react';
import { TRENDING_PRESETS } from '../utils/presets';
import type { AsciiPreset } from '../types';

interface PresetBarProps {
  customPresets: AsciiPreset[];
  onApply: (preset: AsciiPreset) => void;
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
  onRandomize: () => void;
}

export function PresetBar({
  customPresets,
  onApply,
  onSavePreset,
  onDeletePreset,
  onRandomize,
}: PresetBarProps) {
  const [presetName, setPresetName] = useState('');
  const [showSave, setShowSave] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    onSavePreset(presetName);
    setPresetName('');
    setShowSave(false);
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-white/[0.07] bg-[#111318] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#9297A3]">
          Presets
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRandomize}
            className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#171A21] px-2.5 py-1 text-[11px] font-medium text-[#00D9FF] transition-colors hover:border-[#00D9FF]/40"
          >
            <Shuffle className="h-3 w-3" />
            Randomize
          </button>
          <button
            type="button"
            onClick={() => setShowSave((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#171A21] px-2.5 py-1 text-[11px] font-medium text-[#F5F5F5] transition-colors hover:border-white/[0.2]"
          >
            <Bookmark className="h-3 w-3 text-[#A3FF6F]" />
            Save
          </button>
        </div>
      </div>

      {showSave && (
        <form onSubmit={handleSave} className="flex gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Preset name..."
            maxLength={28}
            className="flex-1 rounded-md border border-white/[0.1] bg-[#08090D] px-2.5 py-1.5 text-xs text-[#F5F5F5] placeholder-[#9297A3]/60 focus:border-[#A3FF6F]/60 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-md bg-[#A3FF6F] px-3 py-1.5 text-xs font-semibold text-[#08090D]"
          >
            Save
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-1.5">
        {TRENDING_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onApply(preset)}
            className="rounded-md border border-white/[0.07] bg-[#171A21] px-2.5 py-1 text-[11px] font-medium text-[#F5F5F5] transition-colors hover:border-[#A3FF6F]/50 hover:text-[#A3FF6F]"
          >
            {preset.name}
          </button>
        ))}

        {customPresets.map((preset) => (
          <div
            key={preset.id}
            className="inline-flex items-center overflow-hidden rounded-md border border-[#A855F7]/35 bg-[#A855F7]/10"
          >
            <button
              type="button"
              onClick={() => onApply(preset)}
              className="px-2 py-1 text-[11px] font-medium text-[#E9D5FF] hover:bg-[#A855F7]/20"
            >
              {preset.name}
            </button>
            <button
              type="button"
              onClick={() => onDeletePreset(preset.id)}
              className="border-l border-[#A855F7]/25 px-1.5 py-1 text-[#E9D5FF]/70 hover:text-red-300"
              aria-label={`Delete preset ${preset.name}`}
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
