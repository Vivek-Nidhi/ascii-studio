import { useState } from 'react';
import { Columns2, Eye, Loader2, Maximize2, Type } from 'lucide-react';
import type { ImageConvertResponse, PreviewMode } from '../types';

interface AsciiPreviewProps {
  originalUrl: string | null;
  result: ImageConvertResponse | null;
  isLoading: boolean;
  previewMode: PreviewMode;
  onChangeMode: (mode: PreviewMode) => void;
  onOpenFullscreen: () => void;
}

export function AsciiPreview({
  originalUrl,
  result,
  isLoading,
  previewMode,
  onChangeMode,
  onOpenFullscreen,
}: AsciiPreviewProps) {
  const [renderAsText, setRenderAsText] = useState(false);

  const renderedSrc = result?.rendered_image_base64
    ? `data:image/png;base64,${result.rendered_image_base64}`
    : null;

  return (
    <div className="flex h-full min-h-[460px] flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111318]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-2.5">
        <div className="inline-flex rounded-lg border border-white/[0.07] bg-[#08090D] p-0.5">
          {(
            [
              { id: 'ascii', label: 'ASCII' },
              { id: 'original', label: 'Original' },
              { id: 'split', label: 'Compare', icon: Columns2 },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onChangeMode(mode.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                previewMode === mode.id
                  ? 'bg-[#171A21] text-[#A3FF6F]'
                  : 'text-[#9297A3] hover:text-[#F5F5F5]'
              }`}
            >
              {mode.id === 'split' && <Columns2 className="h-3.5 w-3.5" />}
              <span>{mode.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {previewMode === 'ascii' && result && (
            <button
              type="button"
              onClick={() => setRenderAsText((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                renderAsText
                  ? 'border-[#00D9FF]/50 bg-[#00D9FF]/10 text-[#00D9FF]'
                  : 'border-white/[0.08] bg-[#171A21] text-[#9297A3] hover:text-[#F5F5F5]'
              }`}
              title="Toggle between rendered PNG and selectable raw ASCII text"
            >
              <Type className="h-3.5 w-3.5" />
              <span>{renderAsText ? 'Raw Text' : 'PNG Render'}</span>
            </button>
          )}
          <button
            type="button"
            disabled={!result}
            onClick={onOpenFullscreen}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#171A21] px-2.5 py-1 text-xs text-[#9297A3] transition-colors hover:border-white/[0.2] hover:text-[#F5F5F5] disabled:opacity-40"
            aria-label="Open fullscreen preview"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Fullscreen</span>
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div
        className="relative flex flex-1 items-center justify-center overflow-auto p-4"
        style={{ backgroundColor: result?.background_color || '#08090D' }}
      >
        {isLoading && (
          <div className="pointer-events-none absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#A3FF6F]/30 bg-[#08090D]/90 px-3 py-1 font-mono text-[11px] text-[#A3FF6F]">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>Rendering...</span>
          </div>
        )}

        {!originalUrl && !result && (
          <div className="max-w-sm text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.08] bg-[#171A21] text-[#9297A3]">
              <Eye className="h-5 w-5" />
            </div>
            <p className="font-display text-base font-semibold text-[#F5F5F5]">
              Your ASCII artwork will appear here
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9297A3]">
              Upload an image or choose a sample on the left to start transforming pixels into characters.
            </p>
          </div>
        )}

        {originalUrl && previewMode === 'original' && (
          <img
            src={originalUrl}
            alt="Original uploaded image"
            className="max-h-[68vh] max-w-full rounded-lg object-contain"
          />
        )}

        {originalUrl && previewMode === 'split' && (
          <div className="grid w-full gap-4 md:grid-cols-2">
            <div className="flex flex-col items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#9297A3]">
                Original
              </span>
              <div className="flex w-full flex-1 items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-[#08090D] p-2">
                <img
                  src={originalUrl}
                  alt="Original image"
                  className="max-h-[58vh] max-w-full object-contain"
                />
              </div>
            </div>
            <div className="flex flex-col items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#A3FF6F]">
                ASCII Output
              </span>
              <div className="flex w-full flex-1 items-center justify-center overflow-hidden rounded-xl border border-[#A3FF6F]/25 bg-[#08090D] p-2">
                {renderedSrc ? (
                  <img
                    src={renderedSrc}
                    alt="ASCII rendered output"
                    className="max-h-[58vh] max-w-full object-contain"
                  />
                ) : (
                  <span className="font-mono text-xs text-[#9297A3]">Generating preview...</span>
                )}
              </div>
            </div>
          </div>
        )}

        {previewMode === 'ascii' && result && (
          renderAsText || !renderedSrc ? (
            <pre
              className="max-h-[70vh] max-w-full overflow-auto whitespace-pre rounded-lg p-3 font-mono text-[9px] leading-[1.06] sm:text-[10px]"
              style={{
                color: result.foreground_color,
                backgroundColor: result.background_color,
              }}
            >
              {result.ascii_text}
            </pre>
          ) : (
            <img
              src={renderedSrc}
              alt="Converted ASCII artwork"
              className="max-h-[70vh] max-w-full rounded-lg object-contain"
            />
          )
        )}
      </div>

      {/* Footer metadata */}
      {result && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-[#0D0F14] px-4 py-2 font-mono text-[11px] text-[#9297A3]">
          <span>
            Grid: <span className="text-[#F5F5F5]">{result.metadata.ascii_cols}×{result.metadata.ascii_rows}</span> chars
          </span>
          {result.metadata.rendered_width && result.metadata.rendered_height && (
            <span>
              PNG: <span className="text-[#F5F5F5]">{result.metadata.rendered_width}×{result.metadata.rendered_height}</span> px
            </span>
          )}
          <span>
            Style: <span className="text-[#A3FF6F]">{result.metadata.style}</span>
          </span>
          <span>
            Time: <span className="text-[#00D9FF]">{result.metadata.processing_ms} ms</span>
          </span>
        </div>
      )}
    </div>
  );
}
