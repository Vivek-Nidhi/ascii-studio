import type { AsciiStyleId, StyleInfo } from '../types';

interface StyleSelectorProps {
  styles: StyleInfo[];
  selected: AsciiStyleId;
  onSelect: (styleId: AsciiStyleId) => void;
}

export function StyleSelector({ styles, selected, onSelect }: StyleSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="ASCII style selector">
      {styles.map((style) => {
        const isActive = style.id === selected;
        return (
          <button
            key={style.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onSelect(style.id)}
            title={style.description}
            className={`group flex flex-col items-start rounded-lg border px-3 py-2.5 text-left transition-all ${
              isActive
                ? 'border-[#A3FF6F]/60 bg-[#A3FF6F]/[0.09] text-[#F5F5F5]'
                : 'border-white/[0.07] bg-[#111318] text-[#9297A3] hover:border-white/[0.16] hover:text-[#F5F5F5]'
            }`}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold">{style.name}</span>
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/20"
                style={{ backgroundColor: style.accent_color }}
              />
            </div>
            <span className="mt-1 w-full truncate font-mono text-[10px] opacity-65">
              {style.default_ramp.slice(0, 10)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
