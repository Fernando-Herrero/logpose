import * as z from 'zod/v4';

import { mongoIdParamsSchema, mongoIdSchema } from '../../common/id.schemas.js';

const textField = (max: number) => z.string().trim().min(1).max(max);

export const createContactMessageSchema = z
  .object({
    name: textField(100),
    surname: textField(100),
    email: z.email().max(254),
    subject: textField(120),
    message: textField(2000),
  })
  .strict();

export const createContactMessageOutputSchema = z.object({
  ok: z.literal(true),
});

export const contactMessageSchema = z.object({
  _id: z.string(),
  name: z.string(),
  surname: z.string(),
  email: z.string(),
  subject: z.string(),
  message: z.string(),
  /** Cuenta de quien escribió, si tenía la sesión abierta. */
  userId: z.string().optional(),
  resolved: z.boolean(),
  createdAt: z.string(),
});

export const listContactMessagesInputSchema = z.object({
  cursor: mongoIdSchema.optional(),
});

export const contactMessagePageSchema = z.object({
  messages: z.array(contactMessageSchema),
  nextCursor: mongoIdSchema.nullable(),
});

export const contactMessageIdParamsSchema = mongoIdParamsSchema();

export const updateContactMessageInputSchema =
  contactMessageIdParamsSchema.extend({
    body: z.object({ resolved: z.boolean() }).strict(),
  });

export const deleteContactMessageOutputSchema = z.object({
  ok: z.literal(true),
});
