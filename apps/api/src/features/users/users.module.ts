import { Module } from '@nestjs/common';

import { CommentsPersistenceModule } from '../comments/comments-persistence.module.js';
import { ModerationPersistenceModule } from '../moderation/moderation-persistence.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PostsPersistenceModule } from '../posts/posts-persistence.module.js';
import { AccountDeletionModule } from './account-deletion.module.js';
import { FollowsService } from './follows.service.js';
import { UserPostsService } from './user-posts.service.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { UsersPersistenceModule } from './users-persistence.module.js';

@Module({
  imports: [
    UsersPersistenceModule,
    PostsPersistenceModule,
    CommentsPersistenceModule,
    NotificationsModule,
    ModerationPersistenceModule,
    AccountDeletionModule,
  ],
  controllers: [UsersController],
  providers: [UsersService, UserPostsService, FollowsService],
})
export class UsersModule {}
