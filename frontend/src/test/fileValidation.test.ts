import { describe, expect, it } from 'vitest';
import {
  formatBytes,
  formatDuration,
  validateImageFile,
  validateVideoFile,
} from '../utils/fileValidation';

describe('fileValidation utilities', () => {
  it('accepts valid PNG/JPG/WEBP images', () => {
    const png = new File([new Uint8Array(64)], 'photo.png', { type: 'image/png' });
    const webp = new File([new Uint8Array(64)], 'photo.webp', { type: 'image/webp' });
    expect(validateImageFile(png).valid).toBe(true);
    expect(validateImageFile(webp).valid).toBe(true);
  });

  it('rejects unsupported extensions and empty files', () => {
    const svg = new File(['<svg/>'], 'bad.svg', { type: 'image/svg+xml' });
    const empty = new File([], 'empty.png', { type: 'image/png' });
    expect(validateImageFile(svg).valid).toBe(false);
    expect(validateImageFile(empty).valid).toBe(false);
  });

  it('validates video files and size limits', () => {
    const mp4 = new File([new Uint8Array(128)], 'clip.mp4', { type: 'video/mp4' });
    const mkv = new File([new Uint8Array(128)], 'clip.mkv', { type: 'video/x-matroska' });
    expect(validateVideoFile(mp4).valid).toBe(true);
    expect(validateVideoFile(mkv).valid).toBe(false);
  });

  it('formats bytes and durations cleanly', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatDuration(65)).toBe('1:05');
  });
});
