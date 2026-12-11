import * as z from 'zod/v4';

import { mongoIdParamsSchema, mongoIdSchema } from '../../common/id.schemas.js';

/** Con tres avisos sin retirar, la cuenta queda suspendida. */
export const WARNINGS_TO_SUSPEND = 3;

/** Motivo de un aviso o de su retirada: el usuario lo lee tal cual. */
export const warningReasonSchema = z.string().trim().min(1).max(500);

export const warningSchema = z.object({
  _id: z.string(),
  reason: z.string(),
  /** Copia del post por el que se avisó: se sigue viendo aunque se borre. */
  post: z.object({ _id: z.string(), text: z.string() }).nullable(),
  createdAt: z.string(),
  retired: z.object({ reason: z.string(), at: z.string() }).nullable(),
});

/** Estado de moderación de una cuenta, con sus avisos del más nuevo al más viejo. */
export const userModerationSchema = z.object({
  isActive: z.boolean(),
  warnings: z.array(warningSchema),
});

export const userModerationParamsSchema = mongoIdParamsSchema();

/** Se avisa a una cuenta o por un post (en un retweet, al autor del original). */
export const warnInputSchema = z.union([
  z.object({ userId: mongoIdSchema, reason: warningReasonSchema }).strict(),
  z
    .object({
      postId: mongoIdSchema,
      reason: warningReasonSchema,
      deletePost: z.boolean(),
    })
    .strict(),
]);

export const retireWarningInputSchema = mongoIdParamsSchema().extend({
  body: z.object({ reason: warningReasonSchema }).strict(),
});

const noticeFields = { _id: z.string(), createdAt: z.string() };

/** Novedad que el usuario ve al entrar hasta que pulsa «Entendido». */
export const accountNoticeSchema = z.discriminatedUnion('kind', [
  z.object({
    ...noticeFields,
    kind: z.literal('warning'),
    reason: z.string(),
    postText: z.string().nullable(),
    /** Avisos sin retirar contando este; desde `WARNINGS_TO_SUSPEND`, suspende. */
    activeCount: z.number().int(),
  }),
  z.object({
    ...noticeFields,
    kind: z.literal('warning_retired'),
    reason: z.string(),
    warningReason: z.string(),
  }),
  z.object({
    ...noticeFields,
    kind: z.literal('reactivated'),
    activeCount: z.number().int(),
  }),
]);

export const accountNoticesSchema = z.object({
  notices: z.array(accountNoticeSchema),
});

/** Hasta la novedad más nueva que vio: una que llegue después se queda. */
export const acknowledgeNoticesInputSchema = z
  .object({ upTo: mongoIdSchema })
  .strict();

export const acknowledgeNoticesOutputSchema = z.object({ ok: z.literal(true) });
