import type { searchPostsInputSchema } from '@logpose/contracts/features/posts/schemas';
import { Injectable } from '@nestjs/common';
import type * as z from 'zod/v4';

import { type UserViewer, visiblePostsFilter } from '../auth/access.js';
import { UsersPersistence } from '../users/users.persistence.js';
import { PostInteractionsPersistence } from './post-interactions.persistence.js';
import { serializePostsForViewer } from './posts.mappers.js';
import { PostsPersistence } from './posts.persistence.js';

/**
 * Cada palabra entre comillas: así Mongo las exige todas (sueltas le vale una)
 * y un «-» delante no excluye. Vacío si no hay ninguna letra ni número.
 */
const toTextSearch = (search: string) =>
  search
    .split(/[\s"\\]+/)
    .map(word => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}\p{M}]+$/gu, ''))
    .filter(Boolean)
    .map(word => `"${word}"`)
    .join(' ');

@Injectable()
export class PostSearchService {
  constructor(
    private readonly postsPersistence: PostsPersistence,
    private readonly interactionsPersistence: PostInteractionsPersistence,
    private readonly usersPersistence: UsersPersistence,
  ) {}

  /** Originales con todas las palabras, de lo que el viewer puede ver. */
  async search(
    { search, ...query }: z.infer<typeof searchPostsInputSchema>,
    viewer: UserViewer,
  ) {
    const words = toTextSearch(search);

    if (!words) return { posts: [], nextCursor: null };

    const visible = await visiblePostsFilter(viewer, this.usersPersistence);
    const page = await this.postsPersistence.findPage(
      { isRetweet: false, $text: { $search: words } },
      visible,
      query,
    );

    return {
      ...page,
      posts: await serializePostsForViewer(page.posts, viewer, visible, {
        posts: this.postsPersistence,
        interactions: this.interactionsPersistence,
        users: this.usersPersistence,
      }),
    };
  }
}
