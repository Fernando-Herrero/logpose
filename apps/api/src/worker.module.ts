import { Module } from '@nestjs/common';

import { NotificationsWorkerModule } from './features/notifications/notifications-worker.module.js';
import { GuestCleanupWorkerModule } from './features/users/guest-cleanup-worker.module.js';
import { HeartbeatWorker } from './integrations/worker/heartbeat.worker.js';

@Module({
  imports: [NotificationsWorkerModule, GuestCleanupWorkerModule],
  providers: [HeartbeatWorker],
})
export class WorkerModule {}
