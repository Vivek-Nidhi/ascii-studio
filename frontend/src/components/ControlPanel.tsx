import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { StyleSelector } from './StyleSelector';
import type {
  AsciiStyleId,
  ImageConversionSettings,
  SocialAspectPreset,
  StyleInfo,
} from '../types';

interface ControlPanelProps {
  styles: StyleInfo[];
  settings: ImageConversionSettings;
  onUpdate: <K extends keyof ImageConversionSettings>(key: K, value: ImageConversionSettings[K]) => void;
  onSelectStyle: (style: AsciiStyleId) => void;
  onReset: () => void;
}

interface SliderRowProps {
  label: string;
  value: number;
  displayValue: string;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  id: string;
}

function SliderRow({ label, value, displayValue, min, max, step, onChange, id }: SliderRowProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={id} className="text-[#9297A3]">
          {label}
        </label>
        <span className="font-mono text-[11px] text-[#F5F5F5]">{displayValue}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider"
      />
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  id: string;
}

function ToggleRow({ label, checked, onChange, id }: ToggleRowProps) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center justify-between py-1 text-xs">
      <span className="text-[#9297A3]">{label}</span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 rounded-full transition-colors ${
          checked ? 'bg-[#A3FF6F]' : 'bg-white/[0.12]'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-[#08090D] transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  );
}

const SOCIAL_PRESETS: Array<{ id: SocialAspectPreset; label: string }> = [
  { id: 'original', label: 'Original' },
  { id: 'square', label: '1:1' },
  { id: 'portrait', label: '4:5' },
  { id: 'landscape', label: '16:9' },
];

export function ControlPanel({
  styles,
  settings,
  onUpdate,
  onSelectStyle,
  onReset,
}: ControlPanelProps) {
  const activeStyle = styles.find((s) => s.id === settings.style);
  const preserveColorValue =
    settings.preserve_color !== null
      ? settings.preserve_color
      : Boolean(activeStyle?.uses_source_color);

  return (
    <div className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#171A21] p-4">
      <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#A3FF6F]" />
          <h2 className="font-display text-sm font-semibold text-[#F5F5F5]">Controls</h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[#9297A3] transition-colors hover:bg-white/[0.06] hover:text-[#F5F5F5]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Style */}
      <section className="space-y-2.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#9297A3]">
          ASCII Style
        </h3>
        <StyleSelector styles={styles} selected={settings.style} onSelect={onSelectStyle} />
      </section>

      {/* Conversion Controls */}
      <section className="space-y-3 border-t border-white/[0.06] pt-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#9297A3]">
          Geometry & Characters
        </h3>

        <SliderRow
          id="ctrl-width"
          label="ASCII Width"
          value={settings.width}
          displayValue={`${settings.width} cols`}
          min={20}
          max={220}
          step={2}
          onChange={(v) => onUpdate('width', v)}
        />
        <SliderRow
          id="ctrl-density"
          label="Vertical Density"
          value={settings.density}
          displayValue={`${settings.density.toFixed(2)}×`}
          min={0.6}
          max={1.4}
          step={0.05}
          onChange={(v) => onUpdate('density', v)}
        />
        <SliderRow
          id="ctrl-font-size"
          label="Font Size"
          value={settings.font_size}
          displayValue={`${settings.font_size}px`}
          min={6}
          max={24}
          step={1}
          onChange={(v) => onUpdate('font_size', v)}
        />
        <div className="grid grid-cols-2 gap-3">
          <SliderRow
            id="ctrl-letter-spacing"
            label="Char Gap"
            value={settings.letter_spacing}
            displayValue={`${settings.letter_spacing}px`}
            min={0}
            max={6}
            step={1}
            onChange={(v) => onUpdate('letter_spacing', v)}
          />
          <SliderRow
            id="ctrl-line-spacing"
            label="Line Gap"
            value={settings.line_spacing}
            displayValue={`${settings.line_spacing}px`}
            min={0}
            max={8}
            step={1}
            onChange={(v) => onUpdate('line_spacing', v)}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ctrl-custom-ramp" className="block text-xs text-[#9297A3]">
            Character Ramp {settings.style !== 'custom' && <span className="opacity-60">(optional override)</span>}
          </label>
          <input
            id="ctrl-custom-ramp"
            type="text"
            value={settings.custom_ramp}
            onChange={(e) => onUpdate('custom_ramp', e.target.value)}
            placeholder={activeStyle?.default_ramp || '@%#*+=-:. '}
            className="w-full rounded-lg border border-white/[0.1] bg-[#08090D] px-3 py-2 font-mono text-xs text-[#F5F5F5] placeholder-[#9297A3]/45 focus:border-[#A3FF6F]/60 focus:outline-none"
          />
        </div>

        <ToggleRow
          id="ctrl-reverse-ramp"
          label="Reverse character ramp"
          checked={settings.reverse_ramp}
          onChange={(v) => onUpdate('reverse_ramp', v)}
        />
      </section>

      {/* Image Adjustments */}
      <section className="space-y-3 border-t border-white/[0.06] pt-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#9297A3]">
          Image Adjustments
        </h3>
        <SliderRow
          id="ctrl-brightness"
          label="Brightness"
          value={settings.brightness}
          displayValue={`${settings.brightness >= 0 ? '+' : ''}${Math.round(settings.brightness * 100)}%`}
          min={-0.6}
          max={0.6}
          step={0.02}
          onChange={(v) => onUpdate('brightness', v)}
        />
        <SliderRow
          id="ctrl-contrast"
          label="Contrast"
          value={settings.contrast}
          displayValue={`${settings.contrast.toFixed(2)}×`}
          min={0.4}
          max={2.4}
          step={0.05}
          onChange={(v) => onUpdate('contrast', v)}
        />
        <ToggleRow
          id="ctrl-invert"
          label="Invert brightness"
          checked={settings.invert}
          onChange={(v) => onUpdate('invert', v)}
        />
        <ToggleRow
          id="ctrl-grayscale"
          label="Force grayscale"
          checked={settings.grayscale}
          onChange={(v) => onUpdate('grayscale', v)}
        />
      </section>

      {/* Appearance & Colors */}
      <section className="space-y-3 border-t border-white/[0.06] pt-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#9297A3]">
          Appearance & Colors
        </h3>

        <ToggleRow
          id="ctrl-preserve-color"
          label="Preserve original colors"
          checked={preserveColorValue}
          onChange={(v) => onUpdate('preserve_color', v)}
        />

        <SliderRow
          id="ctrl-color-intensity"
          label="Color Intensity"
          value={settings.color_intensity}
          displayValue={`${settings.color_intensity.toFixed(2)}×`}
          min={0.4}
          max={2.0}
          step={0.05}
          onChange={(v) => onUpdate('color_intensity', v)}
        />

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs text-[#9297A3]">
            <span>Foreground</span>
            <div className="flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#08090D] px-2 py-1.5">
              <input
                type="color"
                value={settings.foreground_color}
                onChange={(e) => onUpdate('foreground_color', e.target.value)}
                className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[11px] uppercase text-[#F5F5F5]">
                {settings.foreground_color}
              </span>
            </div>
          </label>

          <label className="space-y-1 text-xs text-[#9297A3]">
            <span>Background</span>
            <div className="flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#08090D] px-2 py-1.5">
              <input
                type="color"
                value={settings.background_color}
                onChange={(e) => onUpdate('background_color', e.target.value)}
                className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[11px] uppercase text-[#F5F5F5]">
                {settings.background_color}
              </span>
            </div>
          </label>
        </div>
      </section>

      {/* Social Framing */}
      <section className="space-y-2.5 border-t border-white/[0.06] pt-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#9297A3]">
          Export Framing
        </h3>
        <div className="grid grid-cols-4 gap-1.5">
          {SOCIAL_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onUpdate('social_preset', preset.id)}
              className={`rounded-lg border py-1.5 font-mono text-[11px] transition-colors ${
                settings.social_preset === preset.id
                  ? 'border-[#A3FF6F]/60 bg-[#A3FF6F]/10 text-[#A3FF6F]'
                  : 'border-white/[0.08] bg-[#111318] text-[#9297A3] hover:text-[#F5F5F5]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
