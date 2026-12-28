import { oc } from '@orpc/contract';

import { commonErrors } from './common/errors.js';
import { authContract } from './features/auth/contract.js';
import { cardsContract } from './features/cards/contract.js';
import { commentsContract } from './features/comments/contract.js';
import { contactContract } from './features/contact/contract.js';
import { healthContract } from './features/health/contract.js';
import { moderationContract } from './features/moderation/contract.js';
import { notificationsContract } from './features/notifications/contract.js';
import { postsContract } from './features/posts/contract.js';
import { progressContract } from './features/progress/contract.js';
import { serieContract } from './features/serie/contract.js';
import { usersContract } from './features/users/contract.js';

export const contract = oc.errors(commonErrors).prefix('/api').router({
  health: healthContract,
  auth: authContract,
  users: usersContract,
  posts: postsContract,
  comments: commentsContract,
  serie: serieContract,
  cards: cardsContract,
  progress: progressContract,
  contact: contactContract,
  notifications: notificationsContract,
  moderation: moderationContract,
});
