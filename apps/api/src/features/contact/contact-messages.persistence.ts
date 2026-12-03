import { InjectCollection } from '@jperezmart/nest-mongodb';
import type { createContactMessageSchema } from '@logpose/contracts/features/contact/schemas';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type ClientSession,
  type Collection,
  ObjectId,
  type OptionalId,
} from 'mongodb';
import type * as z from 'zod/v4';

export type ContactMessageDocument = z.infer<
  typeof createContactMessageSchema
> & {
  _id: ObjectId;
  /** Solo si se escribió con sesión. */
  userId?: ObjectId;
  createdAt: Date;
};

@Injectable()
export class ContactMessagesPersistence implements OnModuleInit {
  constructor(
    @InjectCollection('contact_messages')
    private readonly messages: Collection<OptionalId<ContactMessageDocument>>,
  ) {}

  async onModuleInit() {
    // Parcial: los mensajes sin cuenta no se buscan por usuario.
    await this.messages.createIndex(
      { userId: 1 },
      { partialFilterExpression: { userId: { $exists: true } } },
    );
  }

  async insert(message: Omit<ContactMessageDocument, '_id'>) {
    await this.messages.insertOne(message);
  }

  async deleteByUser(userId: string, session: ClientSession) {
    await this.messages.deleteMany(
      { userId: new ObjectId(userId) },
      { session },
    );
  }
}
