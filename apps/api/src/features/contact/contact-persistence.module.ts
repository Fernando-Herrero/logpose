import { MongoModule } from '@jperezmart/nest-mongodb';
import { Module } from '@nestjs/common';

import { ContactMessagesPersistence } from './contact-messages.persistence.js';

@Module({
  imports: [MongoModule.forFeature(['contact_messages'])],
  providers: [ContactMessagesPersistence],
  exports: [ContactMessagesPersistence],
})
export class ContactPersistenceModule {}
