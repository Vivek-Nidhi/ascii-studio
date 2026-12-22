import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { formatDuration } from '../utils/fileValidation';

interface VideoPlayerProps {
  src: string;
  label: string;
  accent?: string;
  isGif?: boolean;
}

export function VideoPlayer({ src, label, accent = '#A3FF6F', isGif = false }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [src]);

  if (isGif) {
    return (
      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#08090D]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2 text-xs">
          <span className="font-medium text-[#F5F5F5]">{label}</span>
          <span className="font-mono text-[10px] uppercase" style={{ color: accent }}>
            Animated GIF
          </span>
        </div>
        <div className="flex aspect-video items-center justify-center bg-[#08090D] p-2">
          <img src={src} alt={label} className="max-h-full max-w-full rounded object-contain" />
        </div>
      </div>
    );
  }

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
    } else {
      el.pause();
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = videoRef.current;
    const next = Number(e.target.value);
    if (el) {
      el.currentTime = next;
    }
    setCurrentTime(next);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#08090D]">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2 text-xs">
        <span className="font-medium text-[#F5F5F5]">{label}</span>
        <span className="font-mono text-[11px] text-[#9297A3]">
          {formatDuration(currentTime)} / {formatDuration(duration)}
        </span>
      </div>
      <div className="relative flex aspect-video items-center justify-center bg-black">
        <video
          ref={videoRef}
          src={src}
          className="max-h-full max-w-full object-contain"
          playsInline
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onClick={togglePlay}
        />
      </div>
      <div className="flex items-center gap-3 border-t border-white/[0.06] bg-[#111318] px-3 py-2">
        <button
          type="button"
          onClick={togglePlay}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#08090D] transition-transform hover:scale-105"
          style={{ backgroundColor: accent }}
          aria-label={playing ? `Pause ${label}` : `Play ${label}`}
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-0.5" />}
        </button>

        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.05}
          value={Math.min(currentTime, duration || 1)}
          onChange={handleSeek}
          aria-label={`${label} timeline`}
          className="studio-slider flex-1"
        />

        <button
          type="button"
          onClick={() => {
            if (videoRef.current) {
              videoRef.current.currentTime = 0;
              void videoRef.current.play();
            }
          }}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#171A21] text-[#9297A3] hover:text-[#F5F5F5]"
          aria-label={`Restart ${label}`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
