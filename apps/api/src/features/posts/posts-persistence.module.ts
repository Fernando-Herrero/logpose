import { MongoModule } from '@jperezmart/nest-mongodb';
import { Module } from '@nestjs/common';

import { PostInteractionsPersistence } from './post-interactions.persistence.js';
import { PostsPersistence } from './posts.persistence.js';

@Module({
  imports: [MongoModule.forFeature(['posts'])],
  providers: [PostsPersistence, PostInteractionsPersistence],
  exports: [PostsPersistence, PostInteractionsPersistence],
})
export class PostsPersistenceModule {}
