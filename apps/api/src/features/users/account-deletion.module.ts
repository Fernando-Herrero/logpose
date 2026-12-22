import { Module } from '@nestjs/common';

import { SessionsPersistenceModule } from '../auth/sessions-persistence.module.js';
import { CommentsPersistenceModule } from '../comments/comments-persistence.module.js';
import { ContactPersistenceModule } from '../contact/contact-persistence.module.js';
import { ModerationPersistenceModule } from '../moderation/moderation-persistence.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PostsPersistenceModule } from '../posts/posts-persistence.module.js';
import { AccountDeletionService } from './account-deletion.service.js';
import { UsersPersistenceModule } from './users-persistence.module.js';

/** Aparte de `UsersModule` para que el worker borre cuentas sin cargar los endpoints. */
@Module({
  imports: [
    UsersPersistenceModule,
    PostsPersistenceModule,
    CommentsPersistenceModule,
    NotificationsModule,
    SessionsPersistenceModule,
    ContactPersistenceModule,
    ModerationPersistenceModule,
  ],
  providers: [AccountDeletionService],
  exports: [AccountDeletionService],
})
export class AccountDeletionModule {}
