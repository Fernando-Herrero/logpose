import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { contract } from '../../integrations/orpc/orpc.contract.js';
import { requireViewer } from '../../integrations/orpc/orpc-context.js';
import { NotificationInboxService } from './notification-inbox.service.js';

@Controller()
export class NotificationInboxController {
  constructor(private readonly inbox: NotificationInboxService) {}

  @Implement(contract.notifications.list)
  list() {
    return implement(contract.notifications.list).handler(
      ({ input, context }) =>
        this.inbox.list(requireViewer(context.request), input),
    );
  }

  @Implement(contract.notifications.unreadCount)
  unreadCount() {
    return implement(contract.notifications.unreadCount).handler(
      ({ context }) => this.inbox.unreadCount(requireViewer(context.request)),
    );
  }

  @Implement(contract.notifications.markRead)
  markRead() {
    return implement(contract.notifications.markRead).handler(
      ({ input, context }) =>
        this.inbox.markRead(requireViewer(context.request), input.upTo),
    );
  }
}
