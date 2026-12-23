import 'reflect-metadata';

import { DEFAULT_USER_PREFERENCES } from '@logpose/contracts/common/user.schemas';
import { Logger } from '@nestjs/common';
import { type ClientSession, type Db, MongoClient, ObjectId } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { mongoClientOptions } from '../../integrations/mongodb/mongodb.config.js';
import type { UserDocument } from '../users/user.mappers.js';
import { UsersPersistence } from '../users/users.persistence.js';
import {
  type NotificationEventDocument,
  NotificationEventsPersistence,
} from './notification-events.persistence.js';
import { NotificationsPersistence } from './notifications.persistence.js';
import { NotificationsService } from './notifications.service.js';
import { NotificationsWorker } from './notifications.worker.js';

/** Usuario completo como lo crea `AuthService.register`. */
const newUser = (username: string): Omit<UserDocument, '_id'> => ({
  username,
  firstName: 'Monkey',
  lastName: 'D.',
  email: `${username}@logpose.test`,
  password: 'hash',
  avatar: '/avatars/default.png',
  privacy: {
    showPosts: true,
    showLikes: true,
    showBookmarked: true,
    showComments: true,
  },
  preferences: DEFAULT_USER_PREFERENCES,
  role: 'user',
  verified: false,
  isActive: true,
  experience: 0,
  lastWatchedEpisode: 0,
  unlockedCards: {
    characters: [],
    items: [],
    fruits: [],
    swords: [],
    boats: [],
  },
  followers: [],
  following: [],
});

let mongod: MongoMemoryServer;
let client: MongoClient;
let db: Db;
/** `notify` va siempre en la sesión de una acción; aquí basta una sin transacción. */
let session: ClientSession;
let usersPersistence: UsersPersistence;
let notificationsService: NotificationsService;
let worker: NotificationsWorker;
let eventsPersistence: NotificationEventsPersistence;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  client = await MongoClient.connect(mongod.getUri(), mongoClientOptions);
  db = client.db('test');
  session = client.startSession();

  usersPersistence = new UsersPersistence(db.collection('users'));
  await usersPersistence.onModuleInit();
  const notificationsPersistence = new NotificationsPersistence(
    db.collection('notifications'),
  );
  await notificationsPersistence.onModuleInit();
  eventsPersistence = new NotificationEventsPersistence(
    db.collection('notification_events'),
  );
  await eventsPersistence.onModuleInit();
  notificationsService = new NotificationsService(
    usersPersistence,
    notificationsPersistence,
    eventsPersistence,
  );
  worker = new NotificationsWorker(eventsPersistence, notificationsService);
});

afterAll(async () => {
  await session.endSession();
  await client.close();
  await mongod.stop();
});

const create = async (username: string) =>
  (await usersPersistence.insert(newUser(username)))._id.toString();

const eventsFor = (to: string) =>
  db
    .collection('notification_events')
    .find({ 'notification.to': to })
    .toArray();

const notificationsTo = (to: string) =>
  db
    .collection('notifications')
    .find({ to: new ObjectId(to) })
    .toArray();

const secondsFromNow = (seconds: number) =>
  new Date(Date.now() + seconds * 1_000);

/** Hace fallar `notifications.insert` sin mocks: ningún documento cumple el validador. */
const failNotifications = () =>
  db.command({
    collMod: 'notifications',
    validator: { never: { $exists: true } },
  });
const restoreNotifications = () =>
  db.command({ collMod: 'notifications', validator: {} });

