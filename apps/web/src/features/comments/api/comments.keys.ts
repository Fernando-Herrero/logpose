export const commentsKeys = {
  /** Sin `parentId` es también el prefijo de las respuestas del post: invalidarla refresca todo. */
  list: (postId: string, parentId?: string) =>
    parentId
      ? (['comments', postId, parentId] as const)
      : (['comments', postId] as const),
};
