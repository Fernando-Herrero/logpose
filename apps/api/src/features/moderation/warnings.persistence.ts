import { InjectCollection } from '@jperezmart/nest-mongodb';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type ClientSession,
  type Collection,
  ObjectId,
  type OptionalId,
} from 'mongodb';

import type { WarningDocument } from './moderation.mappers.js';

@Injectable()
export class WarningsPersistence implements OnModuleInit {
  constructor(
    @InjectCollection('warnings')
    private readonly warnings: Collection<OptionalId<WarningDocument>>,
  ) {}

  async onModuleInit() {
    await this.warnings.createIndex({ userId: 1, _id: -1 });
  }

  async insert(warning: Omit<WarningDocument, '_id'>, session: ClientSession) {
    await this.warnings.insertOne(warning, { session });
  }

  /** Del más nuevo al más viejo: el `_id` lleva la fecha. */
  findByUser(userId: string, session?: ClientSession) {
    return this.warnings
      .find({ userId: new ObjectId(userId) }, { session })
      .sort({ _id: -1 })
      .toArray();
  }

  countActive(userId: string, session: ClientSession) {
    return this.warnings.countDocuments(
      { userId: new ObjectId(userId), retired: { $exists: false } },
      { session },
    );
  }

  /** Avisos sin retirar de cada cuenta; las que no tienen, no salen. */
  async countActiveByUsers(userIds: ObjectId[]) {
    const rows = await this.warnings
      .aggregate<{
        _id: ObjectId;
        count: number;
      }>([
        { $match: { userId: { $in: userIds }, retired: { $exists: false } } },
        { $group: { _id: '$userId', count: { $sum: 1 } } },
      ])
      .toArray();

    return new Map(rows.map(row => [row._id.toString(), row.count]));
  }

  async deleteByUser(userId: string, session: ClientSession) {
    await this.warnings.deleteMany(
      { userId: new ObjectId(userId) },
      { session },
    );
  }

  findLastActive(userId: string) {
    return this.warnings.findOne(
      { userId: new ObjectId(userId), retired: { $exists: false } },
      { sort: { _id: -1 } },
    );
  }

  findById(id: string, session: ClientSession) {
    return this.warnings.findOne({ _id: new ObjectId(id) }, { session });
  }

  async retire(id: string, reason: string, session: ClientSession) {
    await this.warnings.updateOne(
      { _id: new ObjectId(id) },
      { $set: { retired: { reason, at: new Date() } } },
      { session },
    );
  }
}
