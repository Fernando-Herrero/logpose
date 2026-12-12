import * as z from 'zod/v4';

import { mongoIdSchema } from './id.schemas.js';

export const postVisibilitySchema = z.enum(['public', 'private', 'followers']);

export const postAuthorSchema = z.object({
  _id: z.string(),
  username: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  avatar: z.string().optional(),
  displayName: z.string().optional(),
  verified: z.boolean(),
  /** Solo puede llegar en `false` al admin: a los demás no les llegan sus posts. */
  isActive: z.boolean(),
});

export const POST_TEXT_MAX_LENGTH = 280;
export const POST_TEXT_MAX_LENGTH_VERIFIED = 600;
export const POST_FEED_PAGE_SIZE = 20;
export const POST_MAX_IMAGES = 4;
export const POST_IMAGE_MAX_BYTES = 10 * 1024 * 1024;

const postFieldsSchema = z.object({
  text: z.string().trim().min(1),
  images: z.array(z.string().url()).max(POST_MAX_IMAGES).optional(),
  visibility: postVisibilitySchema.optional(),
});

export const createPostSchema = postFieldsSchema.strict();

/** Límite de caracteres del texto según si el autor está verificado (legacy v2). */
export function getPostTextMaxLength(verified: boolean) {
  return verified ? POST_TEXT_MAX_LENGTH_VERIFIED : POST_TEXT_MAX_LENGTH;
}

export const postPublicSchema = z.object({
  _id: z.string(),
  text: z.string(),
  userId: postAuthorSchema,
  images: z.array(z.string()).optional(),
  visibility: postVisibilitySchema,
  isDeleted: z.boolean(),
  shareToken: z.string().optional(),
  isRetweet: z.boolean(),
  retweetOf: z.string().optional(),
  isReply: z.boolean(),
  language: z.string(),
  likesCount: z.number(),
  bookmarksCount: z.number(),
  commentsCount: z.number(),
  retweetsCount: z.number(),
  hashtags: z.array(z.string()),
  mentions: z.array(z.string()),
  retweets: z.array(z.string()),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  userLiked: z.boolean().optional(),
  userBookmarked: z.boolean().optional(),
  userRetweeted: z.boolean().optional(),
  /** Autor del post original cuando `isRetweet` es true (UX estilo Twitter). */
  originalAuthor: postAuthorSchema.optional(),
});

/** `createdAt ISO|postId`: el último post de la página anterior. */
export const postCursorSchema = z.templateLiteral([
  z.iso.datetime(),
  '|',
  mongoIdSchema,
]);

export type PostCursor = z.infer<typeof postCursorSchema>;

export const postPageQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional(),
  cursor: postCursorSchema.optional(),
});

export type PostPageQuery = z.infer<typeof postPageQuerySchema>;

export const postPageSchema = z.object({
  posts: z.array(postPublicSchema),
  nextCursor: postCursorSchema.nullable(),
});
