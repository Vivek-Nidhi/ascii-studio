import { useCallback, useEffect, useRef, useState } from 'react';
import { extractApiErrorMessage } from '../services/api';
import {
  cancelVideoJob,
  downloadVideoBlob,
  getVideoDownloadUrl,
  getVideoJobStatus,
  getVideoPreviewFrame,
  startVideoConversion,
} from '../services/videoService';
import { triggerBlobDownload } from '../utils/download';
import type { VideoConversionSettings, VideoMetadata, VideoStatusResponse } from '../types';

export function useVideoConverter() {
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<VideoStatusResponse | null>(null);
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [previewFrameUrl, setPreviewFrameUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pollTimerRef = useRef<number | null>(null);
  const lastPreviewCountRef = useRef<number>(0);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  const pollJob = useCallback(
    async (activeJobId: string) => {
      try {
        const nextStatus = await getVideoJobStatus(activeJobId);
        setStatus(nextStatus);
        if (nextStatus.metadata) {
          setMetadata(nextStatus.metadata);
        }

        if (
          nextStatus.preview_available &&
          nextStatus.preview_frame_count > lastPreviewCountRef.current
        ) {
          lastPreviewCountRef.current = nextStatus.preview_frame_count;
          try {
            const preview = await getVideoPreviewFrame(activeJobId, -1);
            setPreviewFrameUrl(`data:image/jpeg;base64,${preview.image_base64}`);
          } catch {
            // Preview fetch can transiently fail if job finishes and cleans up
          }
        }

        if (
          nextStatus.status === 'completed' ||
          nextStatus.status === 'failed' ||
          nextStatus.status === 'cancelled'
        ) {
          stopPolling();
          if (nextStatus.status === 'failed' && nextStatus.error) {
            setError(nextStatus.error);
          }
        }
      } catch (err) {
        stopPolling();
        setError(extractApiErrorMessage(err));
      }
    },
    [stopPolling]
  );

  const startConversion = useCallback(
    async (file: File, settings: VideoConversionSettings) => {
      stopPolling();
      setIsSubmitting(true);
      setError(null);
      setPreviewFrameUrl(null);
      setStatus(null);
      setMetadata(null);
      lastPreviewCountRef.current = 0;

      try {
        const res = await startVideoConversion(file, settings);
        setJobId(res.job_id);
        setMetadata(res.metadata);
        setStatus({
          job_id: res.job_id,
          status: res.status,
          progress: 0,
          frames_processed: 0,
          total_frames: res.metadata.estimated_frames,
          stage: 'Queued for processing...',
          metadata: res.metadata,
          preview_available: false,
          preview_frame_count: 0,
          download_ready: false,
          export_format: res.metadata.export_format,
          elapsed_seconds: 0,
        });

        pollTimerRef.current = window.setInterval(() => {
          void pollJob(res.job_id);
        }, 700);
        void pollJob(res.job_id);
      } catch (err) {
        setError(extractApiErrorMessage(err));
      } finally {
        setIsSubmitting(false);
      }
    },
    [pollJob, stopPolling]
  );

  const cancel = useCallback(async () => {
    if (!jobId) return;
    try {
      await cancelVideoJob(jobId);
      await pollJob(jobId);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  }, [jobId, pollJob]);

  const downloadOutput = useCallback(async () => {
    if (!jobId || !status?.download_ready) return;
    setIsDownloading(true);
    setError(null);
    try {
      const ext = status.export_format || 'mp4';
      const { blob, filename } = await downloadVideoBlob(jobId, `ascii-studio-video.${ext}`);
      triggerBlobDownload(blob, filename);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setIsDownloading(false);
    }
  }, [jobId, status]);

  const reset = useCallback(() => {
    stopPolling();
    setJobId(null);
    setStatus(null);
    setMetadata(null);
    setPreviewFrameUrl(null);
    setError(null);
    lastPreviewCountRef.current = 0;
  }, [stopPolling]);

  const outputInlineUrl =
    jobId && status?.download_ready ? getVideoDownloadUrl(jobId, true) : null;

  const isActive =
    isSubmitting ||
    status?.status === 'queued' ||
    status?.status === 'processing' ||
    status?.status === 'encoding';

  return {
    jobId,
    status,
    metadata,
    previewFrameUrl,
    outputInlineUrl,
    isSubmitting,
    isDownloading,
    isActive,
    error,
    startConversion,
    cancel,
    downloadOutput,
    reset,
    clearError: () => setError(null),
  };
}
