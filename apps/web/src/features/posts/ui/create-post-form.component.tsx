import {
  createPostSchema,
  getPostTextMaxLength,
} from '@logpose/contracts/common/post.schemas';
import { Button, Flex } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import * as z from 'zod/v4';

import { useAuthSession } from '@/features/auth/api/use-auth';
import type { CreatePostVariables } from '@/features/posts/api/use-posts';
import { usePostForm } from '@/features/posts/form/post-form';
import { PostCharCount } from '@/features/posts/ui/post-char-count.component';
import { PostImagePicker } from '@/features/posts/ui/post-image-picker.component';
import { usePendingPostImages } from '@/features/posts/use-pending-post-images';

type CreatePostFormProps = {
  onPublish: (payload: CreatePostVariables) => void;
  onSuccess?: () => void;
  onCancel?: () => void;
};

export function CreatePostForm({
  onPublish,
  onSuccess,
  onCancel,
}: CreatePostFormProps) {
  const { t } = useTranslation();
  const { user } = useAuthSession();
  const { clear, ...imagePicker } = usePendingPostImages();
  const maxLength = user ? getPostTextMaxLength(user.verified) : 280;

  const createPostFormSchema = z.object({
    text: z.string().trim().min(1).max(maxLength),
  });

  const form = usePostForm({
    defaultValues: {
      text: '',
    },
    validators: {
      onChange: createPostFormSchema,
      onSubmit: createPostFormSchema,
    },
    onSubmit: ({ value }) => {
      const parsed = createPostSchema.safeParse({
        text: value.text.trim(),
      });
      if (!parsed.success) {
        return;
      }

      const payload = {
        text: parsed.data.text,
        files: imagePicker.pendingImages.length
          ? imagePicker.pendingImages.map(item => item.file)
          : undefined,
      };

      form.reset();
      clear();
      onSuccess?.();
      onPublish(payload);
    },
  });

  if (!user) {
    return null;
  }

  function handleCancel() {
    clear();
    form.reset();
    onCancel?.();
  }

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <Flex direction="column" gap="3">
        <form.AppField name="text">
          {field => (
            <field.TextAreaField
              label={t('posts.create_label')}
              placeholder={t('posts.create_placeholder')}
              maxLength={maxLength}
              rows={5}
              // Va en un modal: sin esto el foco cae en la X.
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
            />
          )}
        </form.AppField>

        <PostImagePicker {...imagePicker} />

        <Flex align="center" justify="between" gap="3" wrap="wrap">
          <form.Subscribe selector={state => state.values.text}>
            {text => <PostCharCount count={text.length} max={maxLength} />}
          </form.Subscribe>

          <Flex gap="2">
            <Button
              type="button"
              variant="outline"
              color="gray"
              onClick={handleCancel}
            >
              {t('posts.create_cancel')}
            </Button>

            <form.Subscribe
              selector={state => state.values.text.trim().length > 0}
            >
              {hasText => (
                <Button type="submit" disabled={!hasText}>
                  {t('posts.create_submit')}
                </Button>
              )}
            </form.Subscribe>
          </Flex>
        </Flex>
      </Flex>
    </form>
  );
}
