import { motion } from 'framer-motion';

interface ProgressBarProps {
  progress: number;
  stage: string;
  framesProcessed: number;
  totalFrames: number;
  elapsedSeconds?: number;
  status?: string;
}

export function ProgressBar({
  progress,
  stage,
  framesProcessed,
  totalFrames,
  elapsedSeconds,
  status,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, progress));
  const barColor =
    status === 'failed'
      ? '#EF4444'
      : status === 'cancelled'
      ? '#9297A3'
      : status === 'completed'
      ? '#A3FF6F'
      : status === 'encoding'
      ? '#A855F7'
      : '#00D9FF';

  return (
    <div className="space-y-2 rounded-xl border border-white/[0.07] bg-[#111318] p-4">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="truncate font-medium text-[#F5F5F5]">{stage}</span>
        <span className="shrink-0 font-mono text-[#A3FF6F]">{clamped.toFixed(0)}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: barColor }}
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        />
      </div>
      <div className="flex items-center justify-between font-mono text-[11px] text-[#9297A3]">
        <span>
          Frames: {framesProcessed} / {totalFrames || '—'}
        </span>
        {typeof elapsedSeconds === 'number' && <span>{elapsedSeconds.toFixed(1)}s elapsed</span>}
      </div>
    </div>
  );
}
