import { Module } from '@nestjs/common';

import { CommentsPersistenceModule } from '../comments/comments-persistence.module.js';
import { PostsPersistenceModule } from '../posts/posts-persistence.module.js';
import { UsersPersistenceModule } from '../users/users-persistence.module.js';
import { NotificationInboxController } from './notification-inbox.controller.js';
import { NotificationInboxService } from './notification-inbox.service.js';
import { NotificationsPersistenceModule } from './notifications-persistence.module.js';

/** Aparte de `NotificationsModule`, que también carga el worker, que no sirve HTTP. */
@Module({
  imports: [
    NotificationsPersistenceModule,
    UsersPersistenceModule,
    PostsPersistenceModule,
    CommentsPersistenceModule,
  ],
  controllers: [NotificationInboxController],
  providers: [NotificationInboxService],
})
export class NotificationInboxModule {}
