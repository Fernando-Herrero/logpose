import { hostname } from 'node:os';

import { Injectable } from '@nestjs/common';
import { captureException } from '@sentry/node';

import { PollingWorker } from '../../integrations/worker/polling-worker.js';
import { NotificationEventsPersistence } from './notification-events.persistence.js';
import { NotificationsService } from './notifications.service.js';

@Injectable()
export class NotificationsWorker extends PollingWorker {
  protected readonly pollMs = 2_000;
  private readonly lockedBy = `${hostname()}:${process.pid}`;

  constructor(
    private readonly events: NotificationEventsPersistence,
    private readonly notifications: NotificationsService,
  ) {
    super();
  }

  /**
   * Entrega todo lo que toca según `clock`; lo que falla vuelve a la cola con su espera.
   * La hora se lee en cada evento: en una pasada larga, bloqueo y espera cuentan desde ese momento.
   */
  async processPending(clock = () => new Date()) {
    while (!this.stopped) {
      const event = await this.events.claimNext(clock(), this.lockedBy);
      if (!event) return;

      try {
        await this.notifications.deliver(event.notification);
        await this.events.complete(event._id, this.lockedBy);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const log = `event ${event._id.toString()}: ${message}`;
        this.logger.warn(log);
        if (await this.events.fail(event, this.lockedBy, message, clock())) {
          captureException(error);
          this.logger.error(`no retries left, ${log}`);
        }
      }
    }
  }
}
