import { MongoModule } from '@jperezmart/nest-mongodb';
import { Module } from '@nestjs/common';

import { AccountNoticesPersistence } from './account-notices.persistence.js';
import { WarningsPersistence } from './warnings.persistence.js';

@Module({
  imports: [MongoModule.forFeature(['warnings', 'account_notices'])],
  providers: [WarningsPersistence, AccountNoticesPersistence],
  exports: [WarningsPersistence, AccountNoticesPersistence],
})
export class ModerationPersistenceModule {}
