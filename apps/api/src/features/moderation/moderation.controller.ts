import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { contract } from '../../integrations/orpc/orpc.contract.js';
import { requireViewer } from '../../integrations/orpc/orpc-context.js';
import { ModerationService } from './moderation.service.js';

@Controller()
export class ModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  @Implement(contract.moderation.notices)
  notices() {
    return implement(contract.moderation.notices).handler(({ context }) =>
      this.moderationService.notices(requireViewer(context.request)),
    );
  }

  @Implement(contract.moderation.acknowledgeNotices)
  acknowledgeNotices() {
    return implement(contract.moderation.acknowledgeNotices).handler(
      ({ input, context }) =>
        this.moderationService.acknowledgeNotices(
          requireViewer(context.request),
          input,
        ),
    );
  }

  @Implement(contract.moderation.warn)
  warn() {
    return implement(contract.moderation.warn).handler(({ input, context }) =>
      this.moderationService.warn(requireViewer(context.request), input),
    );
  }

  @Implement(contract.moderation.retire)
  retire() {
    return implement(contract.moderation.retire).handler(({ input, context }) =>
      this.moderationService.retire(
        requireViewer(context.request),
        input.params.id,
        input.body,
      ),
    );
  }

  @Implement(contract.moderation.get)
  get() {
    return implement(contract.moderation.get).handler(({ input, context }) =>
      this.moderationService.get(
        requireViewer(context.request),
        input.params.id,
      ),
    );
  }

  @Implement(contract.moderation.reactivate)
  reactivate() {
    return implement(contract.moderation.reactivate).handler(
      ({ input, context }) =>
        this.moderationService.reactivate(
          requireViewer(context.request),
          input.params.id,
        ),
    );
  }
}
