export const commentsKeys = {
  list: (postId: string) => ['comments', postId] as const,
};
