import { POST_MAX_IMAGES } from '@logpose/contracts/common/post.schemas';
import { ImageIcon, XIcon } from '@phosphor-icons/react';
import { Button, Flex, IconButton, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

import type { usePendingPostImages } from '@/features/posts/use-pending-post-images';

type PostImagePickerProps = Omit<
  ReturnType<typeof usePendingPostImages>,
  'clear'
>;

export function PostImagePicker({
  pendingImages,
  error,
  fileInputRef,
  pickerOpen,
  openPicker,
  pick,
  remove,
}: PostImagePickerProps) {
  const { t } = useTranslation();
  const pickDisabled = pendingImages.length >= POST_MAX_IMAGES || pickerOpen;

  return (
    <Flex direction="column" gap="2">
      <Flex align="center" justify="between" gap="3" wrap="wrap">
        <Text as="span" size="2" weight="medium" className="text-highlight">
          {t('posts.create_images_label')}
        </Text>
        <Text as="span" size="1" color="gray">
          {t('posts.create_images_count', {
            count: pendingImages.length,
            max: POST_MAX_IMAGES,
          })}
        </Text>
      </Flex>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={pick}
      />

      <Flex align="center" gap="2" wrap="wrap">
        <Button
          type="button"
          variant="outline"
          color="gray"
          disabled={pickDisabled}
          onClick={openPicker}
        >
          <ImageIcon size={16} aria-hidden />
          {pickerOpen
            ? t('posts.create_images_pick_pending')
            : t('posts.create_images_pick')}
        </Button>
        <Text as="span" size="1" color="gray">
          {t('posts.create_images_hint')}
        </Text>
      </Flex>

      {pendingImages.length > 0 ? (
        <Flex asChild gap="2" wrap="wrap">
          <ul className="m-0 list-none p-0">
            {pendingImages.map(item => (
              <li
                key={item.previewUrl}
                className="group border-highlight/20 bg-deep/60 relative size-20 overflow-hidden rounded-xl border motion-safe:animate-[community-image-in_0.35s_ease-out_both]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.previewUrl}
                  alt=""
                  className="size-full object-cover"
                />
                <IconButton
                  type="button"
                  size="1"
                  variant="solid"
                  color="gray"
                  highContrast
                  aria-label={t('posts.create_images_remove')}
                  className="absolute top-1 right-1 opacity-90"
                  onClick={() => remove(item.previewUrl)}
                >
                  <XIcon size={12} aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
        </Flex>
      ) : null}

      {error ? (
        <Text as="p" role="alert" size="2" color="red">
          {error}
        </Text>
      ) : null}
    </Flex>
  );
}
