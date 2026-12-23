import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { contract } from '../../integrations/orpc/orpc.contract.js';
import { requireViewer } from '../../integrations/orpc/orpc-context.js';
import { Public } from '../auth/public.decorator.js';
import { CommentsService } from './comments.service.js';

@Controller()
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Public()
  @Implement(contract.comments.list)
  list() {
    return implement(contract.comments.list).handler(({ input, context }) =>
      this.commentsService.list(
        input.params.id,
        context.request.viewer,
        input.query,
      ),
    );
  }

  @Implement(contract.comments.create)
  create() {
    return implement(contract.comments.create).handler(({ input, context }) =>
      this.commentsService.create(
        input.params.id,
        requireViewer(context.request),
        input.body.text,
        input.body.parentId,
      ),
    );
  }

  @Implement(contract.comments.toggleLike)
  toggleLike() {
    return implement(contract.comments.toggleLike).handler(
      ({ input, context }) =>
        this.commentsService.toggleLike(
          input.params.id,
          requireViewer(context.request),
        ),
    );
  }

  @Implement(contract.comments.delete)
  delete() {
    return implement(contract.comments.delete).handler(({ input, context }) =>
      this.commentsService.delete(
        input.params.id,
        requireViewer(context.request),
      ),
    );
  }
}
