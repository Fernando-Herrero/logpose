import { InjectCollection } from '@jperezmart/nest-mongodb';
import type { listUsersInputSchema } from '@logpose/contracts/features/users/schemas';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type ClientSession,
  type Collection,
  type Filter,
  ObjectId,
  type WithId,
} from 'mongodb';
import type * as z from 'zod/v4';

import type { UserDocument, UserPreferences } from './user.mappers.js';

const USER_LIST_PAGE_SIZE = 20;

@Injectable()
export class UsersPersistence implements OnModuleInit {
  constructor(
    @InjectCollection('users')
    private readonly users: Collection<UserDocument>,
  ) {}

  async onModuleInit() {
    await this.users.createIndexes([
      { key: { username: 1 }, unique: true },
      { key: { email: 1 }, unique: true },
      // Un solo admin: Mongo rechaza el segundo.
      {
        key: { role: 1 },
        unique: true,
        partialFilterExpression: { role: 'admin' },
      },
      // Solo indexa las suspendidas: `findSuspendedIds` lo lee en cada feed.
      { key: { isActive: 1 }, partialFilterExpression: { isActive: false } },
      { key: { guestExpiresAt: 1 }, sparse: true },
    ]);
  }

  async findById(id: string): Promise<WithId<UserDocument> | null> {
    return this.users.findOne({ _id: new ObjectId(id) });
  }

  async findByEmail(
    email: string,
    withPassword = false,
  ): Promise<WithId<UserDocument> | null> {
    return this.users.findOne(
      { email: email.toLowerCase() },
      withPassword ? undefined : { projection: { password: 0 } },
    );
  }

  findAccessById(id: string, session?: ClientSession) {
    return this.users.findOne<Pick<UserDocument, 'role' | 'isActive'>>(
      { _id: new ObjectId(id) },
      { projection: { role: 1, isActive: 1 }, session },
    );
  }

  async findFollowingIds(id: string): Promise<ObjectId[]> {
    const doc = await this.users.findOne(
      { _id: new ObjectId(id) },
      { projection: { following: 1 } },
    );

    return doc?.following ?? [];
  }

  async findSuspendedIds(session?: ClientSession): Promise<ObjectId[]> {
    const docs = await this.users
      .find({ isActive: false }, { projection: { _id: 1 }, session })
      .toArray();

    return docs.map(doc => doc._id);
  }

  async findExpiredGuestIds(now: Date): Promise<string[]> {
    const docs = await this.users
      .find({ guestExpiresAt: { $lte: now } }, { projection: { _id: 1 } })
      .toArray();

    return docs.map(doc => doc._id.toString());
  }

  async findByIds(ids: ObjectId[]): Promise<WithId<UserDocument>[]> {
    if (ids.length === 0) {
      return [];
    }

    return this.users.find({ _id: { $in: ids } }).toArray();
  }

  /** Cuántas de estas cuentas no están suspendidas. */
  countActive(ids: ObjectId[]) {
    return this.users.countDocuments({ _id: { $in: ids }, isActive: true });
  }

  async insert(doc: Omit<UserDocument, '_id'>): Promise<WithId<UserDocument>> {
    const now = new Date();
    const document: UserDocument = {
      ...doc,
      _id: new ObjectId(),
      email: doc.email.toLowerCase(),
      createdAt: now,
      updatedAt: now,
    };

    await this.users.insertOne(document);
    return document;
  }

