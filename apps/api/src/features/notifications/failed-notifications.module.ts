import { Module } from '@nestjs/common';

import { UsersPersistenceModule } from '../users/users-persistence.module.js';
import { FailedNotificationsController } from './failed-notifications.controller.js';
import { FailedNotificationsService } from './failed-notifications.service.js';
import { NotificationsPersistenceModule } from './notifications-persistence.module.js';

/** Aparte de `NotificationsModule`, que también carga el worker, que no sirve HTTP. */
@Module({
  imports: [NotificationsPersistenceModule, UsersPersistenceModule],
  controllers: [FailedNotificationsController],
  providers: [FailedNotificationsService],
})
export class FailedNotificationsModule {}
