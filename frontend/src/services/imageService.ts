import { apiClient } from './api';
import type {
  ImageConversionSettings,
  ImageConvertResponse,
  ImageExportFormat,
} from '../types';

function appendImageFormFields(form: FormData, file: File, settings: ImageConversionSettings): void {
  form.append('file', file);
  form.append('width', String(settings.width));
  form.append('style', settings.style);
  form.append('brightness', String(settings.brightness));
  form.append('contrast', String(settings.contrast));
  form.append('invert', String(settings.invert));
  form.append('grayscale', String(settings.grayscale));
  form.append('reverse_ramp', String(settings.reverse_ramp));
  if (settings.custom_ramp.trim().length > 0) {
    form.append('custom_ramp', settings.custom_ramp);
  }
  if (settings.preserve_color !== null) {
    form.append('preserve_color', String(settings.preserve_color));
  }
  form.append('color_intensity', String(settings.color_intensity));
  if (settings.foreground_color) {
    form.append('foreground_color', settings.foreground_color);
  }
  if (settings.background_color) {
    form.append('background_color', settings.background_color);
  }
  form.append('char_aspect_ratio', String(settings.char_aspect_ratio));
  form.append('font_size', String(settings.font_size));
  form.append('letter_spacing', String(settings.letter_spacing));
  form.append('line_spacing', String(settings.line_spacing));
  form.append('density', String(settings.density));
  form.append('social_preset', settings.social_preset);
}

export async function convertImage(
  file: File,
  settings: ImageConversionSettings,
  signal?: AbortSignal
): Promise<ImageConvertResponse> {
  const form = new FormData();
  appendImageFormFields(form, file, settings);
  form.append('include_rendered_image', 'true');
  form.append('include_color_html', 'false');

  const res = await apiClient.post<ImageConvertResponse>('/api/image/convert', form, {
    signal,
  });
  return res.data;
}

export async function exportImage(
  file: File,
  settings: ImageConversionSettings,
  format: ImageExportFormat
): Promise<{ blob: Blob; filename: string }> {
  const form = new FormData();
  appendImageFormFields(form, file, settings);
  form.append('export_format', format);

  const res = await apiClient.post<Blob>('/api/image/export', form, {
    responseType: 'blob',
  });

  const disposition = (res.headers['content-disposition'] as string | undefined) || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'ascii-studio';
  const fallbackName = `${baseName}-${settings.style}.${format}`;

  return {
    blob: res.data,
    filename: match?.[1] || fallbackName,
  };
}
