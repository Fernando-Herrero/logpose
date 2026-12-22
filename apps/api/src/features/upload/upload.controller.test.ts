import 'reflect-metadata';

import { MongoModule } from '@jperezmart/nest-mongodb';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { ORPCModule } from '@orpc/nest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { mongoClientOptions } from '../../integrations/mongodb/mongodb.config.js';
import { orpcModuleOptions } from '../../integrations/orpc/orpc.config.js';
import { AuthModule } from '../auth/auth.module.js';
import { UploadModule } from './upload.module.js';

let mongod: MongoMemoryServer;
let app: INestApplication;
let baseUrl: string;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        ignoreEnvFile: true,
        load: [() => ({ NODE_ENV: 'test' })],
      }),
      ORPCModule.forRootAsync(orpcModuleOptions),
      MongoModule.forRoot(mongod.getUri(), {
        dbName: 'test',
        ...mongoClientOptions,
      }),
      AuthModule,
      UploadModule,
    ],
  }).compile();
  app = moduleRef.createNestApplication({ bodyParser: false, logger: false });
  await app.listen(0);
  baseUrl = await app.getUrl();
}, 120_000);

afterAll(async () => {
  await app.close();
  await mongod.stop();
});

/** Abre una sesión en `path` y devuelve el estado de subir una petición sin ficheros. */
async function uploadStatusAfter(path: string, body: object) {
  const session = await fetch(`${baseUrl}/api/auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const upload = await fetch(`${baseUrl}/api/upload/post-media`, {
    method: 'POST',
    headers: { cookie: session.headers.getSetCookie()[0]!.split(';')[0]! },
  });
  return upload.status;
}

it('un invitado no sube imágenes; una cuenta normal pasa', async () => {
  await expect(uploadStatusAfter('guest', {})).resolves.toBe(403);

  // 503: ha pasado el permiso y se queda en que Cloudinary no está configurado aquí.
  await expect(
    uploadStatusAfter('register', {
      username: 'nami',
      firstName: 'Nami',
      lastName: 'Navegante',
      email: 'nami@logpose.test',
      password: 'mikan-mikan',
      avatar: '/avatars/nami/nami-happy-400.webp',
    }),
  ).resolves.toBe(503);
});
