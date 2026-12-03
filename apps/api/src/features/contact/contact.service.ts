import type { createContactMessageSchema } from '@logpose/contracts/features/contact/schemas';
import { Injectable } from '@nestjs/common';
import { ObjectId } from 'mongodb';
import type * as z from 'zod/v4';

import type { Viewer } from '../auth/access.js';
import { ContactMessagesPersistence } from './contact-messages.persistence.js';

@Injectable()
export class ContactService {
  constructor(
    private readonly contactMessagesPersistence: ContactMessagesPersistence,
  ) {}

  async create(
    message: z.infer<typeof createContactMessageSchema>,
    viewer: Viewer,
  ) {
    await this.contactMessagesPersistence.insert({
      ...message,
      ...(viewer.kind === 'user' && { userId: new ObjectId(viewer.id) }),
      createdAt: new Date(),
    });

    return { ok: true as const };
  }
}
