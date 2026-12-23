import 'reflect-metadata';

import { MongoTransactionService } from '@jperezmart/nest-mongodb';
import { DEFAULT_USER_PREFERENCES } from '@logpose/contracts/common/user.schemas';
import { type ClientSession, type Db, MongoClient, ObjectId } from 'mongodb';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { mongoClientOptions } from '../../integrations/mongodb/mongodb.config.js';
import type { UserViewer, Viewer } from '../auth/access.js';
import {
  type CommentDocument,
  CommentsPersistence,
} from '../comments/comments.persistence.js';
import { WarningsPersistence } from '../moderation/warnings.persistence.js';
import { NotificationEventsPersistence } from '../notifications/notification-events.persistence.js';
import { NotificationsPersistence } from '../notifications/notifications.persistence.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { NotificationsWorker } from '../notifications/notifications.worker.js';
import { PostInteractionsPersistence } from '../posts/post-interactions.persistence.js';
import type { PostDocument } from '../posts/posts.mappers.js';
import { PostsPersistence } from '../posts/posts.persistence.js';
import { FollowsService } from './follows.service.js';
import type { UserDocument } from './user.mappers.js';
import { UserPostsService } from './user-posts.service.js';
import { UsersPersistence } from './users.persistence.js';
import { UsersService } from './users.service.js';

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

let replSet: MongoMemoryReplSet;
let client: MongoClient;
let db: Db;
/** Sesión sin transacción para sembrar con métodos que la exigen. */
let session: ClientSession;
let usersPersistence: UsersPersistence;
let service: UsersService;
let userPosts: UserPostsService;
let interactionsPersistence: PostInteractionsPersistence;
let follows: FollowsService;
let worker: NotificationsWorker;

beforeAll(async () => {
  // Las transacciones exigen replica set.
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  client = await MongoClient.connect(replSet.getUri(), mongoClientOptions);
  db = client.db('test');
  session = client.startSession();

  usersPersistence = new UsersPersistence(db.collection('users'));
  await usersPersistence.onModuleInit();
  const notificationsPersistence = new NotificationsPersistence(
    db.collection('notifications'),
  );
  await notificationsPersistence.onModuleInit();
  const notificationEventsPersistence = new NotificationEventsPersistence(
    db.collection('notification_events'),
  );
  await notificationEventsPersistence.onModuleInit();
  const notificationsService = new NotificationsService(
    usersPersistence,
    notificationsPersistence,
    notificationEventsPersistence,
  );
  worker = new NotificationsWorker(
    notificationEventsPersistence,
    notificationsService,
  );
  const postsPersistence = new PostsPersistence(db.collection('posts'));
  const commentsPersistence = new CommentsPersistence(
    db.collection('comments'),
  );
  const transactions = new MongoTransactionService(client);
  interactionsPersistence = new PostInteractionsPersistence(
    db.collection('posts'),
    postsPersistence,
  );
  userPosts = new UserPostsService(
    usersPersistence,
    postsPersistence,
    interactionsPersistence,
    commentsPersistence,
  );
  follows = new FollowsService(
    usersPersistence,
    notificationsService,
    transactions,
  );
  service = new UsersService(
    usersPersistence,
    new WarningsPersistence(db.collection('warnings')),
  );
}, 120_000);

afterAll(async () => {
  await session.endSession();
  await client.close();
  await replSet.stop();
});

// Mongo real en memoria: el fallo nace del índice único, que un mock no tiene.
describe('UsersService.update', () => {
  it('un username que ya usa otro usuario lanza USERNAME_TAKEN', async () => {
    const luffy = await usersPersistence.insert(newUser('luffy'));
    const zoro = await usersPersistence.insert(newUser('zoro'));
    const zoroId = zoro._id.toString();
    const viewer: Viewer = { kind: 'user', id: zoroId, role: 'user' };

    await expect(
      service.update(zoroId, viewer, { username: luffy.username }),
    ).rejects.toMatchObject({ code: 'USERNAME_TAKEN' });
  });

  it('null quita el campo del documento y deja los demás', async () => {
    const vivi = await usersPersistence.insert({
      ...newUser('vivi'),
      displayName: 'Miss Wednesday',
      bio: 'Princesa',
    });
    const viviId = vivi._id.toString();
    const viewer: Viewer = { kind: 'user', id: viviId, role: 'user' };

    const updated = await service.update(viviId, viewer, { displayName: null });
    const stored = await db.collection('users').findOne({ _id: vivi._id });

    expect(updated.displayName).toBeUndefined();
    expect(stored).not.toHaveProperty('displayName');
    expect(stored).toMatchObject({ bio: 'Princesa' });
  });
});

