import {
  type BeforeApplicationShutdown,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { captureException } from '@sentry/node';

/** Tarea que se repite mientras el proceso vive: pasada, pausa y otra pasada. */
export abstract class PollingWorker
  implements OnApplicationBootstrap, BeforeApplicationShutdown
{
  protected readonly logger = new Logger(this.constructor.name);
  protected stopped = false;
  private timer?: NodeJS.Timeout;
  private pass = Promise.resolve();

  /** Pausa entre el final de una pasada y el principio de la siguiente. */
  protected abstract readonly pollMs: number;

  /** Una pasada; si es larga, mira `stopped` para acabar pronto al apagar. */
  abstract processPending(): Promise<void>;

  onApplicationBootstrap() {
    this.schedule();
  }

  /** Deja de recoger y espera a que acabe la pasada en curso. */
  async beforeApplicationShutdown() {
    this.stopped = true;
    clearTimeout(this.timer);
    await this.pass;
  }

  /** La pasada siguiente se programa al acabar la anterior: nunca hay dos a la vez. */
  private schedule() {
    this.timer = setTimeout(() => {
      this.pass = this.processPending()
        .catch((error: unknown) => {
          captureException(error);
          this.logger.error(error);
        })
        .then(() => {
          if (!this.stopped) this.schedule();
        });
    }, this.pollMs);
  }
}
