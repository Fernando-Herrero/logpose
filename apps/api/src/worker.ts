import './integrations/sentry/instrument.js';
import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';

import { WorkerModule } from './worker.module.js';

// Contexto Nest sin servidor HTTP: solo los workers y lo que inyectan.
const app = await NestFactory.createApplicationContext(WorkerModule);
app.enableShutdownHooks();
