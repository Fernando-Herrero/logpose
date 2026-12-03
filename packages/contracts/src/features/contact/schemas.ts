import * as z from 'zod/v4';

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
