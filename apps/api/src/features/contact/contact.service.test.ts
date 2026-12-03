import { type Db, MongoClient, ObjectId } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { mongoClientOptions } from '../../integrations/mongodb/mongodb.config.js';
import { ContactService } from './contact.service.js';
import { ContactMessagesPersistence } from './contact-messages.persistence.js';

const message = {
  name: 'Monkey D.',
  surname: 'Luffy',
  email: 'luffy@logpose.test',
  subject: 'No puedo entrar',
  message: 'La contraseña no me funciona.',
};

let mongod: MongoMemoryServer;
let client: MongoClient;
let db: Db;
let service: ContactService;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  client = await MongoClient.connect(mongod.getUri(), mongoClientOptions);
  db = client.db('test');
  service = new ContactService(
    new ContactMessagesPersistence(db.collection('contact_messages')),
  );
}, 120_000);

afterAll(async () => {
  await client.close();
  await mongod.stop();
});

beforeEach(() => db.collection('contact_messages').deleteMany());

// Se mira la base: todavía no hay ninguna procedure que lea los mensajes.
const stored = () => db.collection('contact_messages').find().toArray();

describe('ContactService.create', () => {
  it('guarda el mensaje de quien escribe sin cuenta', async () => {
    await service.create(message, { kind: 'anonymous' });

    await expect(stored()).resolves.toEqual([
      {
        _id: expect.any(ObjectId),
        ...message,
        createdAt: expect.any(Date),
      },
    ]);
  });

  it('con sesión guarda también de qué cuenta viene', async () => {
    const id = new ObjectId();

    await service.create(message, {
      kind: 'user',
      id: id.toString(),
      role: 'user',
    });

    await expect(stored()).resolves.toMatchObject([{ ...message, userId: id }]);
  });
});
