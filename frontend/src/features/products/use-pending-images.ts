import { useCallback, useEffect, useRef, useState } from 'react';
import { validateImageFile } from './messages';

export type PendingImageStatus = 'pending' | 'uploading' | 'done' | 'error';

export interface PendingImage {
  key: string;
  file: File;
  previewUrl: string;
  status: PendingImageStatus;
  error?: string;
}

function createPreview(file: File): string {
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    try {
      return URL.createObjectURL(file);
    } catch {
      return '';
    }
  }
  return '';
}

function revokePreview(url: string) {
  if (!url || typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') return;
  try {
    URL.revokeObjectURL(url);
  } catch {

  }
}

export function usePendingImages(max: number) {
  const [items, setItems] = useState<PendingImage[]>([]);
  const itemsRef = useRef(items);
  const counter = useRef(0);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(
    () => () => {
      itemsRef.current.forEach((item) => revokePreview(item.previewUrl));
    },
    [],
  );

  const addFiles = useCallback(
    (files: File[]): PendingImage[] => {
      const remaining = Math.max(0, max - itemsRef.current.length);
      const created = files.slice(0, remaining).map((file) => {
        const error = validateImageFile(file);
        return {
          key: `gambar-${counter.current++}`,
          file,
          previewUrl: createPreview(file),
          status: error ? ('error' as const) : ('pending' as const),
          error: error ?? undefined,
        };
      });
      if (created.length > 0) {
        const next = [...itemsRef.current, ...created];
        itemsRef.current = next;
        setItems(next);
      }
      return created;
    },
    [max],
  );

  const remove = useCallback((key: string) => {
    const target = itemsRef.current.find((item) => item.key === key);
    if (target) revokePreview(target.previewUrl);
    const next = itemsRef.current.filter((item) => item.key !== key);
    itemsRef.current = next;
    setItems(next);
  }, []);

  const setStatus = useCallback((key: string, status: PendingImageStatus, error?: string) => {
    const next = itemsRef.current.map((item) => (item.key === key ? { ...item, status, error } : item));
    itemsRef.current = next;
    setItems(next);
  }, []);

  const clear = useCallback(() => {
    itemsRef.current.forEach((item) => revokePreview(item.previewUrl));
    itemsRef.current = [];
    setItems([]);
  }, []);

  return { items, addFiles, remove, setStatus, clear };
}
