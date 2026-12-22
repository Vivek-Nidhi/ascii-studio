import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Download,
  Film,
  Loader2,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { ProgressBar } from '../components/ProgressBar';
import { StyleSelector } from '../components/StyleSelector';
import { UploadZone } from '../components/UploadZone';
import { VideoPlayer } from '../components/VideoPlayer';
import { useVideoConverter } from '../hooks/useVideoConverter';
import { fetchHealth, fetchStyles } from '../services/api';
import { formatBytes, formatDuration, validateVideoFile } from '../utils/fileValidation';
import { DEFAULT_STYLES, DEFAULT_VIDEO_SETTINGS } from '../utils/presets';
import type {
  AsciiStyleId,
  HealthResponse,
  StyleInfo,
  VideoConversionSettings,
  VideoExportFormat,
} from '../types';

export function VideoConverter() {
  const [styles, setStyles] = useState<StyleInfo[]>(DEFAULT_STYLES);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [originalVideoUrl, setOriginalVideoUrl] = useState<string | null>(null);
  const [settings, setSettings] = useState<VideoConversionSettings>(DEFAULT_VIDEO_SETTINGS);

  const {
    status,
    metadata,
    previewFrameUrl,
    outputInlineUrl,
    isDownloading,
    isActive,
    error,
    startConversion,
    cancel,
    downloadOutput,
    reset,
  } = useVideoConverter();

  useEffect(() => {
    fetchStyles()
      .then((s) => {
        if (s.length > 0) setStyles(s);
      })
      .catch(() => {});
    fetchHealth()
      .then(setHealth)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!file) {
      setOriginalVideoUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setOriginalVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleSelectStyle = (styleId: AsciiStyleId) => {
    const def = styles.find((s) => s.id === styleId);
    setSettings((prev) => ({
      ...prev,
      style: styleId,
      foreground_color: def?.default_fg ?? prev.foreground_color,
      background_color: def?.default_bg ?? prev.background_color,
      preserve_color: def ? def.uses_source_color : prev.preserve_color,
      custom_ramp: styleId === 'custom' && !prev.custom_ramp ? '@%#*+=-:. ' : prev.custom_ramp,
    }));
  };

  const handleFileChange = (nextFile: File) => {
    reset();
    setFile(nextFile);
  };

  const supportedFormats: VideoExportFormat[] = health?.supported_video_formats?.length
    ? health.supported_video_formats
    : ['mp4', 'webm', 'gif'];

  const ffmpegMissing = health !== null && !health.ffmpeg_available;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#00D9FF]">
            Video Workspace
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#F5F5F5] sm:text-3xl">
            Video to ASCII Converter
          </h1>
          <p className="mt-1 text-sm text-[#9297A3]">
            Every video frame is genuinely converted into ASCII characters and re-encoded via FFmpeg.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {status?.download_ready && (
            <button
              type="button"
              disabled={isDownloading}
              onClick={() => void downloadOutput()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#A3FF6F] px-4 py-2.5 text-sm font-semibold text-[#08090D] hover:brightness-105 disabled:opacity-50"
            >
              {isDownloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>Download {status.export_format.toUpperCase()}</span>
            </button>
          )}
          {isActive && (
            <button
              type="button"
              onClick={() => void cancel()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-200 hover:bg-red-500/20"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </div>

      {ffmpegMissing && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            FFmpeg was not detected on the backend. Install FFmpeg or <code>imageio-ffmpeg</code> to enable video export.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Upload + Settings */}
        <div className="space-y-4 lg:col-span-4 xl:col-span-3">
          <UploadZone
            mode="video"
            accept=".mp4,.mov,.avi,.webm,video/mp4,video/quicktime,video/x-msvideo,video/webm"
            formatsLabel="MP4, MOV, AVI, WEBM"
            maxSizeLabel={`${health?.limits.max_video_size_mb ?? 100} MB · ${health?.limits.max_video_duration_seconds ?? 60}s`}
            currentFile={file}
            onFileSelected={handleFileChange}
            validateFile={(f) => validateVideoFile(f, health?.limits.max_video_size_mb ?? 100)}
            compact={Boolean(file)}
          />

          <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#171A21] p-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <h2 className="font-display text-sm font-semibold text-[#F5F5F5]">
                Video Settings
              </h2>
              <button
                type="button"
                onClick={() => setSettings(DEFAULT_VIDEO_SETTINGS)}
                className="inline-flex items-center gap-1 text-[11px] text-[#9297A3] hover:text-[#F5F5F5]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#9297A3]">
                ASCII Style
              </label>
              <StyleSelector
                styles={styles}
                selected={settings.style}
                onSelect={handleSelectStyle}
              />
            </div>

            <div className="space-y-3 border-t border-white/[0.06] pt-3">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="vid-fps" className="text-[#9297A3]">Output FPS</label>
                  <span className="font-mono text-[#F5F5F5]">{settings.fps} fps</span>
                </div>
                <input
                  id="vid-fps"
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={settings.fps}
                  onChange={(e) => setSettings((p) => ({ ...p, fps: Number(e.target.value) }))}
                  className="studio-slider"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="vid-width" className="text-[#9297A3]">ASCII Width</label>
                  <span className="font-mono text-[#F5F5F5]">{settings.width} cols</span>
                </div>
                <input
                  id="vid-width"
                  type="range"
                  min={32}
                  max={140}
                  step={4}
                  value={settings.width}
                  onChange={(e) => setSettings((p) => ({ ...p, width: Number(e.target.value) }))}
                  className="studio-slider"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="vid-font" className="text-[#9297A3]">Font Size</label>
                  <span className="font-mono text-[#F5F5F5]">{settings.font_size}px</span>
                </div>
                <input
                  id="vid-font"
                  type="range"
                  min={7}
                  max={18}
                  step={1}
                  value={settings.font_size}
                  onChange={(e) => setSettings((p) => ({ ...p, font_size: Number(e.target.value) }))}
                  className="studio-slider"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="vid-contrast" className="text-[#9297A3]">Contrast</label>
                  <span className="font-mono text-[#F5F5F5]">{settings.contrast.toFixed(2)}×</span>
                </div>
                <input
                  id="vid-contrast"
                  type="range"
                  min={0.5}
                  max={2.2}
                  step={0.05}
                  value={settings.contrast}
                  onChange={(e) => setSettings((p) => ({ ...p, contrast: Number(e.target.value) }))}
                  className="studio-slider"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="vid-brightness" className="text-[#9297A3]">Brightness</label>
                  <span className="font-mono text-[#F5F5F5]">
                    {settings.brightness >= 0 ? '+' : ''}{Math.round(settings.brightness * 100)}%
                  </span>
                </div>
                <input
                  id="vid-brightness"
                  type="range"
                  min={-0.5}
                  max={0.5}
                  step={0.02}
                  value={settings.brightness}
                  onChange={(e) => setSettings((p) => ({ ...p, brightness: Number(e.target.value) }))}
                  className="studio-slider"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs text-[#9297A3]">Export Format</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['mp4', 'webm', 'gif'] as VideoExportFormat[]).map((fmt) => {
                    const available = supportedFormats.includes(fmt);
                    return (
                      <button
                        key={fmt}
                        type="button"
                        disabled={!available}
                        onClick={() => setSettings((p) => ({ ...p, export_format: fmt }))}
                        className={`rounded-lg border py-1.5 font-mono text-xs uppercase transition-colors ${
                          settings.export_format === fmt
                            ? 'border-[#00D9FF]/60 bg-[#00D9FF]/15 text-[#00D9FF]'
                            : 'border-white/[0.08] bg-[#111318] text-[#9297A3] hover:text-[#F5F5F5]'
                        } disabled:cursor-not-allowed disabled:opacity-35`}
                      >
                        {fmt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="space-y-1 text-[11px] text-[#9297A3]">
                  <span>Foreground</span>
                  <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#08090D] px-2 py-1">
                    <input
                      type="color"
                      value={settings.foreground_color}
                      onChange={(e) => setSettings((p) => ({ ...p, foreground_color: e.target.value }))}
                      className="h-4 w-5 cursor-pointer bg-transparent"
                    />
                    <span className="font-mono text-[10px] uppercase text-[#F5F5F5]">
                      {settings.foreground_color}
                    </span>
                  </div>
                </label>
                <label className="space-y-1 text-[11px] text-[#9297A3]">
                  <span>Background</span>
                  <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#08090D] px-2 py-1">
                    <input
                      type="color"
                      value={settings.background_color}
                      onChange={(e) => setSettings((p) => ({ ...p, background_color: e.target.value }))}
                      className="h-4 w-5 cursor-pointer bg-transparent"
                    />
                    <span className="font-mono text-[10px] uppercase text-[#F5F5F5]">
                      {settings.background_color}
                    </span>
                  </div>
                </label>
              </div>
            </div>

            <button
              type="button"
              disabled={!file || isActive || ffmpegMissing}
              onClick={() => file && void startConversion(file, settings)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF6F] py-2.5 text-sm font-semibold text-[#08090D] transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isActive ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Convert Video to ASCII</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Players + Progress + Metadata */}
        <div className="space-y-5 lg:col-span-8 xl:col-span-9">
          {status && (
            <ProgressBar
              progress={status.progress}
              stage={status.stage}
              framesProcessed={status.frames_processed}
              totalFrames={status.total_frames}
              elapsedSeconds={status.elapsed_seconds}
              status={status.status}
            />
          )}

          {!originalVideoUrl ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center">
              <div className="mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#171A21] text-[#00D9FF]">
                <Film className="h-6 w-6" />
              </div>
              <h2 className="font-display text-lg font-semibold text-[#F5F5F5]">
                Upload a video to begin
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#9297A3]">
                Supported formats include MP4, MOV, AVI, and WEBM. For fast conversions, start with
                a short 3–15 second clip at 8–12 FPS.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              <VideoPlayer src={originalVideoUrl} label="Original Video" accent="#00D9FF" />

              {outputInlineUrl && status ? (
                <VideoPlayer
                  src={outputInlineUrl}
                  label="ASCII Video Output"
                  accent="#A3FF6F"
                  isGif={status.export_format === 'gif'}
                />
              ) : (
                <div className="flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#08090D]">
                  <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2 text-xs">
                    <span className="font-medium text-[#F5F5F5]">ASCII Preview</span>
                    <span className="font-mono text-[11px] text-[#9297A3]">
                      {isActive ? 'Live frame preview' : 'Waiting to convert'}
                    </span>
                  </div>
                  <div className="flex aspect-video items-center justify-center p-3">
                    {previewFrameUrl ? (
                      <img
                        src={previewFrameUrl}
                        alt="Live converted ASCII video frame preview"
                        className="max-h-full max-w-full rounded object-contain"
                      />
                    ) : (
                      <p className="max-w-xs text-center text-xs leading-relaxed text-[#9297A3]">
                        Click <strong className="text-[#A3FF6F]">Convert Video to ASCII</strong> to
                        extract frames, convert them to characters, and encode your output video.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {metadata && (
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/[0.07] bg-[#111318] p-4 font-mono text-xs sm:grid-cols-4">
              <div>
                <span className="block text-[10px] uppercase text-[#9297A3]">Duration</span>
                <span className="mt-0.5 block text-[#F5F5F5]">
                  {formatDuration(metadata.duration_seconds)} ({metadata.duration_seconds.toFixed(1)}s)
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#9297A3]">Source</span>
                <span className="mt-0.5 block text-[#F5F5F5]">
                  {metadata.original_width}×{metadata.original_height} @ {metadata.original_fps} fps
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#9297A3]">Output</span>
                <span className="mt-0.5 block text-[#A3FF6F]">
                  {metadata.output_width && metadata.output_height
                    ? `${metadata.output_width}×${metadata.output_height}`
                    : `${metadata.estimated_frames} frames`}{' '}
                  @ {metadata.output_fps} fps
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#9297A3]">Export Size</span>
                <span className="mt-0.5 block text-[#00D9FF]">
                  {status?.file_size_bytes ? formatBytes(status.file_size_bytes) : 'Pending'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
