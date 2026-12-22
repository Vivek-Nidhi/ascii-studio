import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { AsciiPreview } from '../components/AsciiPreview';
import { ControlPanel } from '../components/ControlPanel';
import { DownloadMenu } from '../components/DownloadMenu';
import { FullscreenModal } from '../components/FullscreenModal';
import { ImagePreview } from '../components/ImagePreview';
import { PresetBar } from '../components/PresetBar';
import { SampleGallery } from '../components/SampleGallery';
import { UploadZone } from '../components/UploadZone';
import { useConversionSettings } from '../hooks/useConversionSettings';
import { useImageConverter } from '../hooks/useImageConverter';
import { fetchStyles } from '../services/api';
import { validateImageFile } from '../utils/fileValidation';
import { DEFAULT_STYLES } from '../utils/presets';
import type { AsciiStyleId, PreviewMode, SampleImageItem, StyleInfo } from '../types';

export function ImageConverter() {
  const [searchParams] = useSearchParams();
  const [styles, setStyles] = useState<StyleInfo[]>(DEFAULT_STYLES);
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('ascii');
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const {
    settings,
    updateSetting,
    selectStyle,
    applyPreset,
    customPresets,
    savePreset,
    deleteCustomPreset,
    randomize,
    resetSettings,
  } = useConversionSettings(styles);

  const {
    result,
    isLoading,
    isExporting,
    error,
    downloadExport,
    retry,
  } = useImageConverter(file, settings);

  // Sync styles from backend when reachable
  useEffect(() => {
    let active = true;
    fetchStyles()
      .then((serverStyles) => {
        if (active && serverStyles.length > 0) setStyles(serverStyles);
      })
      .catch(() => {
        // Fallback silently to DEFAULT_STYLES; API errors show on conversion
      });
    return () => {
      active = false;
    };
  }, []);

  // Honor ?style=<id> query param from Landing Page showcase
  useEffect(() => {
    const requested = searchParams.get('style') as AsciiStyleId | null;
    if (requested && DEFAULT_STYLES.some((s) => s.id === requested)) {
      selectStyle(requested);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Manage object URL & dimensions for source preview
  useEffect(() => {
    if (!file) {
      setOriginalUrl(null);
      setDimensions(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    const img = new Image();
    img.onload = () => setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleSampleSelected = (sampleFile: File, sample: SampleImageItem) => {
    setFile(sampleFile);
    selectStyle(sample.recommendedStyle);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#A3FF6F]">
            Image Workspace
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#F5F5F5] sm:text-3xl">
            Image to ASCII Converter
          </h1>
        </div>

        <DownloadMenu
          disabled={!result || !file}
          isExporting={isExporting}
          asciiText={result?.ascii_text ?? null}
          onExport={(fmt) => void downloadExport(fmt)}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          {file && (
            <button
              type="button"
              onClick={retry}
              className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 bg-red-500/15 px-3 py-1 text-xs font-medium text-red-100 hover:bg-red-500/25"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: Upload + Source + Controls */}
        <div className="space-y-4 lg:col-span-4 xl:col-span-3">
          <UploadZone
            mode="image"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            formatsLabel="PNG, JPG, JPEG, WEBP"
            maxSizeLabel="15 MB"
            currentFile={file}
            onFileSelected={setFile}
            validateFile={validateImageFile}
            compact={Boolean(file)}
          />

          {file && originalUrl ? (
            <ImagePreview src={originalUrl} file={file} dimensions={dimensions} />
          ) : (
            <SampleGallery onSelectSample={handleSampleSelected} />
          )}

          <ControlPanel
            styles={styles}
            settings={settings}
            onUpdate={updateSetting}
            onSelectStyle={selectStyle}
            onReset={resetSettings}
          />
        </div>

        {/* Right column: Presets + Live ASCII Preview */}
        <div className="flex flex-col gap-4 lg:col-span-8 xl:col-span-9">
          <PresetBar
            customPresets={customPresets}
            onApply={applyPreset}
            onSavePreset={savePreset}
            onDeletePreset={deleteCustomPreset}
            onRandomize={randomize}
          />

          <div className="flex-1">
            <AsciiPreview
              originalUrl={originalUrl}
              result={result}
              isLoading={isLoading}
              previewMode={previewMode}
              onChangeMode={setPreviewMode}
              onOpenFullscreen={() => setFullscreenOpen(true)}
            />
          </div>

          {file && (
            <div className="rounded-xl border border-white/[0.06] bg-[#111318] p-4">
              <SampleGallery onSelectSample={handleSampleSelected} />
            </div>
          )}
        </div>
      </div>

      <FullscreenModal
        isOpen={fullscreenOpen}
        onClose={() => setFullscreenOpen(false)}
        title={`ASCII Preview · ${settings.style}`}
        imageSrc={
          result?.rendered_image_base64
            ? `data:image/png;base64,${result.rendered_image_base64}`
            : null
        }
        asciiText={result?.ascii_text ?? null}
        foregroundColor={result?.foreground_color || settings.foreground_color}
        backgroundColor={result?.background_color || settings.background_color}
      />
    </div>
  );
}
