import type { WithId } from 'mongodb';

import {
  serializeUserSummary,
  type UserDocument,
} from '../users/user.mappers.js';
import type { FailedNotificationEvent } from './notification-events.persistence.js';

export function serializeFailedNotification(
  { _id, notification, lastError }: FailedNotificationEvent,
  usersById: Map<string, WithId<UserDocument>>,
) {
  const summary = (id: string) => {
    const user = usersById.get(id);
    return user ? serializeUserSummary(user) : null;
  };

  return {
    _id: _id.toString(),
    type: notification.type,
    from: summary(notification.from),
    to: summary(notification.to),
    ...('postId' in notification && { postId: notification.postId }),
    error: lastError.message,
    failedAt: lastError.at.toISOString(),
  };
}
