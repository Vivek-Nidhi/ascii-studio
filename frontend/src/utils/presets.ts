import type {
  AsciiPreset,
  AsciiStyleId,
  ImageConversionSettings,
  SampleImageItem,
  StyleInfo,
  VideoConversionSettings,
} from '../types';

export const DEFAULT_STYLES: StyleInfo[] = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'Balanced grayscale character mapping with crisp monochrome contrast.',
    default_ramp: '@%#*+=-:. ',
    default_fg: '#F5F5F5',
    default_bg: '#08090D',
    uses_source_color: false,
    accent_color: '#F5F5F5',
  },
  {
    id: 'colored',
    name: 'Colored',
    description: 'Preserves source RGB tones on each individual character.',
    default_ramp: '@%#*+=-:. ',
    default_fg: '#FFFFFF',
    default_bg: '#08090D',
    uses_source_color: true,
    accent_color: '#00D9FF',
  },
  {
    id: 'matrix',
    name: 'Matrix',
    description: 'Phosphor digital rain green with luminance-scaled terminal glow.',
    default_ramp: '01#@%*+=:. ',
    default_fg: '#39FF6F',
    default_bg: '#030A05',
    uses_source_color: false,
    accent_color: '#A3FF6F',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    description: 'Electric cyan, magenta, and ultraviolet gradient character shading.',
    default_ramp: '@#%$*+=-:. ',
    default_fg: '#00D9FF',
    default_bg: '#080512',
    uses_source_color: false,
    accent_color: '#A855F7',
  },
  {
    id: 'gradient',
    name: 'Gradient',
    description: 'High-density 70-character ramp for smooth tonal transitions.',
    default_ramp: "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ",
    default_fg: '#E2F1FF',
    default_bg: '#08090D',
    uses_source_color: false,
    accent_color: '#7DD3FC',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Ultra-clean 6-character palette with stark architectural clarity.',
    default_ramp: '@#+=. ',
    default_fg: '#F0F2F5',
    default_bg: '#08090D',
    uses_source_color: false,
    accent_color: '#CBD5E1',
  },
  {
    id: 'blocks',
    name: 'Blocks',
    description: 'Unicode block density glyphs for bold halftone shading.',
    default_ramp: '█▓▒░ ',
    default_fg: '#A3FF6F',
    default_bg: '#08090D',
    uses_source_color: false,
    accent_color: '#A3FF6F',
  },
  {
    id: 'binary',
    name: 'Binary',
    description: 'Pure 0 and 1 digital representation weighted by pixel luminance.',
    default_ramp: '10',
    default_fg: '#00D9FF',
    default_bg: '#05080D',
    uses_source_color: false,
    accent_color: '#00D9FF',
  },
  {
    id: 'retro',
    name: 'Retro Terminal',
    description: 'Vintage CRT amber phosphor shading with warm nostalgic glow.',
    default_ramp: '@%#*+=-:. ',
    default_fg: '#FFB000',
    default_bg: '#0C0802',
    uses_source_color: false,
    accent_color: '#FFB000',
  },
  {
    id: 'custom',
    name: 'Custom',
    description: 'Supply your own custom character ramp and color palette.',
    default_ramp: '@%#*+=-:. ',
    default_fg: '#A3FF6F',
    default_bg: '#08090D',
    uses_source_color: false,
    accent_color: '#A855F7',
  },
];

export const DEFAULT_IMAGE_SETTINGS: ImageConversionSettings = {
  width: 110,
  style: 'classic',
  brightness: 0,
  contrast: 1.05,
  invert: false,
  grayscale: false,
  reverse_ramp: false,
  custom_ramp: '',
  preserve_color: null,
  color_intensity: 1.15,
  foreground_color: '#F5F5F5',
  background_color: '#08090D',
  char_aspect_ratio: 0.52,
  font_size: 12,
  letter_spacing: 0,
  line_spacing: 1,
  density: 1.0,
  social_preset: 'original',
};

export const DEFAULT_VIDEO_SETTINGS: VideoConversionSettings = {
  fps: 10,
  width: 80,
  style: 'matrix',
  brightness: 0,
  contrast: 1.12,
  invert: false,
  grayscale: false,
  reverse_ramp: false,
  custom_ramp: '',
  preserve_color: null,
  color_intensity: 1.2,
  foreground_color: '#39FF6F',
  background_color: '#030A05',
  font_size: 11,
  export_format: 'mp4',
};