describe('NotificationsWorker.processPending', () => {
  it('dos eventos idénticos dejan una notificación y ningún evento', async () => {
    const from = await create('wk_dup_from');
    const to = await create('wk_dup_to');
    const postId = new ObjectId().toString();

    await notificationsService.notify(
      { type: 'like', to, from, postId },
      session,
    );
    await notificationsService.notify(
      { type: 'like', to, from, postId },
      session,
    );
    await worker.processPending();

    expect(await notificationsTo(to)).toHaveLength(1);
    expect(await eventsFor(to)).toHaveLength(0);
  });

  it('cada comentario avisa por separado, y con `comments` apagado no avisa', async () => {
    const from = await create('wk_comment_from');
    const to = await create('wk_comment_to');
    const postId = new ObjectId().toString();
    const notifyComment = (commentId: ObjectId) =>
      notificationsService.notify(
        { type: 'comment', to, from, postId, commentId: commentId.toString() },
        session,
      );
    const [first, second] = [new ObjectId(), new ObjectId()];

    await notifyComment(first);
    await notifyComment(second);
    await worker.processPending();
    await db
      .collection('users')
      .updateOne(
        { _id: new ObjectId(to) },
        { $set: { 'preferences.notifications.comments': false } },
      );
    await notifyComment(new ObjectId());
    await worker.processPending();

    const saved = await notificationsTo(to);
    expect(saved).toHaveLength(2);
    expect(saved).toEqual(
      expect.arrayContaining(
        [first, second].map(commentId =>
          expect.objectContaining({
            type: 'comment',
            postId: new ObjectId(postId),
            commentId,
          }),
        ),
      ),
    );
  });

  it('si crear la notificación falla, el evento sigue pending con attempts 1 y no se reintenta hasta 2 s después', async () => {
    const from = await create('wk_retry_from');
    const to = await create('wk_retry_to');
    await notificationsService.notify({ type: 'follow', to, from }, session);

    await failNotifications();
    try {
      await worker.processPending();
      const [failed] = await eventsFor(to);
      expect(failed).toMatchObject({ status: 'pending', attempts: 1 });
      expect(failed!.lastError.message).toBeTruthy();

      // Aún no toca: sigue en attempts 1.
      await worker.processPending(() => secondsFromNow(1));
      expect((await eventsFor(to))[0]).toMatchObject({ attempts: 1 });
    } finally {
      await restoreNotifications();
    }

    await worker.processPending(() => secondsFromNow(2));

    expect(await notificationsTo(to)).toHaveLength(1);
    expect(await eventsFor(to)).toHaveLength(0);
  });

  it('las esperas entre intentos son 2, 4, 8, 16 y 32 s, y solo el sexto fallo se registra como error y deja el evento failed', async () => {
    const from = await create('wk_backoff_from');
    const to = await create('wk_backoff_to');
    await notificationsService.notify({ type: 'follow', to, from }, session);

    const logError = vi.spyOn(Logger.prototype, 'error');
    await failNotifications();
    try {
      // Intento 1 ahora; los siguientes en cuanto vence cada espera.
      const waits = [0, 2, 4, 8, 16, 32];
      let clock = 0;
      for (const [index, wait] of waits.entries()) {
        clock += wait;
        expect(logError).not.toHaveBeenCalled();
        if (index > 0) {
          // Un segundo antes de que venza la espera, no se toca.
          await worker.processPending(() => secondsFromNow(clock - 1));
          expect((await eventsFor(to))[0]).toMatchObject({ attempts: index });
        }
        await worker.processPending(() => secondsFromNow(clock));
        expect((await eventsFor(to))[0]).toMatchObject({ attempts: index + 1 });
      }

      const [event] = await eventsFor(to);
      expect(event).toMatchObject({ status: 'failed', attempts: 6 });
      expect(logError).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining(event!._id.toString()),
      );
      expect(event!.lastError.message).toBeTruthy();

      await worker.processPending(() => secondsFromNow(1_000));
      expect((await eventsFor(to))[0]).toMatchObject({ attempts: 6 });
    } finally {
      logError.mockRestore();
      await restoreNotifications();
    }

    await worker.processPending(() => secondsFromNow(1_000));
    expect(await notificationsTo(to)).toHaveLength(0);
  });

  it('dos pasadas a la vez no duplican nada', async () => {
    const from = await create('wk_conc_from');
    const to = await create('wk_conc_to');
    const post1 = new ObjectId().toString();
    const post2 = new ObjectId().toString();
    await notificationsService.notify(
      {
        type: 'like',
        to,
        from,
        postId: post1,
      },
      session,
    );
    await notificationsService.notify(
      {
        type: 'like',
        to,
        from,
        postId: post2,
      },
      session,
    );
    await notificationsService.notify({ type: 'follow', to, from }, session);

    // El índice único taparía una doble entrega: se cuentan las entregas, no las notificaciones.
    const deliver = vi.spyOn(notificationsService, 'deliver');
    await Promise.all([worker.processPending(), worker.processPending()]);

    expect(deliver).toHaveBeenCalledTimes(3);
    deliver.mockRestore();
    expect(await notificationsTo(to)).toHaveLength(3);
    expect(await eventsFor(to)).toHaveLength(0);
  });

  it('un evento bloqueado hasta dentro de 30 s no se coge antes y sí después', async () => {
    const from = await create('wk_lock_from');
    const to = await create('wk_lock_to');
    await db.collection('notification_events').insertOne({
      notification: { type: 'follow', to, from },
      status: 'pending',
      attempts: 0,
      availableAt: secondsFromNow(30),
      lockedBy: 'otro-host:1',
      createdAt: new Date(),
    });

    await worker.processPending(() => secondsFromNow(29));
    expect(await eventsFor(to)).toHaveLength(1);
    expect(await notificationsTo(to)).toHaveLength(0);

    await worker.processPending(() => secondsFromNow(31));
    expect(await eventsFor(to)).toHaveLength(0);
    expect(await notificationsTo(to)).toHaveLength(1);
  });

  it('un evento cuyo remitente ya no existe se descarta sin notificación', async () => {
    const from = new ObjectId().toString();
    const to = await create('wk_ghost_sender_to');
    await notificationsService.notify({ type: 'follow', to, from }, session);

    await worker.processPending();

    expect(await eventsFor(to)).toHaveLength(0);
    expect(await notificationsTo(to)).toHaveLength(0);
  });

  it('un worker cuyo bloqueo cogió otro no completa ni falla el evento', async () => {
    const event: NotificationEventDocument = {
      _id: new ObjectId(),
      notification: {
        type: 'follow',
        to: new ObjectId().toString(),
        from: new ObjectId().toString(),
      },
      status: 'pending',
      attempts: 5,
      availableAt: secondsFromNow(30),
      lockedBy: 'otro-host:1',
      createdAt: new Date(),
    };
    const events = db.collection<NotificationEventDocument>(
      'notification_events',
    );
    await events.insertOne(event);

    await expect(
      eventsPersistence.fail(event, 'este-host:2', 'boom', new Date()),
    ).resolves.toBe(false);
    await eventsPersistence.complete(event._id, 'este-host:2');

    await expect(events.findOne({ _id: event._id })).resolves.toEqual(event);
  });

  it('un evento cuyo destinatario no existe se descarta sin notificación ni failed', async () => {
    const from = await create('wk_ghost_from');
    const to = new ObjectId().toString();
    await notificationsService.notify({ type: 'follow', to, from }, session);

    await worker.processPending();

    expect(await eventsFor(to)).toHaveLength(0);
    expect(await notificationsTo(to)).toHaveLength(0);
    await expect(
      db
        .collection('notification_events')
        .countDocuments({ 'notification.to': to, status: 'failed' }),
    ).resolves.toBe(0);
  });

  it('al parar, acaba el aviso en curso y deja el siguiente en la cola', async () => {
    const from = await create('wk_stop_from');
    const to = await create('wk_stop_to');
    await notificationsService.notify({ type: 'follow', to, from }, session);
    await notificationsService.notify(
      { type: 'like', to, from, postId: new ObjectId().toString() },
      session,
    );

    // Worker propio: tras parar ya no recoge nada, y los demás tests usan `worker`.
    const stopping = new NotificationsWorker(
      eventsPersistence,
      notificationsService,
    );
    const original = notificationsService.deliver.bind(notificationsService);
    let shutdown: Promise<void> | undefined;
    const deliver = vi
      .spyOn(notificationsService, 'deliver')
      .mockImplementation(async notification => {
        shutdown ??= stopping.beforeApplicationShutdown();
        await original(notification);
      });
    await stopping.processPending();
    await shutdown;

    expect(deliver).toHaveBeenCalledTimes(1);
    deliver.mockRestore();
    expect(await notificationsTo(to)).toHaveLength(1);
    expect(await eventsFor(to)).toHaveLength(1);

    await worker.processPending();
    expect(await notificationsTo(to)).toHaveLength(2);
  });
});
