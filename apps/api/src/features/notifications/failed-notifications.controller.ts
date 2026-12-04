import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { contract } from '../../integrations/orpc/orpc.contract.js';
import { requireViewer } from '../../integrations/orpc/orpc-context.js';
import { FailedNotificationsService } from './failed-notifications.service.js';

const failed = contract.notifications.failed;

@Controller()
export class FailedNotificationsController {
  constructor(
    private readonly failedNotifications: FailedNotificationsService,
  ) {}

  @Implement(failed.list)
  list() {
    return implement(failed.list).handler(({ input, context }) =>
      this.failedNotifications.list(requireViewer(context.request), input),
    );
  }

  @Implement(failed.count)
  count() {
    return implement(failed.count).handler(({ context }) =>
      this.failedNotifications.count(requireViewer(context.request)),
    );
  }

  @Implement(failed.retryAll)
  retryAll() {
    return implement(failed.retryAll).handler(({ context }) =>
      this.failedNotifications.retryAll(requireViewer(context.request)),
    );
  }

  @Implement(failed.retry)
  retry() {
    return implement(failed.retry).handler(({ input, context }) =>
      this.failedNotifications.retry(
        input.params.id,
        requireViewer(context.request),
      ),
    );
  }

  @Implement(failed.discard)
  discard() {
    return implement(failed.discard).handler(({ input, context }) =>
      this.failedNotifications.discard(
        input.params.id,
        requireViewer(context.request),
      ),
    );
  }
}