describe('UsersService.updatePreferences', () => {
  it('dos ajustes del mismo grupo cambiados a la vez se guardan los dos', async () => {
    const nami = await usersPersistence.insert(newUser('pref_nami'));
    const namiId = nami._id.toString();
    const viewer: UserViewer = { kind: 'user', id: namiId, role: 'user' };

    await Promise.all([
      service.updatePreferences(namiId, viewer, {
        accessibility: { reduceMotion: true },
      }),
      service.updatePreferences(namiId, viewer, {
        accessibility: { fontScale: 'lg' },
      }),
    ]);
    const stored = await usersPersistence.findById(namiId);

    expect(stored?.preferences?.accessibility).toEqual({
      ...DEFAULT_USER_PREFERENCES.accessibility,
      reduceMotion: true,
      fontScale: 'lg',
    });
  });

  it('a un usuario sin preferences en Mongo le guarda el ajuste y le sirve el resto por defecto', async () => {
    const usopp = await usersPersistence.insert(newUser('pref_usopp'));
    const usoppId = usopp._id.toString();
    const viewer: UserViewer = { kind: 'user', id: usoppId, role: 'user' };
    await db
      .collection('users')
      .updateOne({ _id: usopp._id }, { $unset: { preferences: '' } });

    const updated = await service.updatePreferences(usoppId, viewer, {
      timeline: { compactMode: true },
    });

    expect(updated.preferences).toEqual({
      ...DEFAULT_USER_PREFERENCES,
      timeline: { ...DEFAULT_USER_PREFERENCES.timeline, compactMode: true },
    });
  });

  it('guarda que el usuario salta los episodios de relleno y lo devuelve', async () => {
    const zoro = await usersPersistence.insert(newUser('pref_zoro'));
    const zoroId = zoro._id.toString();
    const viewer: UserViewer = { kind: 'user', id: zoroId, role: 'user' };

    const updated = await service.updatePreferences(zoroId, viewer, {
      serie: { skipFiller: true },
    });
    const stored = await usersPersistence.findById(zoroId);

    expect(updated.preferences.serie.skipFiller).toBe(true);
    expect(stored?.preferences?.serie.skipFiller).toBe(true);
  });

  it('a un usuario sin preferences en Mongo le sirve serie con el relleno sin saltar', async () => {
    const brook = await usersPersistence.insert(newUser('pref_brook'));
    const brookId = brook._id.toString();
    const viewer: UserViewer = { kind: 'user', id: brookId, role: 'user' };
    await db
      .collection('users')
      .updateOne({ _id: brook._id }, { $unset: { preferences: '' } });

    const updated = await service.updatePreferences(brookId, viewer, {
      timeline: { compactMode: true },
    });

    expect(updated.preferences.serie).toEqual({ skipFiller: false });
  });
});

describe('UserPostsService, pestaña privada del perfil', () => {
  let robinId: string;

  beforeAll(async () => {
    const robin = await usersPersistence.insert({
      ...newUser('robin'),
      privacy: {
        showPosts: true,
        showLikes: false,
        showBookmarked: true,
        showComments: true,
      },
    });
    robinId = robin._id.toString();
  });

  it('un anónimo recibe PRIVACY_DENIED', async () => {
    await expect(
      userPosts.getLikedPosts(robinId, { kind: 'anonymous' }, {}),
    ).rejects.toMatchObject({ code: 'PRIVACY_DENIED' });
  });

  it('el dueño ve la lista, vacía sin posts', async () => {
    await expect(
      userPosts.getLikedPosts(
        robinId,
        {
          kind: 'user',
          id: robinId,
          role: 'user',
        },
        {},
      ),
    ).resolves.toEqual({ posts: [], nextCursor: null });
  });

  it('un admin ve la lista, vacía sin posts', async () => {
    // El rol viaja en el viewer de sesión: el servicio no lo vuelve a leer de Mongo.
    const admin: Viewer = {
      kind: 'user',
      id: new ObjectId().toString(),
      role: 'admin',
    };

    await expect(userPosts.getLikedPosts(robinId, admin, {})).resolves.toEqual({
      posts: [],
      nextCursor: null,
    });
  });
});

