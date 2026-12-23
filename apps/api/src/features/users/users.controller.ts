import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { contract } from '../../integrations/orpc/orpc.contract.js';
import { requireViewer } from '../../integrations/orpc/orpc-context.js';
import { Public } from '../auth/public.decorator.js';
import { AccountDeletionService } from './account-deletion.service.js';
import { FollowsService } from './follows.service.js';
import { UserPostsService } from './user-posts.service.js';
import { UsersService } from './users.service.js';

@Controller()
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly userPostsService: UserPostsService,
    private readonly followsService: FollowsService,
    private readonly accountDeletionService: AccountDeletionService,
  ) {}

  @Implement(contract.users.list)
  list() {
    return implement(contract.users.list).handler(({ input, context }) =>
      this.usersService.list(requireViewer(context.request), input),
    );
  }

  /** Rutas estáticas antes de `/{id}` — si no, `/ranking` matchea como id. */
  @Implement(contract.users.ranking)
  ranking() {
    return implement(contract.users.ranking).handler(() =>
      this.usersService.ranking(),
    );
  }

  @Implement(contract.users.search)
  search() {
    return implement(contract.users.search).handler(({ input, context }) =>
      this.usersService.search(requireViewer(context.request), input),
    );
  }

  @Public()
  @Implement(contract.users.getStats)
  getStats() {
    return implement(contract.users.getStats).handler(({ input, context }) =>
      this.userPostsService.getStats(input.params.id, context.request.viewer),
    );
  }

  @Public()
  @Implement(contract.users.getFollowers)
  getFollowers() {
    return implement(contract.users.getFollowers).handler(
      ({ input, context }) =>
        this.followsService.getFollowers(
          input.params.id,
          context.request.viewer,
        ),
    );
  }

  @Public()
  @Implement(contract.users.getFollowing)
  getFollowing() {
    return implement(contract.users.getFollowing).handler(
      ({ input, context }) =>
        this.followsService.getFollowing(
          input.params.id,
          context.request.viewer,
        ),
    );
  }

  @Public()
  @Implement(contract.users.getPosts)
  getPosts() {
    return implement(contract.users.getPosts).handler(({ input, context }) =>
      this.userPostsService.getPosts(
        input.params.id,
        context.request.viewer,
        input.query,
      ),
    );
  }

  @Public()
  @Implement(contract.users.getLikedPosts)
  getLikedPosts() {
    return implement(contract.users.getLikedPosts).handler(
      ({ input, context }) =>
        this.userPostsService.getLikedPosts(
          input.params.id,
          context.request.viewer,
          input.query,
        ),
    );
  }

  @Public()
  @Implement(contract.users.getBookmarkedPosts)
  getBookmarkedPosts() {
    return implement(contract.users.getBookmarkedPosts).handler(
      ({ input, context }) =>
        this.userPostsService.getBookmarkedPosts(
          input.params.id,
          context.request.viewer,
          input.query,
        ),
    );
  }

  @Public()
  @Implement(contract.users.getCommentedPosts)
  getCommentedPosts() {
    return implement(contract.users.getCommentedPosts).handler(
      ({ input, context }) =>
        this.userPostsService.getCommentedPosts(
          input.params.id,
          context.request.viewer,
          input.query,
        ),
    );
  }

  @Public()
  @Implement(contract.users.getById)
  getById() {
    return implement(contract.users.getById).handler(({ input, context }) =>
      this.usersService.getById(input.params.id, context.request.viewer),
    );
  }

  @Implement(contract.users.follow)
  follow() {
    return implement(contract.users.follow).handler(({ input, context }) =>
      this.followsService.follow(
        requireViewer(context.request).id,
        input.params.id,
      ),
    );
  }

  @Implement(contract.users.unfollow)
  unfollow() {
    return implement(contract.users.unfollow).handler(({ input, context }) =>
      this.followsService.unfollow(
        requireViewer(context.request).id,
        input.params.id,
      ),
    );
  }

  @Implement(contract.users.update)
  update() {
    return implement(contract.users.update).handler(({ input, context }) =>
      this.usersService.update(
        input.params.id,
        requireViewer(context.request),
        input.body,
      ),
    );
  }

  @Implement(contract.users.delete)
  deleteUser() {
    return implement(contract.users.delete).handler(({ input, context }) =>
      this.accountDeletionService.delete(
        input.params.id,
        requireViewer(context.request),
      ),
    );
  }

  @Implement(contract.users.updatePreferences)
  updatePreferences() {
    return implement(contract.users.updatePreferences).handler(
      ({ input, context }) =>
        this.usersService.updatePreferences(
          input.params.id,
          requireViewer(context.request),
          input.body,
        ),
    );
  }

  @Implement(contract.users.verify)
  verify() {
    return implement(contract.users.verify).handler(({ input, context }) =>
      this.usersService.verify(input.params.id, requireViewer(context.request)),
    );
  }

  @Implement(contract.users.unverify)
  unverify() {
    return implement(contract.users.unverify).handler(({ input, context }) =>
      this.usersService.unverify(
        input.params.id,
        requireViewer(context.request),
      ),
    );
  }
}
