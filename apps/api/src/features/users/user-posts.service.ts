import type { PostPageQuery } from '@logpose/contracts/common/post.schemas';
import { Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import { type Filter, ObjectId } from 'mongodb';

import {
  canSeeTab,
  isAdmin,
  type PrivacyKey,
  type Viewer,
  visiblePostsFilter,
} from '../auth/access.js';
import { CommentsPersistence } from '../comments/comments.persistence.js';
import { PostInteractionsPersistence } from '../posts/post-interactions.persistence.js';
import {
  type PostDocument,
  serializePostsForViewer,
} from '../posts/posts.mappers.js';
import { PostsPersistence } from '../posts/posts.persistence.js';
import { requireVisibleUser } from './require-user.js';
import { UsersPersistence } from './users.persistence.js';

/** Qué posts lista y cuenta cada pestaña del perfil; comentados va aparte (pide un `distinct`). */
const tabFilters = {
  posts: (userId: string) => ({ userId: new ObjectId(userId) }),
  liked: (userId: string) => ({ likes: new ObjectId(userId) }),
  bookmarked: (userId: string) => ({ bookmarks: new ObjectId(userId) }),
};

/** Las pestañas de posts del perfil y sus contadores, con la privacidad de cada una. */
@Injectable()
export class UserPostsService {
  constructor(
    private readonly usersPersistence: UsersPersistence,
    private readonly postsPersistence: PostsPersistence,
    private readonly interactionsPersistence: PostInteractionsPersistence,
    private readonly commentsPersistence: CommentsPersistence,
  ) {}

  /**
   * Una página de una pestaña del perfil. Lanza PRIVACY_DENIED si `privacy`
   * oculta la pestaña al viewer.
   */
  private async getTabPage(
    profileUserId: string,
    viewer: Viewer,
    query: PostPageQuery,
    privacyKey: PrivacyKey,
    filter: Filter<PostDocument>,
  ) {
    const user = await requireVisibleUser(
      this.usersPersistence,
      profileUserId,
      viewer,
    );

    if (!canSeeTab(viewer, user, privacyKey)) {
      throw new ORPCError('PRIVACY_DENIED');
    }

    const visible = await visiblePostsFilter(viewer, this.usersPersistence);
    const page = await this.postsPersistence.findPage(filter, visible, query);

    return {
      ...page,
      posts: await serializePostsForViewer(page.posts, viewer, visible, {
        posts: this.postsPersistence,
        interactions: this.interactionsPersistence,
        users: this.usersPersistence,
      }),
    };
  }

  /** Posts publicados por el perfil; respeta showPosts si el viewer no es el dueño. */
  getPosts(profileUserId: string, viewer: Viewer, query: PostPageQuery) {
    return this.getTabPage(
      profileUserId,
      viewer,
      query,
      'showPosts',
      tabFilters.posts(profileUserId),
    );
  }

  /** Posts que el perfil ha marcado con like; respeta showLikes. */
  getLikedPosts(profileUserId: string, viewer: Viewer, query: PostPageQuery) {
    return this.getTabPage(
      profileUserId,
      viewer,
      query,
      'showLikes',
      tabFilters.liked(profileUserId),
    );
  }

  /** Posts guardados en bookmarks del perfil; respeta showBookmarked. */
  getBookmarkedPosts(
    profileUserId: string,
    viewer: Viewer,
    query: PostPageQuery,
  ) {
    return this.getTabPage(
      profileUserId,
      viewer,
      query,
      'showBookmarked',
      tabFilters.bookmarked(profileUserId),
    );
  }

  /** Posts en los que el perfil ha comentado; respeta showComments. */
  async getCommentedPosts(
    profileUserId: string,
    viewer: Viewer,
    query: PostPageQuery,
  ) {
    const postIds =
      await this.commentsPersistence.distinctPostIdsByAuthor(profileUserId);

    // Sin índice para `_id: $in` + este orden: Mongo ordena en memoria los
    // comentados del perfil; vale mientras sean cientos.
    return this.getTabPage(profileUserId, viewer, query, 'showComments', {
      _id: { $in: postIds },
    });
  }

  /**
   * Contadores del perfil: posts, likes, bookmarks, comentarios, seguidores y
   * seguidos. Cada uno cuenta lo mismo que enseña su pestaña o su lista, y si
   * `privacy` oculta la pestaña al viewer, su clave no viene (`showComments`
   * cubre los dos de comentarios).
   */
  async getStats(userId: string, viewer: Viewer) {
    const user = await requireVisibleUser(
      this.usersPersistence,
      userId,
      viewer,
    );
    const visible = await visiblePostsFilter(viewer, this.usersPersistence);
    const shows = (privacyKey: PrivacyKey) =>
      canSeeTab(viewer, user, privacyKey);
    // Como `FollowsService.listUsers`: las suspendidas solo las ve el admin.
    const countFollows = (ids: ObjectId[]) =>
      isAdmin(viewer) ? ids.length : this.usersPersistence.countActive(ids);

    const [
      myPosts,
      likedPosts,
      bookmarkedPosts,
      comments,
      followersCount,
      followingCount,
    ] = await Promise.all([
      shows('showPosts')
        ? this.postsPersistence.count(tabFilters.posts(userId), visible)
        : null,
      shows('showLikes')
        ? this.postsPersistence.count(tabFilters.liked(userId), visible)
        : null,
      shows('showBookmarked')
        ? this.postsPersistence.count(tabFilters.bookmarked(userId), visible)
        : null,
      // Los dos de comentarios solo miran los posts comentados que el viewer ve.
      shows('showComments')
        ? this.commentsPersistence
            .distinctPostIdsByAuthor(userId)
            .then(ids => this.postsPersistence.findVisibleIds(ids, visible))
            .then(async postIds => ({
              commentedPosts: postIds.length,
              totalComments: await this.commentsPersistence.countByAuthor(
                userId,
                postIds,
              ),
            }))
        : null,
      countFollows(user.followers),
      countFollows(user.following),
    ]);

    return {
      followersCount,
      followingCount,
      ...(myPosts !== null && { myPosts }),
      ...(likedPosts !== null && { likedPosts }),
      ...(bookmarkedPosts !== null && { bookmarkedPosts }),
      ...comments,
    };
  }
}
