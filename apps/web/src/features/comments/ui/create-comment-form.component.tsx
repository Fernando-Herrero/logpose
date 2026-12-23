import {
  createPostSchema,
  getPostTextMaxLength,
} from '@logpose/contracts/common/post.schemas';
import { Button, Flex } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

import { useAuthSession } from '@/features/auth/api/use-auth';
import { useCreateCommentMutation } from '@/features/comments/api/use-comments';
import { usePostForm } from '@/features/posts/form/post-form';
import { PostCharCount } from '@/features/posts/ui/post-char-count.component';
import { PostImagePicker } from '@/features/posts/ui/post-image-picker.component';
import { usePendingPostImages } from '@/features/posts/use-pending-post-images';

type CreateCommentFormProps = {
  postId: string;
  /** El comentario al que se responde. */
  parentId?: string;
  onCreated?: () => void;
};

export function CreateCommentForm({
  postId,
  parentId,
  onCreated,
}: CreateCommentFormProps) {
  const { t } = useTranslation();
  const { user } = useAuthSession();
  const createComment = useCreateCommentMutation(postId, parentId);
  const { clear, ...imagePicker } = usePendingPostImages();
  const form = usePostForm({
    defaultValues: { text: '' },
    validators: { onSubmit: createPostSchema.pick({ text: true }) },
    // El texto y las imágenes se quedan hasta que se guarda: si falla, no se pierden.
    onSubmit: ({ value }) =>
      createComment.mutate(
        {
          text: value.text.trim(),
          files: imagePicker.pendingImages.map(item => item.file),
        },
        {
          onSuccess: () => {
            form.reset();
            clear();
            onCreated?.();
          },
        },
      ),
  });

  if (!user) {
    return null;
  }

  const maxLength = getPostTextMaxLength(user.verified);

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
              label={t(parentId ? 'posts.reply_label' : 'posts.comment_label')}
              placeholder={t(
                parentId
                  ? 'posts.reply_placeholder'
                  : 'posts.comment_placeholder',
              )}
              // eslint-disable-next-line jsx-a11y/no-autofocus -- se abre al pulsar «Responder»
              autoFocus={Boolean(parentId)}
              maxLength={maxLength}
              rows={3}
            />
          )}
        </form.AppField>
        <PostImagePicker {...imagePicker} />
        <form.Subscribe selector={state => state.values.text}>
          {text => (
            <Flex align="center" justify="between" gap="3">
              <PostCharCount count={text.length} max={maxLength} />
              <Button
                type="submit"
                disabled={!text.trim()}
                loading={createComment.isPending}
              >
                {t(parentId ? 'posts.reply_action' : 'posts.comment_submit')}
              </Button>
            </Flex>
          )}
        </form.Subscribe>
      </Flex>
    </form>
  );
}
