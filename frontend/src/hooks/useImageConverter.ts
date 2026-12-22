import { useCallback, useEffect, useRef, useState } from 'react';
import { extractApiErrorMessage } from '../services/api';
import { convertImage, exportImage } from '../services/imageService';
import { triggerBlobDownload } from '../utils/download';
import type { ImageConversionSettings, ImageConvertResponse, ImageExportFormat } from '../types';

export function useImageConverter(file: File | null, settings: ImageConversionSettings) {
  const [result, setResult] = useState<ImageConvertResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Key representing server-side processing settings (debounced)
  const settingsKey = JSON.stringify(settings);

  const runConversion = useCallback(async (targetFile: File, targetSettings: ImageConversionSettings) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setError(null);
    try {
      const response = await convertImage(targetFile, targetSettings, controller.signal);
      if (!controller.signal.aborted) {
        setResult(response);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(extractApiErrorMessage(err));
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!file) {
      abortRef.current?.abort();
      setResult(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      void runConversion(file, settings);
    }, 260);

    return () => {
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, settingsKey, runConversion]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const downloadExport = useCallback(
    async (format: ImageExportFormat) => {
      if (!file) return;
      setIsExporting(true);
      setError(null);
      try {
        const { blob, filename } = await exportImage(file, settings, format);
        triggerBlobDownload(blob, filename);
      } catch (err) {
        setError(extractApiErrorMessage(err));
      } finally {
        setIsExporting(false);
      }
    },
    [file, settings]
  );

  const retry = useCallback(() => {
    if (file) {
      void runConversion(file, settings);
    }
  }, [file, settings, runConversion]);

  return {
    result,
    isLoading,
    isExporting,
    error,
    downloadExport,
    retry,
    clearError: () => setError(null),
  };
}