  /** Una clave a `null` se quita del documento: un campo vacío no se guarda como `null`. */
  async updateById(
    id: string,
    update: { [K in keyof UserDocument]?: UserDocument[K] | null },
  ): Promise<WithId<UserDocument> | null> {
    const entries = Object.entries(update);

    await this.users.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...Object.fromEntries(entries.filter(([, value]) => value !== null)),
          updatedAt: new Date(),
        },
        $unset: Object.fromEntries(
          entries
            .filter(([, value]) => value === null)
            .map(([key]) => [key, '']),
        ),
      },
    );

    return this.findById(id);
  }

  /** Escribe solo los ajustes recibidos, sin leer antes el grupo: dos cambios seguidos no se pisan. */
  updatePreferences(
    id: string,
    patch: { [G in keyof UserPreferences]?: Partial<UserPreferences[G]> },
  ) {
    const fields = Object.entries(patch).flatMap(([group, values]) =>
      Object.entries(values).map(([key, value]) => [
        `preferences.${group}.${key}`,
        value,
      ]),
    );

    return this.users.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...Object.fromEntries(fields), updatedAt: new Date() } },
      { returnDocument: 'after' },
    );
  }

  async updatePassword(id: string, hashedPassword: string): Promise<void> {
    await this.users.updateOne(
      { _id: new ObjectId(id) },
      { $set: { password: hashedPassword, updatedAt: new Date() } },
    );
  }

  /**
   * Una página de usuarios, del más nuevo al más viejo: el `_id` lleva la fecha.
   * Cada palabra tiene que estar en alguno de `fields`.
   * simplificación: buscar recorre la colección; vale hasta miles de usuarios.
   */
  async findPage(
    { cursor, search }: z.infer<typeof listUsersInputSchema>,
    fields: readonly (keyof UserDocument)[],
    filter: Filter<UserDocument> = {},
  ) {
    // Se busca tal cual: «.» es un punto, no un comodín.
    const patterns = search
      ?.split(/\s+/)
      .map(
        word => new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
      );

    const rows = await this.users
      .find({
        ...filter,
        ...(cursor && { _id: { $lt: new ObjectId(cursor) } }),
        ...(patterns && {
          $and: patterns.map(pattern => ({
            $or: fields.map(field => ({ [field]: pattern })),
          })),
        }),
      })
      .sort({ _id: -1 })
      .limit(USER_LIST_PAGE_SIZE + 1)
      .toArray();

    const users = rows.slice(0, USER_LIST_PAGE_SIZE);
    const last = users.at(-1);

    return {
      users,
      nextCursor:
        rows.length > USER_LIST_PAGE_SIZE && last ? last._id.toString() : null,
    };
  }

  async findRanking(limit: number): Promise<WithId<UserDocument>[]> {
    return this.users
      .find({ isActive: true })
      .sort({ experience: -1 })
      .limit(limit)
      .toArray();
  }

  /** `false` si alguno de los dos ya no existe: su borrado se ha cruzado. */
  async addFollow(viewerId: string, targetId: string, session: ClientSession) {
    const now = new Date();

    const viewer = await this.users.updateOne(
      { _id: new ObjectId(viewerId) },
      {
        $addToSet: { following: new ObjectId(targetId) },
        $set: { updatedAt: now },
      },
      { session },
    );
    const target = await this.users.updateOne(
      { _id: new ObjectId(targetId) },
      {
        $addToSet: { followers: new ObjectId(viewerId) },
        $set: { updatedAt: now },
      },
      { session },
    );

    return viewer.matchedCount === 1 && target.matchedCount === 1;
  }

  /**
   * Escribe en el usuario dentro de `session` para que el borrado de su cuenta,
   * si corre a la vez, choque con esta transacción: Mongo no detecta el choque
   * entre leer un documento y que otra transacción lo borre. `null` si ya no existe.
   */
  lockActive(id: string, session: ClientSession) {
    return this.users.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { updatedAt: new Date() } },
      { returnDocument: 'after', session },
    );
  }

  /** Suspende (`false`) o reactiva la cuenta. */
  async setActive(id: string, isActive: boolean, session: ClientSession) {
    await this.users.updateOne(
      { _id: new ObjectId(id) },
      { $set: { isActive, updatedAt: new Date() } },
      { session },
    );
  }

  async removeFollow(
    viewerId: string,
    targetId: string,
    session: ClientSession,
  ): Promise<void> {
    const now = new Date();

    await this.users.updateOne(
      { _id: new ObjectId(viewerId) },
      {
        $pull: { following: new ObjectId(targetId) },
        $set: { updatedAt: now },
      },
      { session },
    );
    await this.users.updateOne(
      { _id: new ObjectId(targetId) },
      {
        $pull: { followers: new ObjectId(viewerId) },
        $set: { updatedAt: now },
      },
      { session },
    );
  }

  /** Borra el usuario y lo saca de `followers` y `following` de los demás. */
  async deleteWithFollows(id: string, session: ClientSession): Promise<void> {
    const user = new ObjectId(id);

    // simplificación: sin índice en esos arrays, recorre users; vale hasta miles.
    await this.users.updateMany(
      { $or: [{ followers: user }, { following: user }] },
      {
        $pull: { followers: user, following: user },
        $set: { updatedAt: new Date() },
      },
      { session },
    );
    await this.users.deleteOne({ _id: user }, { session });
  }

  /** Devuelve el progreso de antes del cambio; `null` si el usuario ya no existe. */
  setProgress(id: string, lastWatchedEpisode: number, experience: number) {
    return this.users.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { lastWatchedEpisode, experience, updatedAt: new Date() } },
      {
        returnDocument: 'before',
        projection: { lastWatchedEpisode: 1, experience: 1 },
      },
    );
  }
}
