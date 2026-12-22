import { Module } from '@nestjs/common';

import { NotificationsWorkerModule } from './features/notifications/notifications-worker.module.js';
import { GuestCleanupWorkerModule } from './features/users/guest-cleanup-worker.module.js';

@Module({ imports: [NotificationsWorkerModule, GuestCleanupWorkerModule] })
export class WorkerModule {}
