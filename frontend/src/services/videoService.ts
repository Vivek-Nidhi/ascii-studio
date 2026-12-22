import { apiClient, buildApiUrl } from './api';
import type {
  VideoConversionSettings,
  VideoConvertResponse,
  VideoPreviewResponse,
  VideoStatusResponse,
} from '../types';

export async function startVideoConversion(
  file: File,
  settings: VideoConversionSettings
): Promise<VideoConvertResponse> {
  const form = new FormData();
  form.append('file', file);
  form.append('fps', String(settings.fps));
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
  form.append('font_size', String(settings.font_size));
  form.append('export_format', settings.export_format);

  const res = await apiClient.post<VideoConvertResponse>('/api/video/convert', form, {
    timeout: 180000,
  });
  return res.data;
}

export async function getVideoJobStatus(jobId: string): Promise<VideoStatusResponse> {
  const res = await apiClient.get<VideoStatusResponse>(`/api/video/status/${jobId}`);
  return res.data;
}

export async function getVideoPreviewFrame(
  jobId: string,
  frameIndex = -1
): Promise<VideoPreviewResponse> {
  const res = await apiClient.get<VideoPreviewResponse>(`/api/video/preview/${jobId}`, {
    params: { frame: frameIndex },
  });
  return res.data;
}

export async function cancelVideoJob(jobId: string): Promise<void> {
  await apiClient.post(`/api/video/cancel/${jobId}`);
}

export function getVideoDownloadUrl(jobId: string, inline = false): string {
  return buildApiUrl(`/api/video/download/${jobId}${inline ? '?inline=true' : ''}`);
}

export async function downloadVideoBlob(jobId: string, fallbackName: string): Promise<{ blob: Blob; filename: string }> {
  const res = await apiClient.get<Blob>(`/api/video/download/${jobId}`, {
    responseType: 'blob',
    timeout: 120000,
  });
  const disposition = (res.headers['content-disposition'] as string | undefined) || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  return {
    blob: res.data,
    filename: match?.[1] || fallbackName,
  };
}
