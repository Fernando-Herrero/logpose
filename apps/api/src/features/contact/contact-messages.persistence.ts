import { InjectCollection } from '@jperezmart/nest-mongodb';
import type { listContactMessagesInputSchema } from '@logpose/contracts/features/contact/schemas';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type ClientSession,
  type Collection,
  ObjectId,
  type OptionalId,
} from 'mongodb';
import type * as z from 'zod/v4';

import type { ContactMessageDocument } from './contact.mappers.js';

const PAGE_SIZE = 20;

@Injectable()
export class ContactMessagesPersistence implements OnModuleInit {
  constructor(
    @InjectCollection('contact_messages')
    private readonly messages: Collection<OptionalId<ContactMessageDocument>>,
  ) {}

  async onModuleInit() {
    // Parcial: los mensajes sin cuenta no se buscan por usuario.
    await this.messages.createIndexes([
      {
        key: { userId: 1 },
        partialFilterExpression: { userId: { $exists: true } },
      },
    ]);
  }

  async insert(message: Omit<ContactMessageDocument, '_id'>) {
    await this.messages.insertOne(message);
  }

  /** Una página de mensajes, del más nuevo al más viejo: el `_id` lleva la fecha. */
  async findPage({ cursor }: z.infer<typeof listContactMessagesInputSchema>) {
    const rows = await this.messages
      .find(cursor ? { _id: { $lt: new ObjectId(cursor) } } : {})
      .sort({ _id: -1 })
      .limit(PAGE_SIZE + 1)
      .toArray();

    const messages = rows.slice(0, PAGE_SIZE);
    const last = messages.at(-1);

    return {
      messages,
      nextCursor: rows.length > PAGE_SIZE && last ? last._id.toString() : null,
    };
  }

  updateResolved(id: string, resolved: boolean) {
    return this.messages.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { resolved } },
      { returnDocument: 'after' },
    );
  }

  async delete(id: string) {
    const { deletedCount } = await this.messages.deleteOne({
      _id: new ObjectId(id),
    });

    return deletedCount === 1;
  }

  async deleteByUser(userId: string, session: ClientSession) {
    await this.messages.deleteMany(
      { userId: new ObjectId(userId) },
      { session },
    );
  }
}
