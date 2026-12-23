import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { contract } from '../../integrations/orpc/orpc.contract.js';
import { requireViewer } from '../../integrations/orpc/orpc-context.js';
import { Public } from '../auth/public.decorator.js';
import { PostSearchService } from './post-search.service.js';
import { PostsService } from './posts.service.js';

@Controller()
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly postSearchService: PostSearchService,
  ) {}

  @Public()
  @Implement(contract.posts.list)
  list() {
    return implement(contract.posts.list).handler(({ input, context }) =>
      this.postsService.list(input, context.request.viewer),
    );
  }

  @Implement(contract.posts.search)
  search() {
    return implement(contract.posts.search).handler(({ input, context }) =>
      this.postSearchService.search(input, requireViewer(context.request)),
    );
  }

  @Public()
  @Implement(contract.posts.get)
  get() {
    return implement(contract.posts.get).handler(({ input, context }) =>
      this.postsService.get(input.params.id, context.request.viewer),
    );
  }

  @Implement(contract.posts.toggleLike)
  toggleLike() {
    return implement(contract.posts.toggleLike).handler(({ input, context }) =>
      this.postsService.toggleLike(
        input.params.id,
        requireViewer(context.request),
      ),
    );
  }

  @Implement(contract.posts.toggleBookmark)
  toggleBookmark() {
    return implement(contract.posts.toggleBookmark).handler(
      ({ input, context }) =>
        this.postsService.toggleBookmark(
          input.params.id,
          requireViewer(context.request),
        ),
    );
  }

  @Implement(contract.posts.toggleRetweet)
  toggleRetweet() {
    return implement(contract.posts.toggleRetweet).handler(
      ({ input, context }) =>
        this.postsService.toggleRetweet(
          input.params.id,
          requireViewer(context.request),
        ),
    );
  }

  @Implement(contract.posts.create)
  create() {
    return implement(contract.posts.create).handler(({ input, context }) =>
      this.postsService.create(requireViewer(context.request), input),
    );
  }

  @Implement(contract.posts.delete)
  delete() {
    return implement(contract.posts.delete).handler(({ input, context }) =>
      this.postsService.delete(input.params.id, requireViewer(context.request)),
    );
  }
}
