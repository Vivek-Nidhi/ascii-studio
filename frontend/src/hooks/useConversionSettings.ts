import { useCallback, useEffect, useState } from 'react';
import type { AsciiPreset, AsciiStyleId, ImageConversionSettings, StyleInfo } from '../types';
import {
  DEFAULT_IMAGE_SETTINGS,
  DEFAULT_STYLES,
  getRandomStyleSettings,
  loadCustomPresets,
  saveCustomPresets,
} from '../utils/presets';

export function useConversionSettings(styles: StyleInfo[] = DEFAULT_STYLES) {
  const [settings, setSettings] = useState<ImageConversionSettings>(DEFAULT_IMAGE_SETTINGS);
  const [customPresets, setCustomPresets] = useState<AsciiPreset[]>(() => loadCustomPresets());

  useEffect(() => {
    saveCustomPresets(customPresets);
  }, [customPresets]);

  const updateSetting = useCallback(
    <K extends keyof ImageConversionSettings>(key: K, value: ImageConversionSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const selectStyle = useCallback(
    (styleId: AsciiStyleId) => {
      const def = styles.find((s) => s.id === styleId) || DEFAULT_STYLES.find((s) => s.id === styleId);
      setSettings((prev) => ({
        ...prev,
        style: styleId,
        foreground_color: def?.default_fg ?? prev.foreground_color,
        background_color: def?.default_bg ?? prev.background_color,
        preserve_color: def ? def.uses_source_color : prev.preserve_color,
        custom_ramp: styleId === 'custom' && !prev.custom_ramp ? '@%#*+=-:. ' : prev.custom_ramp,
      }));
    },
    [styles]
  );

  const applyPreset = useCallback((preset: AsciiPreset) => {
    setSettings((prev) => ({
      ...prev,
      ...preset.settings,
    }));
  }, []);

  const savePreset = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const newPreset: AsciiPreset = {
        id: `custom-${Date.now()}`,
        name: trimmed,
        isCustom: true,
        settings: { ...settings },
      };
      setCustomPresets((prev) => [newPreset, ...prev].slice(0, 12));
    },
    [settings]
  );

  const deleteCustomPreset = useCallback((id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const randomize = useCallback(() => {
    const randomSettings = getRandomStyleSettings(styles);
    setSettings((prev) => ({ ...prev, ...randomSettings }));
  }, [styles]);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_IMAGE_SETTINGS);
  }, []);

  return {
    settings,
    setSettings,
    updateSetting,
    selectStyle,
    applyPreset,
    customPresets,
    savePreset,
    deleteCustomPreset,
    randomize,
    resetSettings,
  };
}
