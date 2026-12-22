export type AsciiStyleId =
  | 'classic'
  | 'colored'
  | 'matrix'
  | 'cyberpunk'
  | 'gradient'
  | 'minimal'
  | 'blocks'
  | 'binary'
  | 'retro'
  | 'custom';

export type SocialAspectPreset = 'original' | 'square' | 'portrait' | 'landscape';

export type ImageExportFormat = 'png' | 'txt';
export type VideoExportFormat = 'mp4' | 'webm' | 'gif';
export type PreviewMode = 'ascii' | 'original' | 'split';

export interface StyleInfo {
  id: AsciiStyleId;
  name: string;
  description: string;
  default_ramp: string;
  default_fg: string;
  default_bg: string;
  uses_source_color: boolean;
  accent_color: string;
}

export interface HealthResponse {
  status: string;
  python_version: string;
  opencv_available: boolean;
  opencv_version?: string | null;
  pillow_version?: string | null;
  numpy_version?: string | null;
  ffmpeg_available: boolean;
  ffmpeg_source?: string | null;
  supported_video_formats: VideoExportFormat[];
  supported_codecs: Record<string, boolean>;
  limits: {
    max_image_size_mb: number;
    max_video_size_mb: number;
    max_video_duration_seconds: number;
    max_video_frames: number;
    max_ascii_width: number;
    min_ascii_width: number;
  };
}

export interface ImageConversionSettings {
  width: number;
  style: AsciiStyleId;
  brightness: number;
  contrast: number;
  invert: boolean;
  grayscale: boolean;
  reverse_ramp: boolean;
  custom_ramp: string;
  preserve_color: boolean | null;
  color_intensity: number;
  foreground_color: string;
  background_color: string;
  char_aspect_ratio: number;
  font_size: number;
  letter_spacing: number;
  line_spacing: number;
  density: number;
  social_preset: SocialAspectPreset;
}

export interface ImageMetadata {
  original_width: number;
  original_height: number;
  original_format: string;
  ascii_cols: number;
  ascii_rows: number;
  rendered_width?: number | null;
  rendered_height?: number | null;
  style: string;
  character_ramp: string;
  processing_ms: number;
}

export interface ImageConvertResponse {
  ascii_text: string;
  rendered_image_base64: string | null;
  color_matrix_sample: string[][] | null;
  foreground_color: string;
  background_color: string;
  uses_source_color: boolean;
  metadata: ImageMetadata;
}

export type JobStatus =
  | 'queued'
  | 'processing'
  | 'encoding'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface VideoMetadata {
  duration_seconds: number;
  original_width: number;
  original_height: number;
  original_fps: number;
  output_fps: number;
  estimated_frames: number;
  output_width?: number | null;
  output_height?: number | null;
  export_format: VideoExportFormat;
}

export interface VideoConversionSettings {
  fps: number;
  width: number;
  style: AsciiStyleId;
  brightness: number;
  contrast: number;
  invert: boolean;
  grayscale: boolean;
  reverse_ramp: boolean;
  custom_ramp: string;
  preserve_color: boolean | null;
  color_intensity: number;
  foreground_color: string;
  background_color: string;
  font_size: number;
  export_format: VideoExportFormat;
}

export interface VideoConvertResponse {
  job_id: string;
  status: JobStatus;
  metadata: VideoMetadata;
}

export interface VideoStatusResponse {
  job_id: string;
  status: JobStatus;
  progress: number;
  frames_processed: number;
  total_frames: number;
  stage: string;
  error?: string | null;
  metadata?: VideoMetadata | null;
  preview_available: boolean;
  preview_frame_count: number;
  download_ready: boolean;
  export_format: VideoExportFormat;
  elapsed_seconds: number;
  file_size_bytes?: number | null;
}

export interface VideoPreviewResponse {
  job_id: string;
  frame_index: number;
  total_preview_frames: number;
  image_base64: string;
}

export interface AsciiPreset {
  id: string;
  name: string;
  tag?: string;
  isCustom?: boolean;
  settings: Partial<ImageConversionSettings>;
}

export interface SampleImageItem {
  id: string;
  title: string;
  description: string;
  path: string;
  recommendedStyle: AsciiStyleId;
}