describe('UsersService.list', () => {
  const admin: UserViewer = {
    kind: 'user',
    id: new ObjectId().toString(),
    role: 'admin',
  };
  const usernames = Array.from({ length: 21 }, (_, i) => `recluta${i}`);

  beforeAll(async () => {
    for (const username of usernames) {
      await usersPersistence.insert({
        ...newUser(username),
        lastName: 'Marine',
      });
    }
    await usersPersistence.insert({
      ...newUser('crocodile'),
      firstName: 'Sir',
      lastName: 'Alabasta',
      displayName: 'Mr. 0',
      email: 'jefe@baroque.test',
    });
  });

  beforeEach(async () => {
    await db.collection('warnings').deleteMany({});
  });

  it('un usuario normal recibe FORBIDDEN', async () => {
    await expect(
      service.list({ ...admin, role: 'user' }, {}),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('sin búsqueda llegan 20, con el más nuevo primero y sin contraseña', async () => {
    const page = await service.list(admin, {});

    expect(page.users).toHaveLength(20);
    expect(page.users[0]).toMatchObject({
      username: 'crocodile',
      email: 'jefe@baroque.test',
      createdAt: expect.any(String),
    });
    expect(page.users[0]).not.toHaveProperty('password');
  });

  it('cuenta solo los avisos sin retirar', async () => {
    const crocodile = await usersPersistence.findByEmail('jefe@baroque.test');
    const warning = (retired: boolean) => ({
      userId: crocodile!._id,
      reason: 'Golpe de estado',
      createdAt: new Date(),
      ...(retired && { retired: { reason: 'Error', at: new Date() } }),
    });
    await db
      .collection('warnings')
      .insertMany([warning(false), warning(false), warning(true)]);

    const page = await service.list(admin, {});

    expect(page.users[0]).toMatchObject({
      username: 'crocodile',
      warningsCount: 2,
    });
    expect(page.users[1]).toMatchObject({ warningsCount: 0 });
  });

  it('con el cursor llega el que falta, sin repetidos y sin nextCursor', async () => {
    const first = await service.list(admin, { search: 'marine' });
    const second = await service.list(admin, {
      search: 'marine',
      cursor: first.nextCursor ?? undefined,
    });

    expect(first.users.map(user => user.username)).toEqual(
      usernames.slice(1).reverse(),
    );
    expect(second.users.map(user => user.username)).toEqual(['recluta0']);
    expect(second.nextCursor).toBeNull();
  });

  it.each([
    ['username', 'CROCO'],
    ['nombre', 'sir'],
    ['apellido', 'alabasta'],
    ['nombre visible', 'mr. 0'],
    ['email', 'baroque'],
  ])('busca por %s sin distinguir mayúsculas', async (_field, search) => {
    const page = await service.list(admin, { search });

    expect(page.users.map(user => user.username)).toEqual(['crocodile']);
  });

  it('un punto se busca como punto, no como comodín', async () => {
    const page = await service.list(admin, { search: 'cr.codile' });

    expect(page).toEqual({ users: [], nextCursor: null });
  });
});

describe('UsersService.search', () => {
  const admin: UserViewer = {
    kind: 'user',
    id: new ObjectId().toString(),
    role: 'admin',
  };
  const user: UserViewer = { ...admin, role: 'user' };
  const found = async (viewer: UserViewer, search: string) =>
    (await service.search(viewer, { search })).users.map(
      ({ username }) => username,
    );

  beforeAll(async () => {
    await usersPersistence.insert({
      ...newUser('sogeking'),
      firstName: 'Usopp',
      lastName: 'Syrup',
      email: 'francotirador@merry.test',
    });
    await usersPersistence.insert({
      ...newUser('foxy_suspendido'),
      lastName: 'Davy',
      isActive: false,
    });
  });

  it('el nombre completo encuentra aunque vaya en dos campos', async () => {
    await expect(found(user, 'uso syrup')).resolves.toEqual(['sogeking']);
    await expect(found(user, 'uso davy')).resolves.toEqual([]);
  });

  it('por el email no sale nadie, y el email no llega', async () => {
    await expect(found(user, 'francotirador')).resolves.toEqual([]);
    const page = await service.search(user, { search: 'sogeking' });
    expect(page.users[0]).not.toHaveProperty('email');
  });

  it('una cuenta suspendida solo la encuentra el admin', async () => {
    await expect(found(user, 'davy')).resolves.toEqual([]);
    await expect(found(admin, 'davy')).resolves.toEqual(['foxy_suspendido']);
  });
});

describe('UsersService.getById', () => {
  let namiId: string;
  let otherId: string;

  beforeAll(async () => {
    const nami = await usersPersistence.insert({
      ...newUser('nami'),
      phoneNumber: '600000000',
      address: 'Foosha Village',
    });
    namiId = nami._id.toString();
    otherId = (await usersPersistence.insert(newUser('usopp')))._id.toString();
  });

  const privateKeys = ['email', 'phoneNumber', 'address', 'preferences'];

  it('un anónimo recibe el perfil público, sin datos privados', async () => {
    const result = await service.getById(namiId, { kind: 'anonymous' });

    expect(result).toMatchObject({ access: 'public', username: 'nami' });
    privateKeys.forEach(key => expect(result).not.toHaveProperty(key));
  });

  it('otro usuario normal recibe el perfil público, sin datos privados', async () => {
    const viewer: Viewer = { kind: 'user', id: otherId, role: 'user' };

    const result = await service.getById(namiId, viewer);

    expect(result).toMatchObject({ access: 'public', username: 'nami' });
    privateKeys.forEach(key => expect(result).not.toHaveProperty(key));
  });

  it('el dueño recibe el perfil completo', async () => {
    const viewer: Viewer = { kind: 'user', id: namiId, role: 'user' };

    await expect(service.getById(namiId, viewer)).resolves.toMatchObject({
      access: 'full',
      email: 'nami@logpose.test',
      phoneNumber: '600000000',
      address: 'Foosha Village',
    });
  });

  it('un admin recibe el perfil completo', async () => {
    // El admin no existe en Mongo: el rol viaja en el viewer.
    const admin: Viewer = {
      kind: 'user',
      id: new ObjectId().toString(),
      role: 'admin',
    };

    await expect(service.getById(namiId, admin)).resolves.toMatchObject({
      access: 'full',
      email: 'nami@logpose.test',
      phoneNumber: '600000000',
      address: 'Foosha Village',
    });
  });
});

describe('UserPostsService.getPosts', () => {
  let frankyId: string;
  let publicId: string;
  let privateId: string;

  beforeAll(async () => {
    const postsPersistence = new PostsPersistence(
      client.db('test').collection('posts'),
    );
    const franky = await usersPersistence.insert(newUser('franky'));
    frankyId = franky._id.toString();
    publicId = (
      await postsPersistence.insert({
        text: 'franky public',
        userId: franky._id,
        visibility: 'public',
        language: 'es',
      })
    )._id.toString();
    privateId = (
      await postsPersistence.insert({
        text: 'franky private',
        userId: franky._id,
        visibility: 'private',
        language: 'es',
      })
    )._id.toString();
  });

  const tabIds = async (viewer: Viewer) =>
    (await userPosts.getPosts(frankyId, viewer, {})).posts.map(
      post => post._id,
    );

  it('un anónimo ve los públicos pero no los privados', async () => {
    const ids = await tabIds({ kind: 'anonymous' });

    expect(ids).toContain(publicId);
    expect(ids).not.toContain(privateId);
  });

  it('el dueño ve también sus posts privados', async () => {
    const ids = await tabIds({ kind: 'user', id: frankyId, role: 'user' });

    expect(ids).toContain(publicId);
    expect(ids).toContain(privateId);
  });

  it('un admin ve también los posts privados', async () => {
    const ids = await tabIds({
      kind: 'user',
      id: new ObjectId().toString(),
      role: 'admin',
    });

    expect(ids).toContain(publicId);
    expect(ids).toContain(privateId);
  });

  it('ningún post de la pestaña lleva likes ni bookmarks', async () => {
    const { posts } = await userPosts.getPosts(
      frankyId,
      { kind: 'anonymous' },
      {},
    );

    expect(posts.length).toBeGreaterThan(0);
    posts.forEach(post => {
      expect(post).not.toHaveProperty('likes');
      expect(post).not.toHaveProperty('bookmarks');
    });
  });
});

describe('UserPostsService.getStats', () => {
  let brookId: string;

  beforeAll(async () => {
    const postsPersistence = new PostsPersistence(
      client.db('test').collection('posts'),
    );
    const brook = await usersPersistence.insert({
      ...newUser('brook'),
      privacy: {
        showPosts: true,
        showLikes: false,
        showBookmarked: true,
        showComments: true,
      },
    });
    brookId = brook._id.toString();
    await postsPersistence.insert({
      text: 'brook public',
      userId: brook._id,
      visibility: 'public',
      language: 'es',
    });
    await postsPersistence.insert({
      text: 'brook private',
      userId: brook._id,
      visibility: 'private',
      language: 'es',
    });
  });

  const owner = (): Viewer => ({ kind: 'user', id: brookId, role: 'user' });
  const admin = (): Viewer => ({
    kind: 'user',
    id: new ObjectId().toString(),
    role: 'admin',
  });

  it('con showLikes en false, un anónimo no recibe la clave likedPosts', async () => {
    const stats = await userPosts.getStats(brookId, { kind: 'anonymous' });

    expect(stats).not.toHaveProperty('likedPosts');
  });

  it('con showLikes en false, el dueño recibe likedPosts', async () => {
    await expect(userPosts.getStats(brookId, owner())).resolves.toHaveProperty(
      'likedPosts',
      0,
    );
  });

  it('con showLikes en false, un admin recibe likedPosts', async () => {
    await expect(userPosts.getStats(brookId, admin())).resolves.toHaveProperty(
      'likedPosts',
      0,
    );
  });

  it('un anónimo cuenta en myPosts solo el post público', async () => {
    await expect(
      userPosts.getStats(brookId, { kind: 'anonymous' }),
    ).resolves.toMatchObject({ myPosts: 1 });
  });

  it('el dueño cuenta en myPosts también su post privado', async () => {
    await expect(userPosts.getStats(brookId, owner())).resolves.toMatchObject({
      myPosts: 2,
    });
  });
});

/**
 * El perfil P da like, guarda y comenta tres posts de O (público, privado y
 * para seguidores). F sigue a O; X no.
 */
async function seedProfileActivity(
  prefix: string,
  privacy: UserDocument['privacy'] = newUser(prefix).privacy,
) {
  const db = client.db('test');
  const postsPersistence = new PostsPersistence(db.collection('posts'));
  const comments = db.collection<CommentDocument>('comments');
  const profile = await usersPersistence.insert({
    ...newUser(`${prefix}_profile`),
    privacy,
  });
  const owner = await usersPersistence.insert(newUser(`${prefix}_owner`));
  const follower = await usersPersistence.insert(newUser(`${prefix}_follower`));
  const other = await usersPersistence.insert(newUser(`${prefix}_other`));
  await usersPersistence.addFollow(
    follower._id.toString(),
    owner._id.toString(),
    session,
  );

  const post = async (visibility: PostDocument['visibility']) =>
    (
      await postsPersistence.insert({
        text: `${prefix} ${visibility}`,
        userId: owner._id,
        visibility,
        language: 'es',
      })
    )._id.toString();
  const comment = (postId: string) =>
    comments.insertOne({
      _id: new ObjectId(),
      postId: new ObjectId(postId),
      author: profile._id,
      text: 'hola',
      images: [],
      likes: [],
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

  return {
    profileId: profile._id.toString(),
    ownerId: owner._id.toString(),
    followerId: follower._id.toString(),
    otherId: other._id.toString(),
    publicId: await post('public'),
    privateId: await post('private'),
    followersId: await post('followers'),
    comment,
    like: (postId: string) =>
      interactionsPersistence.toggleUserField(
        postId,
        profile._id.toString(),
        'likes',
        {},
        session,
      ),
    bookmark: (postId: string) =>
      interactionsPersistence.toggleUserField(
        postId,
        profile._id.toString(),
        'bookmarks',
        {},
        session,
      ),
  };
}

const userViewer = (id: string): Viewer => ({ kind: 'user', id, role: 'user' });
const adminViewer = (): Viewer => ({
  kind: 'user',
  id: new ObjectId().toString(),
  role: 'admin',
});

describe('UserPostsService, pestañas con posts ajenos privados y para seguidores', () => {
  let seed: Awaited<ReturnType<typeof seedProfileActivity>>;

  beforeAll(async () => {
    seed = await seedProfileActivity('tabs');
    for (const id of [seed.publicId, seed.privateId, seed.followersId]) {
      await seed.like(id);
      await seed.bookmark(id);
      await seed.comment(id);
    }
  });

  const tabs = [
    ['likes', 'getLikedPosts'],
    ['guardados', 'getBookmarkedPosts'],
    ['comentados', 'getCommentedPosts'],
  ] as const;

  describe.each(tabs)('pestaña de %s', (_name, method) => {
    const ids = async (viewer: Viewer) =>
      (await userPosts[method](seed.profileId, viewer, {})).posts.map(
        post => post._id,
      );

    it('un anónimo solo ve el post público', async () => {
      await expect(ids({ kind: 'anonymous' })).resolves.toEqual([
        seed.publicId,
      ]);
    });

    it('un usuario que no sigue al dueño solo ve el post público', async () => {
      await expect(ids(userViewer(seed.otherId))).resolves.toEqual([
        seed.publicId,
      ]);
    });

    it('un seguidor del dueño ve también el post para seguidores', async () => {
      await expect(ids(userViewer(seed.followerId))).resolves.toEqual(
        expect.arrayContaining([seed.publicId, seed.followersId]),
      );
      await expect(ids(userViewer(seed.followerId))).resolves.toHaveLength(2);
    });

    it('un admin ve los tres', async () => {
      await expect(ids(adminViewer())).resolves.toEqual(
        expect.arrayContaining([
          seed.publicId,
          seed.privateId,
          seed.followersId,
        ]),
      );
      await expect(ids(adminViewer())).resolves.toHaveLength(3);
    });
  });
});

describe('UserPostsService, likes a una cuenta suspendida', () => {
  it('la pestaña de likes solo enseña al admin el post de la suspendida', async () => {
    const seed = await seedProfileActivity('suspliked');
    await seed.like(seed.publicId);
    await usersPersistence.setActive(seed.ownerId, false, session);
    const ids = async (viewer: Viewer) =>
      (await userPosts.getLikedPosts(seed.profileId, viewer, {})).posts.map(
        post => post._id,
      );

    await expect(ids(userViewer(seed.otherId))).resolves.toEqual([]);
    await expect(ids(adminViewer())).resolves.toEqual([seed.publicId]);
  });
});

describe('Una cuenta suspendida, vista por los demás', () => {
  let suspendedId: string;
  let readerId: string;

  beforeAll(async () => {
    suspendedId = (
      await usersPersistence.insert(newUser('susp_profile'))
    )._id.toString();
    readerId = (
      await usersPersistence.insert(newUser('susp_visitor'))
    )._id.toString();
    await usersPersistence.setActive(suspendedId, false, session);
  });

  it('su perfil solo dice quién es; el admin lo recibe completo', async () => {
    await expect(
      service.getById(suspendedId, userViewer(readerId)),
    ).resolves.toEqual({
      access: 'suspended',
      _id: suspendedId,
      username: 'susp_profile',
    });
    await expect(
      service.getById(suspendedId, adminViewer()),
    ).resolves.toMatchObject({ access: 'full', isActive: false });
  });

  it('sus pestañas lanzan USER_NOT_FOUND salvo al admin', async () => {
    await expect(
      userPosts.getPosts(suspendedId, userViewer(readerId), {}),
    ).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
    await expect(
      userPosts.getPosts(suspendedId, adminViewer(), {}),
    ).resolves.toMatchObject({ posts: [] });
  });

  it('sus contadores lanzan USER_NOT_FOUND', async () => {
    await expect(
      userPosts.getStats(suspendedId, userViewer(readerId)),
    ).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
  });

  it('sus seguidores lanzan USER_NOT_FOUND salvo al admin', async () => {
    await expect(
      follows.getFollowers(suspendedId, userViewer(readerId)),
    ).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
    await expect(
      follows.getFollowers(suspendedId, adminViewer()),
    ).resolves.toEqual([]);
  });

  it('no sale entre los seguidores de nadie salvo para el admin', async () => {
    const fanId = (
      await usersPersistence.insert(newUser('susp_followed'))
    )._id.toString();
    await usersPersistence.addFollow(readerId, fanId, session);
    await usersPersistence.addFollow(suspendedId, fanId, session);
    const ids = async (viewer: Viewer) =>
      (await follows.getFollowers(fanId, viewer)).map(user => user._id);

    await expect(ids(userViewer(readerId))).resolves.toEqual([readerId]);
    await expect(ids(adminViewer())).resolves.toEqual(
      expect.arrayContaining([readerId, suspendedId]),
    );
  });

  it('los números de seguidores y seguidos son los de las listas: sin ella salvo para el admin', async () => {
    const fanId = (
      await usersPersistence.insert(newUser('susp_counted'))
    )._id.toString();
    for (const id of [readerId, suspendedId]) {
      await usersPersistence.addFollow(id, fanId, session);
      await usersPersistence.addFollow(fanId, id, session);
    }
    const stats = (viewer: Viewer) => userPosts.getStats(fanId, viewer);
    const onlyActive = { followersCount: 1, followingCount: 1 };

    await expect(stats(userViewer(readerId))).resolves.toMatchObject(
      onlyActive,
    );
    await expect(stats(userViewer(fanId))).resolves.toMatchObject(onlyActive);
    await expect(stats(adminViewer())).resolves.toMatchObject({
      followersCount: 2,
      followingCount: 2,
    });
  });

  it('no sale en el ranking aunque tenga la XP más alta', async () => {
    const top = await usersPersistence.insert({
      ...newUser('susp_top'),
      experience: 1_000_000,
      isActive: false,
    });

    await expect(service.ranking()).resolves.not.toContainEqual(
      expect.objectContaining({ _id: top._id.toString() }),
    );
  });

  it('seguirla lanza USER_NOT_FOUND', async () => {
    await expect(follows.follow(readerId, suspendedId)).rejects.toMatchObject({
      code: 'USER_NOT_FOUND',
    });
  });
});

describe('UserPostsService.getStats con showComments en false', () => {
  let seed: Awaited<ReturnType<typeof seedProfileActivity>>;

  beforeAll(async () => {
    seed = await seedProfileActivity('nocomments', {
      showPosts: true,
      showLikes: true,
      showBookmarked: true,
      showComments: false,
    });
    await seed.comment(seed.publicId);
  });

  it('un anónimo no recibe commentedPosts ni totalComments', async () => {
    const stats = await userPosts.getStats(seed.profileId, {
      kind: 'anonymous',
    });

    expect(stats).not.toHaveProperty('commentedPosts');
    expect(stats).not.toHaveProperty('totalComments');
  });

  it('el dueño del perfil sí los recibe', async () => {
    await expect(
      userPosts.getStats(seed.profileId, userViewer(seed.profileId)),
    ).resolves.toMatchObject({ commentedPosts: 1, totalComments: 1 });
  });
});

describe('UserPostsService.getStats, totalComments y lo que no ves', () => {
  let seed: Awaited<ReturnType<typeof seedProfileActivity>>;

  beforeAll(async () => {
    seed = await seedProfileActivity('comments');
    await seed.comment(seed.privateId);
    await seed.comment(seed.privateId);
    await seed.comment(seed.publicId);
  });

  it('un anónimo recibe totalComments 1 y commentedPosts 1', async () => {
    await expect(
      userPosts.getStats(seed.profileId, { kind: 'anonymous' }),
    ).resolves.toMatchObject({ totalComments: 1, commentedPosts: 1 });
  });

  it('un admin recibe totalComments 3 y commentedPosts 2', async () => {
    await expect(
      userPosts.getStats(seed.profileId, adminViewer()),
    ).resolves.toMatchObject({ totalComments: 3, commentedPosts: 2 });
  });
});

describe('UserPostsService.getPosts, retweets', () => {
  let authorId: string;
  let retweeterId: string;
  let originalId: string;

  beforeAll(async () => {
    const postsPersistence = new PostsPersistence(
      client.db('test').collection('posts'),
    );
    const author = await usersPersistence.insert(newUser('rtab_author'));
    const retweeter = await usersPersistence.insert(newUser('rtab_retweeter'));
    const liker1 = await usersPersistence.insert(newUser('rtab_liker1'));
    const liker2 = await usersPersistence.insert(newUser('rtab_liker2'));
    authorId = author._id.toString();
    retweeterId = retweeter._id.toString();
    originalId = (
      await postsPersistence.insert({
        text: 'rtab original',
        userId: author._id,
        visibility: 'public',
        language: 'es',
      })
    )._id.toString();
    for (const liker of [liker1, liker2]) {
      await interactionsPersistence.toggleUserField(
        originalId,
        liker._id.toString(),
        'likes',
        {},
        session,
      );
    }
    await interactionsPersistence.toggleRetweet(
      originalId,
      retweeterId,
      session,
    );
  });

  it('el envoltorio sale con el autor original y los contadores del original', async () => {
    const { posts } = await userPosts.getPosts(
      retweeterId,
      userViewer(retweeterId),
      {},
    );

    expect(posts.find(post => post.retweetOf === originalId)).toMatchObject({
      isRetweet: true,
      originalAuthor: { username: 'rtab_author' },
      likesCount: 2,
      retweetsCount: 1,
      userRetweeted: true,
    });
  });

  it('para otro viewer, userRetweeted es false', async () => {
    const { posts } = await userPosts.getPosts(
      retweeterId,
      userViewer(authorId),
      {},
    );

    expect(posts.find(post => post.retweetOf === originalId)).toMatchObject({
      userRetweeted: false,
    });
  });
});

describe('FollowsService.follow y unfollow', () => {
  const create = async (username: string) =>
    (await usersPersistence.insert(newUser(username)))._id;
  const notificationsOf = async (to: ObjectId, from: ObjectId) => {
    await worker.processPending();
    return db
      .collection('notifications')
      .find({ type: 'follow', to, from })
      .toArray();
  };

  it('follow: B queda en following de A y A en followers de B', async () => {
    const a = await create('fol_a2');
    const b = await create('fol_b2');

    await expect(follows.follow(a.toString(), b.toString())).resolves.toEqual({
      following: true,
    });

    const storedA = await usersPersistence.findById(a.toString());
    const storedB = await usersPersistence.findById(b.toString());
    expect(storedA?.following).toEqual([b]);
    expect(storedB?.followers).toEqual([a]);
  });

  it('follow: crea una notificación de follow para B desde A', async () => {
    const a = await create('fol_a3');
    const b = await create('fol_b3');

    await follows.follow(a.toString(), b.toString());

    await expect(notificationsOf(b, a)).resolves.toHaveLength(1);
  });

  it('follow, unfollow y follow otra vez dejan una sola notificación', async () => {
    const a = await create('fol_dedupe_a1');
    const b = await create('fol_dedupe_b1');

    await follows.follow(a.toString(), b.toString());
    await follows.unfollow(a.toString(), b.toString());
    await follows.follow(a.toString(), b.toString());

    await expect(notificationsOf(b, a)).resolves.toHaveLength(1);
  });

  it('repetir el follow no cambia la notificación leída: mismo _id, createdAt y read', async () => {
    const a = await create('fol_dedupe_a2');
    const b = await create('fol_dedupe_b2');
    await follows.follow(a.toString(), b.toString());
    await worker.processPending();
    await db
      .collection('notifications')
      .updateMany({ type: 'follow', to: b, from: a }, { $set: { read: true } });
    const [before] = await notificationsOf(b, a);

    await follows.unfollow(a.toString(), b.toString());
    await follows.follow(a.toString(), b.toString());

    const after = await notificationsOf(b, a);
    expect(after).toHaveLength(1);
    expect(after[0]!.read).toBe(true);
    expect(String(after[0]!._id)).toBe(String(before!._id));
    expect(after[0]!.createdAt).toEqual(before!.createdAt);
  });

  it('follow: con follows apagado en B no crea notificación pero sí el follow', async () => {
    const a = await create('fol_a3b');
    const b = await create('fol_b3b');
    await db
      .collection('users')
      .updateOne(
        { _id: b },
        { $set: { 'preferences.notifications.follows': false } },
      );

    await follows.follow(a.toString(), b.toString());

    await expect(notificationsOf(b, a)).resolves.toHaveLength(0);
    const storedB = await usersPersistence.findById(b.toString());
    expect(storedB?.followers).toEqual([a]);
  });

  it('follow: si B no tiene preferences en Mongo, crea la notificación', async () => {
    const a = await create('fol_a3c');
    const b = await create('fol_b3c');
    await db
      .collection('users')
      .updateOne({ _id: b }, { $unset: { preferences: '' } });

    await follows.follow(a.toString(), b.toString());

    await expect(notificationsOf(b, a)).resolves.toHaveLength(1);
  });

  it('follow: con likes apagado en B, la notificación de follow se crea', async () => {
    const a = await create('fol_a3d');
    const b = await create('fol_b3d');
    await db
      .collection('users')
      .updateOne(
        { _id: b },
        { $set: { 'preferences.notifications.likes': false } },
      );

    await follows.follow(a.toString(), b.toString());

    await expect(notificationsOf(b, a)).resolves.toHaveLength(1);
  });

  it('follow: si guardar el evento falla, el follow falla y no queda guardado', async () => {
    const a = await create('fol_tx_a');
    const b = await create('fol_tx_b');
    // Ningún evento cumple el validador: la inserción en `notification_events` falla.
    await db.command({
      collMod: 'notification_events',
      validator: { never: { $exists: true } },
    });

    try {
      await expect(
        follows.follow(a.toString(), b.toString()),
      ).rejects.toThrow();
    } finally {
      await db.command({ collMod: 'notification_events', validator: {} });
    }

    const storedA = await usersPersistence.findById(a.toString());
    const storedB = await usersPersistence.findById(b.toString());
    expect(storedA?.following).toEqual([]);
    expect(storedB?.followers).toEqual([]);
  });

  it('follow: seguir a quien ya sigues lanza ALREADY_FOLLOWING', async () => {
    const a = await create('fol_a4');
    const b = await create('fol_b4');
    await follows.follow(a.toString(), b.toString());

    await expect(
      follows.follow(a.toString(), b.toString()),
    ).rejects.toMatchObject({ code: 'ALREADY_FOLLOWING' });
  });

  it('unfollow: A deja de seguir a B y ninguno guarda al otro', async () => {
    const a = await create('fol_a5');
    const b = await create('fol_b5');
    await follows.follow(a.toString(), b.toString());

    await expect(follows.unfollow(a.toString(), b.toString())).resolves.toEqual(
      { following: false },
    );
    const storedA = await usersPersistence.findById(a.toString());
    const storedB = await usersPersistence.findById(b.toString());
    expect(storedA?.following).toEqual([]);
    expect(storedB?.followers).toEqual([]);
  });

  it('unfollow: no crea una notificación nueva', async () => {
    const a = await create('fol_a6');
    const b = await create('fol_b6');
    await follows.follow(a.toString(), b.toString());

    await follows.unfollow(a.toString(), b.toString());

    await expect(notificationsOf(b, a)).resolves.toHaveLength(1);
  });

  it('unfollow: dejar de seguir a quien no sigues lanza NOT_FOLLOWING', async () => {
    const a = await create('fol_a7');
    const b = await create('fol_b7');

    await expect(
      follows.unfollow(a.toString(), b.toString()),
    ).rejects.toMatchObject({ code: 'NOT_FOLLOWING' });
  });

  it.each(['follow', 'unfollow'] as const)(
    '%s: uno mismo lanza CANNOT_FOLLOW_SELF',
    async method => {
      const a = (await create(`fol_self_${method}`)).toString();

      await expect(follows[method](a, a)).rejects.toMatchObject({
        code: 'CANNOT_FOLLOW_SELF',
      });
    },
  );

  it.each(['follow', 'unfollow'] as const)(
    '%s: un target inexistente lanza USER_NOT_FOUND',
    async method => {
      const a = (await create(`fol_ghost_${method}`)).toString();

      await expect(
        follows[method](a, new ObjectId().toString()),
      ).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
    },
  );
});

describe('UserPostsService, paginación por cursor de las pestañas del perfil', () => {
  const tabs = [
    ['posts', 'getPosts'],
    ['likes', 'getLikedPosts'],
    ['guardados', 'getBookmarkedPosts'],
    ['comentados', 'getCommentedPosts'],
  ] as const;

  let profileId: string;
  let viewerId: string;

  // Cuatro posts del perfil, a propósito sin insertar en orden cronológico. El
  // privado cae entre el más nuevo y el del medio: si ocupara hueco, la primera
  // página de 2 saldría con un solo post.
  beforeAll(async () => {
    const posts = db.collection<PostDocument>('posts');
    const comments = db.collection<CommentDocument>('comments');
    const postsPersistence = new PostsPersistence(posts);
    const profile = await usersPersistence.insert(newUser('pag_profile'));
    const viewer = await usersPersistence.insert(newUser('pag_viewer'));
    profileId = profile._id.toString();
    viewerId = viewer._id.toString();

    const seed = async (
      text: string,
      visibility: 'public' | 'private',
      createdAt: string,
    ) => {
      const post = await postsPersistence.insert({
        text,
        userId: profile._id,
        visibility,
        language: 'es',
      });
      await posts.updateOne(
        { _id: post._id },
        { $set: { createdAt: new Date(createdAt) } },
      );
      // Likes, guardados y comentarios en el mismo orden de inserción (no cronológico).
      await interactionsPersistence.toggleUserField(
        post._id.toString(),
        profileId,
        'likes',
        {},
        session,
      );
      await interactionsPersistence.toggleUserField(
        post._id.toString(),
        profileId,
        'bookmarks',
        {},
        session,
      );
      await comments.insertOne({
        _id: new ObjectId(),
        postId: post._id,
        author: profile._id,
        text: 'hola',
        images: [],
        likes: [],
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    };

    await seed('pag medio', 'public', '2024-03-02T10:00:00Z');
    await seed('pag viejo', 'public', '2024-03-01T10:00:00Z');
    await seed('pag privado', 'private', '2024-03-03T10:00:00Z');
    await seed('pag nuevo', 'public', '2024-03-04T10:00:00Z');
  });

  describe.each(tabs)('pestaña de %s', (_name, method) => {
    it('la primera página trae los 2 más nuevos y un nextCursor', async () => {
      const page = await userPosts[method](profileId, userViewer(viewerId), {
        limit: 2,
      });

      expect(page.posts.map(post => post.text)).toEqual([
        'pag nuevo',
        'pag medio',
      ]);
      expect(page.nextCursor).toEqual(expect.any(String));
    });

    it('con el cursor llega el que falta, sin repetidos y sin nextCursor', async () => {
      const first = await userPosts[method](profileId, userViewer(viewerId), {
        limit: 2,
      });
      const second = await userPosts[method](profileId, userViewer(viewerId), {
        limit: 2,
        cursor: first.nextCursor ?? undefined,
      });

      expect(second.posts.map(post => post.text)).toEqual(['pag viejo']);
      expect(second.nextCursor).toBeNull();
    });

    it('sin límite que parta la lista, devuelve los visibles sin el privado y nextCursor null', async () => {
      const page = await userPosts[method](profileId, userViewer(viewerId), {
        limit: 10,
      });

      expect(page.posts.map(post => post.text)).toEqual([
        'pag nuevo',
        'pag medio',
        'pag viejo',
      ]);
      expect(page.nextCursor).toBeNull();
    });
  });
});
