import { type Db, MongoClient, ObjectId } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { mongoClientOptions } from '../../integrations/mongodb/mongodb.config.js';
import type { UserViewer } from '../auth/access.js';
import { ContactService } from './contact.service.js';
import { ContactMessagesPersistence } from './contact-messages.persistence.js';

const message = {
  name: 'Monkey D.',
  surname: 'Luffy',
  email: 'luffy@logpose.test',
  subject: 'No puedo entrar',
  message: 'La contraseña no me funciona.',
};

const admin: UserViewer = {
  kind: 'user',
  id: new ObjectId().toString(),
  role: 'admin',
};
const user: UserViewer = { ...admin, role: 'user' };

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

// Se mira la base para ver el documento tal cual se guarda.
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

describe('ContactService.list', () => {
  it('un usuario normal recibe FORBIDDEN', async () => {
    await expect(service.list(user, {})).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('el admin ve los mensajes, sin resolver y con la cuenta de quien la tiene', async () => {
    await service.create(message, { kind: 'anonymous' });
    await service.create({ ...message, subject: 'Otra' }, user);

    await expect(service.list(admin, {})).resolves.toEqual({
      messages: [
        {
          _id: expect.any(String),
          ...message,
          subject: 'Otra',
          userId: user.id,
          resolved: false,
          createdAt: expect.any(String),
        },
        {
          _id: expect.any(String),
          ...message,
          resolved: false,
          createdAt: expect.any(String),
        },
      ],
      nextCursor: null,
    });
  });

  it('llegan de 20 en 20, y con el cursor los que faltan', async () => {
    for (let i = 0; i < 21; i++) {
      await service.create(
        { ...message, subject: `Asunto ${i}` },
        { kind: 'anonymous' },
      );
    }

    const first = await service.list(admin, {});
    const second = await service.list(admin, {
      cursor: first.nextCursor ?? undefined,
    });

    expect(first.messages).toHaveLength(20);
    expect(first.messages[0]?.subject).toBe('Asunto 20');
    expect(second.messages.map(({ subject }) => subject)).toEqual(['Asunto 0']);
    expect(second.nextCursor).toBeNull();
  });
});

const createOne = async () => {
  await service.create(message, { kind: 'anonymous' });
  const [created] = (await service.list(admin, {})).messages;
  return created!._id;
};

describe('ContactService.update', () => {
  it('un usuario normal recibe FORBIDDEN', async () => {
    await expect(
      service.update(await createOne(), user, { resolved: true }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('el admin lo marca como resuelto, y puede volver a abrirlo', async () => {
    const id = await createOne();

    await expect(
      service.update(id, admin, { resolved: true }),
    ).resolves.toMatchObject({ _id: id, resolved: true });
    expect((await service.list(admin, {})).messages[0]?.resolved).toBe(true);

    await expect(
      service.update(id, admin, { resolved: false }),
    ).resolves.toMatchObject({ resolved: false });
  });

  it('si el mensaje no existe da CONTACT_MESSAGE_NOT_FOUND', async () => {
    await expect(
      service.update(new ObjectId().toString(), admin, { resolved: true }),
    ).rejects.toMatchObject({ code: 'CONTACT_MESSAGE_NOT_FOUND' });
  });
});

describe('ContactService.delete', () => {
  it('un usuario normal recibe FORBIDDEN', async () => {
    await expect(service.delete(await createOne(), user)).rejects.toMatchObject(
      { code: 'FORBIDDEN' },
    );
  });

  it('el admin borra solo ese mensaje', async () => {
    const id = await createOne();
    await service.create({ ...message, subject: 'Otra' }, user);

    await expect(service.delete(id, admin)).resolves.toEqual({ ok: true });
    const { messages } = await service.list(admin, {});
    expect(messages.map(({ subject }) => subject)).toEqual(['Otra']);
  });

  it('si el mensaje no existe da CONTACT_MESSAGE_NOT_FOUND', async () => {
    await expect(
      service.delete(new ObjectId().toString(), admin),
    ).rejects.toMatchObject({ code: 'CONTACT_MESSAGE_NOT_FOUND' });
  });
});
