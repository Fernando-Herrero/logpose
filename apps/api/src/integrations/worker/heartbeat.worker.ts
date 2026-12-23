import { Injectable } from '@nestjs/common';
import { captureCheckIn } from '@sentry/node';

import { PollingWorker } from './polling-worker.js';

/** Dice a Sentry que el proceso sigue vivo: si deja de oírlo, avisa por correo, también si no llegó a arrancar. */
@Injectable()
export class HeartbeatWorker extends PollingWorker {
  protected readonly pollMs = 60_000;

  async processPending() {
    captureCheckIn(
      { monitorSlug: 'worker', status: 'ok' },
      // En minutos. Señal cada uno y aviso a los diez: un despliegue no llega a disparar el correo.
      {
        schedule: { type: 'interval', value: 5, unit: 'minute' },
        checkinMargin: 5,
      },
    );
  }
}