export const TRENDING_PRESETS: AsciiPreset[] = [
  {
    id: 'matrix-green',
    name: 'Matrix Green',
    tag: 'Trending',
    settings: {
      style: 'matrix',
      width: 110,
      contrast: 1.25,
      brightness: 0.02,
      color_intensity: 1.3,
      foreground_color: '#39FF6F',
      background_color: '#030A05',
      preserve_color: false,
    },
  },
  {
    id: 'cyberpunk-neon',
    name: 'Cyberpunk Neon',
    tag: 'Vibrant',
    settings: {
      style: 'cyberpunk',
      width: 116,
      contrast: 1.22,
      brightness: 0.03,
      color_intensity: 1.35,
      foreground_color: '#00D9FF',
      background_color: '#080512',
      preserve_color: false,
    },
  },
  {
    id: 'dark-terminal',
    name: 'Dark Terminal',
    settings: {
      style: 'classic',
      width: 100,
      contrast: 1.3,
      brightness: -0.02,
      foreground_color: '#A3FF6F',
      background_color: '#08090D',
      preserve_color: false,
    },
  },
  {
    id: 'retro-amber',
    name: 'Retro Amber',
    settings: {
      style: 'retro',
      width: 105,
      contrast: 1.18,
      color_intensity: 1.2,
      foreground_color: '#FFB000',
      background_color: '#0C0802',
      preserve_color: false,
    },
  },
  {
    id: 'white-minimal',
    name: 'White Minimal',
    settings: {
      style: 'minimal',
      width: 90,
      contrast: 1.35,
      foreground_color: '#F5F5F5',
      background_color: '#08090D',
      preserve_color: false,
    },
  },
  {
    id: 'color-portrait',
    name: 'Color Portrait',
    settings: {
      style: 'colored',
      width: 120,
      contrast: 1.15,
      brightness: 0.04,
      color_intensity: 1.4,
      background_color: '#08090D',
      preserve_color: true,
    },
  },
  {
    id: 'high-contrast',
    name: 'High Contrast',
    settings: {
      style: 'blocks',
      width: 96,
      contrast: 1.6,
      foreground_color: '#F5F5F5',
      background_color: '#08090D',
      preserve_color: false,
    },
  },
  {
    id: 'dense-portrait',
    name: 'Dense Portrait',
    settings: {
      style: 'gradient',
      width: 150,
      contrast: 1.18,
      font_size: 10,
      foreground_color: '#E2F1FF',
      background_color: '#08090D',
      preserve_color: false,
    },
  },
];

export const SAMPLE_GALLERY: SampleImageItem[] = [
  {
    id: 'neon-planet',
    title: 'Neon Planet',
    description: 'Ringed celestial sphere with sharp rim lighting',
    path: '/samples/neon-planet.png',
    recommendedStyle: 'cyberpunk',
  },
  {
    id: 'cyber-visor',
    title: 'Cyber Visor',
    description: 'High-contrast geometric mask for crisp glyphs',
    path: '/samples/cyber-visor.png',
    recommendedStyle: 'matrix',
  },
  {
    id: 'synth-horizon',
    title: 'Synth Horizon',
    description: 'Layered mountain silhouettes against a warm sun',
    path: '/samples/synth-horizon.png',
    recommendedStyle: 'colored',
  },
  {
    id: 'ascii-spiral',
    title: 'Wave Spiral',
    description: 'Smooth radial gradients ideal for dense ramps',
    path: '/samples/ascii-spiral.png',
    recommendedStyle: 'classic',
  },
];

const CUSTOM_PRESETS_KEY = 'ascii_studio_custom_presets_v1';

export function loadCustomPresets(): AsciiPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomPresets(presets: AsciiPreset[]): void {
  try {
    localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getRandomStyleSettings(styles: StyleInfo[] = DEFAULT_STYLES): Partial<ImageConversionSettings> {
  const pool = styles.filter((s) => s.id !== 'custom');
  const picked = pool[Math.floor(Math.random() * pool.length)] || DEFAULT_STYLES[0];
  const widths = [80, 96, 110, 128, 140];
  return {
    style: picked.id as AsciiStyleId,
    width: widths[Math.floor(Math.random() * widths.length)],
    contrast: Number((0.95 + Math.random() * 0.55).toFixed(2)),
    brightness: Number((-0.08 + Math.random() * 0.16).toFixed(2)),
    invert: Math.random() < 0.18,
    reverse_ramp: false,
    grayscale: false,
    preserve_color: picked.uses_source_color ? true : Math.random() < 0.25,
    color_intensity: Number((1.0 + Math.random() * 0.55).toFixed(2)),
    foreground_color: picked.default_fg,
    background_color: picked.default_bg,
  };
}
