import type { createContactMessageSchema } from '@logpose/contracts/features/contact/schemas';
import type { ObjectId, WithId } from 'mongodb';
import type * as z from 'zod/v4';

export type ContactMessageDocument = z.infer<
  typeof createContactMessageSchema
> & {
  _id: ObjectId;
  /** Solo si se escribió con sesión. */
  userId?: ObjectId;
  /** Sin el campo, sigue sin resolver. */
  resolved?: boolean;
  createdAt: Date;
};

export function serializeContactMessage(
  message: WithId<ContactMessageDocument>,
) {
  return {
    _id: message._id.toString(),
    name: message.name,
    surname: message.surname,
    email: message.email,
    subject: message.subject,
    message: message.message,
    userId: message.userId?.toString(),
    resolved: message.resolved ?? false,
    createdAt: message.createdAt.toISOString(),
  };
}
