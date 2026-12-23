import { oc } from '@orpc/contract';

import {
  failedNotificationCountSchema,
  failedNotificationIdParamsSchema,
  failedNotificationOkSchema,
  failedNotificationPageSchema,
  listFailedNotificationsInputSchema,
  listNotificationsInputSchema,
  notificationPageSchema,
  retryAllFailedNotificationsOutputSchema,
} from './schemas.js';

const failedNotificationErrors = {
  FAILED_NOTIFICATION_NOT_FOUND: {
    status: 404,
    message: 'Failed notification not found',
  },
} as const;

export const notificationsContract = oc
  .tag('Notifications')
  .prefix('/notifications')
  .router({
    list: oc
      .route({
        method: 'GET',
        path: '/',
        description: 'List own notifications, newest first (cursor pagination)',
      })
      .input(listNotificationsInputSchema)
      .output(notificationPageSchema),

    failed: oc.prefix('/failed').router({
      list: oc
        .route({
          method: 'GET',
          path: '/',
          description:
            'List notifications that ran out of retries, newest first (admin only, cursor pagination)',
        })
        .input(listFailedNotificationsInputSchema)
        .output(failedNotificationPageSchema),

      count: oc
        .route({
          method: 'GET',
          path: '/count',
          description:
            'Count notifications that ran out of retries (admin only)',
        })
        .output(failedNotificationCountSchema),

      retryAll: oc
        .route({
          method: 'POST',
          path: '/retry',
          description: 'Queue every failed notification again (admin only)',
        })
        .output(retryAllFailedNotificationsOutputSchema),

      retry: oc
        .route({
          method: 'POST',
          path: '/{id}/retry',
          inputStructure: 'detailed',
          description: 'Queue a failed notification again (admin only)',
        })
        .input(failedNotificationIdParamsSchema)
        .errors(failedNotificationErrors)
        .output(failedNotificationOkSchema),

      discard: oc
        .route({
          method: 'DELETE',
          path: '/{id}',
          inputStructure: 'detailed',
          description:
            'Delete a failed notification without sending it (admin only)',
        })
        .input(failedNotificationIdParamsSchema)
        .errors(failedNotificationErrors)
        .output(failedNotificationOkSchema),
    }),
  });
