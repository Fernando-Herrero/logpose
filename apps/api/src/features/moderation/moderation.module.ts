import { Module } from '@nestjs/common';

import { PostsPersistenceModule } from '../posts/posts-persistence.module.js';
import { UsersPersistenceModule } from '../users/users-persistence.module.js';
import { ModerationController } from './moderation.controller.js';
import { ModerationService } from './moderation.service.js';
import { ModerationPersistenceModule } from './moderation-persistence.module.js';

@Module({
  imports: [
    ModerationPersistenceModule,
    UsersPersistenceModule,
    PostsPersistenceModule,
  ],
  controllers: [ModerationController],
  providers: [ModerationService],
})
export class ModerationModule {}
