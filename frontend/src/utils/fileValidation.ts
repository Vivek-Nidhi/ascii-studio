export const ACCEPTED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
export const MAX_IMAGE_SIZE_MB = 15;

export const ACCEPTED_VIDEO_EXTENSIONS = ['.mp4', '.mov', '.avi', '.webm'];
export const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/avi', 'video/webm'];
export const MAX_VIDEO_SIZE_MB = 100;

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function getFileExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  return dot >= 0 ? filename.slice(dot).toLowerCase() : '';
}

export function validateImageFile(file: File, maxMb = MAX_IMAGE_SIZE_MB): ValidationResult {
  if (!file || file.size === 0) {
    return { valid: false, error: 'Selected image file is empty.' };
  }
  const ext = getFileExtension(file.name);
  if (!ACCEPTED_IMAGE_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `Unsupported image format "${ext || 'unknown'}". Please use PNG, JPG, JPEG, or WEBP.`,
    };
  }
  if (file.type && !ACCEPTED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
    return {
      valid: false,
      error: `Unsupported MIME type "${file.type}". Please upload a valid PNG, JPG, or WEBP image.`,
    };
  }
  if (file.size > maxMb * 1024 * 1024) {
    return {
      valid: false,
      error: `Image exceeds the ${maxMb} MB upload limit.`,
    };
  }
  return { valid: true };
}

export function validateVideoFile(file: File, maxMb = MAX_VIDEO_SIZE_MB): ValidationResult {
  if (!file || file.size === 0) {
    return { valid: false, error: 'Selected video file is empty.' };
  }
  const ext = getFileExtension(file.name);
  if (!ACCEPTED_VIDEO_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `Unsupported video format "${ext || 'unknown'}". Please use MP4, MOV, AVI, or WEBM.`,
    };
  }
  if (file.size > maxMb * 1024 * 1024) {
    return {
      valid: false,
      error: `Video exceeds the ${maxMb} MB upload limit.`,
    };
  }
  return { valid: true };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
