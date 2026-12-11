import { Module } from '@nestjs/common';

import { SessionsPersistenceModule } from '../auth/sessions-persistence.module.js';
import { CommentsPersistenceModule } from '../comments/comments-persistence.module.js';
import { ContactPersistenceModule } from '../contact/contact-persistence.module.js';
import { ModerationPersistenceModule } from '../moderation/moderation-persistence.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PostsPersistenceModule } from '../posts/posts-persistence.module.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { UsersPersistenceModule } from './users-persistence.module.js';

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
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
