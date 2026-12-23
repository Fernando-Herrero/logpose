import { MongoModule } from '@jperezmart/nest-mongodb';
import { Module } from '@nestjs/common';

import { PostsPersistenceModule } from '../posts/posts-persistence.module.js';
import { UsersPersistenceModule } from '../users/users-persistence.module.js';
import { CommentCountsService } from './comment-counts.service.js';
import { CommentsPersistence } from './comments.persistence.js';

@Module({
  imports: [
    MongoModule.forFeature(['comments']),
    PostsPersistenceModule,
    UsersPersistenceModule,
  ],
  providers: [CommentsPersistence, CommentCountsService],
  exports: [CommentsPersistence, CommentCountsService],
})
export class CommentsPersistenceModule {}
