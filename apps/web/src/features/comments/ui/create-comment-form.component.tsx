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

export function CreateCommentForm({ postId }: { postId: string }) {
  const { t } = useTranslation();
  const { user } = useAuthSession();
  const createComment = useCreateCommentMutation(postId);
  const form = usePostForm({
    defaultValues: { text: '' },
    validators: { onSubmit: createPostSchema.pick({ text: true }) },
    // El texto se queda escrito hasta que se guarda: si falla, no se pierde.
    onSubmit: ({ value }) =>
      createComment.mutate(value.text.trim(), {
        onSuccess: () => form.reset(),
      }),
  });

  if (!user) {
    return null;
  }

  const maxLength = getPostTextMaxLength(user.verified);

  return (
    <form
      className="mt-6"
      onSubmit={event => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <Flex direction="column" gap="3">
        <form.AppField name="text">
          {field => (
            <field.TextAreaField
              label={t('posts.comment_label')}
              placeholder={t('posts.comment_placeholder')}
              maxLength={maxLength}
              rows={3}
            />
          )}
        </form.AppField>
        <form.Subscribe selector={state => state.values.text}>
          {text => (
            <Flex align="center" justify="between" gap="3">
              <PostCharCount count={text.length} max={maxLength} />
              <Button
                type="submit"
                disabled={!text.trim()}
                loading={createComment.isPending}
              >
                {t('posts.comment_submit')}
              </Button>
            </Flex>
          )}
        </form.Subscribe>
      </Flex>
    </form>
  );
}
