import { Module } from '@nestjs/common';

import { ContactController } from './contact.controller.js';
import { ContactService } from './contact.service.js';
import { ContactPersistenceModule } from './contact-persistence.module.js';

@Module({
  imports: [ContactPersistenceModule],
  controllers: [ContactController],
  providers: [ContactService],
})
export class ContactModule {}
