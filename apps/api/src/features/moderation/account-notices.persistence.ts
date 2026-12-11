import { InjectCollection } from '@jperezmart/nest-mongodb';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type ClientSession,
  type Collection,
  ObjectId,
  type OptionalId,
} from 'mongodb';

import type {
  AccountNoticeDocument,
  NewAccountNotice,
} from './moderation.mappers.js';

@Injectable()
export class AccountNoticesPersistence implements OnModuleInit {
  constructor(
    @InjectCollection('account_notices')
    private readonly notices: Collection<OptionalId<AccountNoticeDocument>>,
  ) {}

  async onModuleInit() {
    await this.notices.createIndex({ userId: 1, _id: -1 });
  }

  async insert(notice: NewAccountNotice, session: ClientSession) {
    await this.notices.insertOne(notice, { session });
  }

  /** Las que no ha visto, de la más nueva a la más vieja: el `_id` lleva la fecha. */
  findUnseenByUser(userId: string) {
    return this.notices
      .find({ userId: new ObjectId(userId), seenAt: { $exists: false } })
      .sort({ _id: -1 })
      .toArray();
  }

  async deleteByUser(userId: string, session: ClientSession) {
    await this.notices.deleteMany(
      { userId: new ObjectId(userId) },
      { session },
    );
  }

  /** Vistas, no borradas: quedan como historial de la cuenta. */
  async markSeenUpTo(userId: string, upTo: string) {
    await this.notices.updateMany(
      {
        userId: new ObjectId(userId),
        _id: { $lte: new ObjectId(upTo) },
        seenAt: { $exists: false },
      },
      { $set: { seenAt: new Date() } },
    );
  }
}
