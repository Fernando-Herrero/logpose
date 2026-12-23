import { Module } from '@nestjs/common';

import { NotificationsModule } from '../notifications/notifications.module.js';
import { PostsPersistenceModule } from '../posts/posts-persistence.module.js';
import { UsersPersistenceModule } from '../users/users-persistence.module.js';
import { CommentsController } from './comments.controller.js';
import { CommentsService } from './comments.service.js';
import { CommentsPersistenceModule } from './comments-persistence.module.js';

@Module({
  imports: [
    CommentsPersistenceModule,
    PostsPersistenceModule,
    UsersPersistenceModule,
    NotificationsModule,
  ],
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule {}
