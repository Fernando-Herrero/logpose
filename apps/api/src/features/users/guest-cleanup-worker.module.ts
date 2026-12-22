import { Module } from '@nestjs/common';

import { CoreModule } from '../../core.module.js';
import { AccountDeletionModule } from './account-deletion.module.js';
import { GuestCleanupWorker } from './guest-cleanup.worker.js';
import { UsersPersistenceModule } from './users-persistence.module.js';

@Module({
  imports: [CoreModule, AccountDeletionModule, UsersPersistenceModule],
  providers: [GuestCleanupWorker],
})
export class GuestCleanupWorkerModule {}
