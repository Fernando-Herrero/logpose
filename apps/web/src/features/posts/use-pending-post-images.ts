import {
  POST_IMAGE_MAX_BYTES,
  POST_MAX_IMAGES,
} from '@logpose/contracts/common/post.schemas';
import { useTranslation } from 'next-i18next/pages';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';

import { useAuthSession } from '@/features/auth/api/use-auth';

type PendingImage = {
  file: File;
  previewUrl: string;
};

/** Las imágenes elegidas y aún sin subir de un formulario; las pinta `PostImagePicker`. */
export function usePendingPostImages() {
  const { t } = useTranslation();
  const { user } = useAuthSession();
  const [error, setError] = useState<string | null>(null);
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!pickerOpen) {
      return;
    }

    function releasePicker() {
      setPickerOpen(false);
    }

    window.addEventListener('focus', releasePicker);
    return () => window.removeEventListener('focus', releasePicker);
  }, [pickerOpen]);

  function clear() {
    for (const item of pendingImages) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setPendingImages([]);
    setError(null);
  }

  function openPicker() {
    if (user?.guestExpiresAt) {
      setError(t('posts.create_images_guest'));
      return;
    }

    setError(null);

    if (
      pickerOpen ||
      pendingImages.length >= POST_MAX_IMAGES ||
      !fileInputRef.current
    ) {
      return;
    }

    setPickerOpen(true);
    fileInputRef.current.click();
  }

  function pick(event: ChangeEvent<HTMLInputElement>) {
    setPickerOpen(false);
    setError(null);

    const selected = [...(event.target.files ?? [])];
    event.target.value = '';

    if (selected.length === 0) {
      return;
    }

    const remainingSlots = POST_MAX_IMAGES - pendingImages.length;
    if (remainingSlots <= 0) {
      setError(t('posts.create_images_max', { max: POST_MAX_IMAGES }));
      return;
    }

    const validFiles = selected.filter(
      file =>
        file.type.startsWith('image/') && file.size <= POST_IMAGE_MAX_BYTES,
    );
    const invalidType = selected.some(file => !file.type.startsWith('image/'));
    const invalidSize = selected.some(file => file.size > POST_IMAGE_MAX_BYTES);

    if (invalidType) {
      setError(t('posts.create_images_type_error'));
    } else if (invalidSize) {
      setError(t('posts.create_images_size_error'));
    }

    const accepted = validFiles.slice(0, remainingSlots);

    if (selected.length > remainingSlots && accepted.length > 0) {
      setError(
        t('posts.create_images_truncated', {
          added: accepted.length,
          selected: selected.length,
          max: POST_MAX_IMAGES,
        }),
      );
    }

    if (accepted.length === 0) {
      return;
    }

    setPendingImages(current => [
      ...current,
      ...accepted.map(file => ({
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    ]);
  }

  function remove(previewUrl: string) {
    setPendingImages(current => {
      const target = current.find(item => item.previewUrl === previewUrl);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return current.filter(item => item.previewUrl !== previewUrl);
    });
  }

  return {
    pendingImages,
    error,
    fileInputRef,
    pickerOpen,
    openPicker,
    pick,
    remove,
    clear,
  };
}
