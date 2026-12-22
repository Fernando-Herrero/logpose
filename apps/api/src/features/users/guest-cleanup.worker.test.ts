import 'reflect-metadata';

import { MongoModule } from '@jperezmart/nest-mongodb';
import { ConfigModule } from '@nestjs/config';
import type { TestingModule } from '@nestjs/testing';
import { Test } from '@nestjs/testing';
import type { Response } from 'express';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { mongoClientOptions } from '../../integrations/mongodb/mongodb.config.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthService } from '../auth/auth.service.js';
import { AccountDeletionModule } from './account-deletion.module.js';
import { GuestCleanupWorker } from './guest-cleanup.worker.js';
import { UsersPersistenceModule } from './users-persistence.module.js';

const HOUR_MS = 60 * 60 * 1000;
const anonymous = { kind: 'anonymous' } as const;

let replSet: MongoMemoryReplSet;
let moduleRef: TestingModule;
let auth: AuthService;
let worker: GuestCleanupWorker;
let response: Response;

beforeAll(async () => {
  // El borrado usa una transacción, que exige replica set.
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        ignoreEnvFile: true,
        load: [() => ({ NODE_ENV: 'test' })],
      }),
      MongoModule.forRoot(replSet.getUri(), {
        dbName: 'test',
        ...mongoClientOptions,
      }),
      AuthModule,
      AccountDeletionModule,
      UsersPersistenceModule,
    ],
    providers: [GuestCleanupWorker],
  }).compile();
  // `compile` sin `init`: el temporizador no arranca y cada pasada la lanza el test.
  auth = moduleRef.get(AuthService);
  worker = moduleRef.get(GuestCleanupWorker);
  response = { cookie: () => response } as unknown as Response;
}, 120_000);

afterAll(async () => {
  await moduleRef.close();
  await replSet.stop();
});

it('borra al invitado a las 24 horas, no antes, y deja las cuentas normales', async () => {
  const { user: guest } = await auth.enterAsGuest(anonymous, response);
  const { user: nami } = await auth.register(
    {
      username: 'nami',
      firstName: 'Nami',
      lastName: 'Navegante',
      email: 'nami@logpose.test',
      password: 'mikan-mikan',
      avatar: '/avatars/nami/nami-happy-400.webp',
    },
    anonymous,
    response,
  );
  const hoursLater = (hours: number) => new Date(Date.now() + hours * HOUR_MS);

  await worker.processPending(hoursLater(23.9));
  await expect(auth.getMe(guest._id)).resolves.toMatchObject({
    _id: guest._id,
  });

  await worker.processPending(hoursLater(24));
  await expect(auth.getMe(guest._id)).rejects.toMatchObject({
    code: 'USER_NOT_FOUND',
  });
  await expect(auth.getMe(nami._id)).resolves.toMatchObject({ _id: nami._id });
});
