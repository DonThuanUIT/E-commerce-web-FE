import { useEffect, useRef, useState } from 'react';
import { productImageUploadService } from '../services/productImageUploadService';
import type { ImageUploadProgress } from '../types/productImageUpload';
import { getImageUploadMessage } from '../utils/productErrors';
import { getProductImageFileError } from '../utils/productImageUpload';

/**
 * Uploads chosen image files one after another, so the gallery keeps their order.
 * Leaving the page cancels the batch; files already stored by Cloudinary remain there.
 * @param {(imageUrl: string) => void} onUploaded - Called after each stored file.
 * @returns {object} Batch progress (null when idle), one message per failed file, the
 * upload operation and a reset for those messages.
 */
export function useProductImageUpload(onUploaded: (imageUrl: string) => void) {
  const [progress, setProgress] = useState<ImageUploadProgress | null>(null);
  const [failures, setFailures] = useState<string[]>([]);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  /**
   * Uploads a batch; one refused file does not stop the others.
   * @param {File[]} files - Files in selection order; ignored while a batch is running.
   * @returns {Promise<void>} Resolves when every file was stored or reported as failed.
   */
  async function uploadFiles(files: File[]): Promise<void> {
    if (controllerRef.current || !files.length) return;
    const accepted: File[] = [];
    const rejected: string[] = [];
    for (const file of files) {
      const reason = getProductImageFileError(file);
      if (reason) rejected.push(`${file.name}: ${reason}`);
      else accepted.push(file);
    }
    setFailures(rejected);
    if (!accepted.length) return;

    const controller = new AbortController();
    const { signal } = controller;
    controllerRef.current = controller;
    setProgress({ current: 1, total: accepted.length });
    try {
      const ticket = await productImageUploadService.createTicket(signal);
      for (const [index, file] of accepted.entries()) {
        setProgress({ current: index + 1, total: accepted.length });
        try {
          const url = await productImageUploadService.uploadImage(
            ticket,
            file,
            signal,
          );
          if (signal.aborted) return;
          onUploaded(url);
        } catch (error: unknown) {
          if (signal.aborted) return;
          const message = `${file.name}: ${getImageUploadMessage(error)}`;
          setFailures((previous) => [...previous, message]);
        }
      }
    } catch (error: unknown) {
      if (signal.aborted) return;
      const message = getImageUploadMessage(error);
      setFailures((previous) => [...previous, message]);
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      if (!signal.aborted) setProgress(null);
    }
  }

  return {
    progress,
    failures,
    uploadFiles,
    clearFailures: () => setFailures([]),
  };
}
