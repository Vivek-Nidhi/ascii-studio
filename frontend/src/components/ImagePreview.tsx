import { formatBytes } from '../utils/fileValidation';

interface ImagePreviewProps {
  src: string;
  file: File;
  dimensions: { width: number; height: number } | null;
}

export function ImagePreview({ src, file, dimensions }: ImagePreviewProps) {
  return (
    <div className="space-y-2.5 rounded-xl border border-white/[0.07] bg-[#111318] p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#F5F5F5]">Source Image</span>
        <span className="font-mono text-[11px] text-[#9297A3]">
          {dimensions ? `${dimensions.width}×${dimensions.height}` : '—'}
        </span>
      </div>
      <div className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg bg-[#08090D]">
        <img
          src={src}
          alt={file.name}
          className="max-h-full max-w-full object-contain"
        />
      </div>
      <div className="flex items-center justify-between font-mono text-[11px] text-[#9297A3]">
        <span className="max-w-[65%] truncate">{file.name}</span>
        <span>{formatBytes(file.size)}</span>
      </div>
    </div>
  );
}
