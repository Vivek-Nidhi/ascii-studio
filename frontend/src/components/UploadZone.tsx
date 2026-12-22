import { useCallback, useRef, useState } from 'react';
import { Upload, Film, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { formatBytes } from '../utils/fileValidation';

interface UploadZoneProps {
  mode: 'image' | 'video';
  accept: string;
  maxSizeLabel: string;
  formatsLabel: string;
  currentFile: File | null;
  onFileSelected: (file: File) => void;
  validateFile: (file: File) => { valid: boolean; error?: string };
  compact?: boolean;
}

export function UploadZone({
  mode,
  accept,
  maxSizeLabel,
  formatsLabel,
  currentFile,
  onFileSelected,
  validateFile,
  compact = false,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFile = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      const result = validateFile(file);
      if (!result.valid) {
        setLocalError(result.error || 'Unsupported file.');
        return;
      }
      setLocalError(null);
      onFileSelected(file);
    },
    [onFileSelected, validateFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      handleFile(e.dataTransfer.files?.[0]);
    },
    [handleFile]
  );

  const Icon = mode === 'video' ? Film : ImageIcon;

  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed text-center transition-all focus:outline-none focus:ring-2 focus:ring-[#A3FF6F]/40 ${
          compact ? 'px-4 py-5' : 'px-6 py-10'
        } ${
          isDragging
            ? 'border-[#A3FF6F] bg-[#A3FF6F]/[0.06]'
            : 'border-white/[0.14] bg-[#111318] hover:border-[#A3FF6F]/50 hover:bg-[#171A21]'
        }`}
        aria-label={`Upload ${mode} file`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          data-testid="upload-input"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <div
          className={`flex items-center justify-center rounded-xl border border-white/[0.08] bg-[#171A21] text-[#A3FF6F] transition-transform group-hover:scale-105 ${
            compact ? 'mb-2.5 h-10 w-10' : 'mb-3.5 h-12 w-12'
          }`}
        >
          {isDragging ? <Upload className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
        </div>
        <p className="text-sm font-medium text-[#F5F5F5]">
          {currentFile
            ? `Replace ${mode}`
            : `Drop your ${mode} here or click to browse`}
        </p>
        <p className="mt-1 font-mono text-[11px] text-[#9297A3]">
          {formatsLabel} · max {maxSizeLabel}
        </p>
        {currentFile && (
          <p className="mt-2 max-w-full truncate rounded-md bg-white/[0.05] px-2.5 py-1 font-mono text-[11px] text-[#A3FF6F]">
            {currentFile.name} ({formatBytes(currentFile.size)})
          </p>
        )}
      </div>

      {localError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{localError}</span>
        </div>
      )}
    </div>
  );
}
