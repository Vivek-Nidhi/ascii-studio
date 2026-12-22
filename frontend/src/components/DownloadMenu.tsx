import { useState } from 'react';
import { Check, Copy, Download, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import { copyTextToClipboard } from '../utils/download';
import type { ImageExportFormat } from '../types';

interface DownloadMenuProps {
  disabled: boolean;
  isExporting: boolean;
  asciiText: string | null;
  onExport: (format: ImageExportFormat) => void;
}

export function DownloadMenu({ disabled, isExporting, asciiText, onExport }: DownloadMenuProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!asciiText) return;
    const ok = await copyTextToClipboard(asciiText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={disabled || isExporting}
        onClick={() => onExport('png')}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3FF6F] px-3.5 py-2 text-xs font-semibold text-[#08090D] transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
      >
        {isExporting ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <ImageIcon className="h-3.5 w-3.5" />
        )}
        <span>Download PNG</span>
      </button>

      <button
        type="button"
        disabled={disabled || isExporting}
        onClick={() => onExport('txt')}
        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#171A21] px-3 py-2 text-xs font-medium text-[#F5F5F5] transition-colors hover:border-white/[0.25] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <FileText className="h-3.5 w-3.5 text-[#00D9FF]" />
        <span>Export TXT</span>
      </button>

      <button
        type="button"
        disabled={disabled || !asciiText}
        onClick={() => void handleCopy()}
        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#171A21] px-3 py-2 text-xs font-medium text-[#F5F5F5] transition-colors hover:border-white/[0.25] disabled:cursor-not-allowed disabled:opacity-45"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#A3FF6F]" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-[#9297A3]" />
            <span>Copy ASCII</span>
          </>
        )}
      </button>

      {isExporting && (
        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#9297A3]">
          <Download className="h-3 w-3 animate-bounce" />
          Preparing...
        </span>
      )}
    </div>
  );
}
