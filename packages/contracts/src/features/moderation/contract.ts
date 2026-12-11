import { oc } from '@orpc/contract';

import { postsErrors } from '../posts/contract.js';
import { usersErrors } from '../users/contract.js';
import {
  accountNoticesSchema,
  acknowledgeNoticesInputSchema,
  acknowledgeNoticesOutputSchema,
  retireWarningInputSchema,
  userModerationParamsSchema,
  userModerationSchema,
  warnInputSchema,
} from './schemas.js';

const { USER_NOT_FOUND } = usersErrors;

export const moderationContract = oc
  .tag('Moderation')
  .prefix('/moderation')
  .router({
    get: oc
      .route({
        method: 'GET',
        path: '/users/{id}',
        inputStructure: 'detailed',
        description: "A user's warnings and whether it is active (admin only)",
      })
      .input(userModerationParamsSchema)
      .errors({ USER_NOT_FOUND })
      .output(userModerationSchema),

    warn: oc
      .route({
        method: 'POST',
        path: '/warnings',
        description:
          'Warn a user, or the author of a post (admin only); the third active warning suspends the account',
      })
      .input(warnInputSchema)
      .errors({
        USER_NOT_FOUND,
        ...postsErrors,
        USER_SUSPENDED: { status: 409, message: 'User is already suspended' },
      })
      .output(userModerationSchema),

    retire: oc
      .route({
        method: 'POST',
        path: '/warnings/{id}/retire',
        inputStructure: 'detailed',
        description:
          'Retire a warning (admin only); below three active warnings the account is reactivated',
      })
      .input(retireWarningInputSchema)
      .errors({
        WARNING_NOT_FOUND: { status: 404, message: 'Warning not found' },
        WARNING_ALREADY_RETIRED: {
          status: 409,
          message: 'Warning is already retired',
        },
      })
      .output(userModerationSchema),

    reactivate: oc
      .route({
        method: 'POST',
        path: '/users/{id}/reactivate',
        inputStructure: 'detailed',
        description:
          'Reactivate a suspended account, keeping its warnings (admin only)',
      })
      .input(userModerationParamsSchema)
      .errors({
        USER_NOT_FOUND,
        USER_NOT_SUSPENDED: { status: 409, message: 'User is not suspended' },
      })
      .output(userModerationSchema),

    notices: oc
      .route({
        method: 'GET',
        path: '/notices',
        description: "The viewer's unseen notices, newest first",
      })
      .output(accountNoticesSchema),

    acknowledgeNotices: oc
      .route({
        method: 'POST',
        path: '/notices/acknowledge',
        description: "Mark the viewer's notices up to one as seen",
      })
      .input(acknowledgeNoticesInputSchema)
      .output(acknowledgeNoticesOutputSchema),
  });
