import type {
  createContactMessageSchema,
  listContactMessagesInputSchema,
  updateContactMessageInputSchema,
} from '@logpose/contracts/features/contact/schemas';
import { Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import { ObjectId } from 'mongodb';
import type * as z from 'zod/v4';

import { requireAdmin, type UserViewer, type Viewer } from '../auth/access.js';
import { serializeContactMessage } from './contact.mappers.js';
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

  async list(
    viewer: UserViewer,
    input: z.infer<typeof listContactMessagesInputSchema>,
  ) {
    requireAdmin(viewer);
    const page = await this.contactMessagesPersistence.findPage(input);

    return { ...page, messages: page.messages.map(serializeContactMessage) };
  }

  async update(
    id: string,
    viewer: UserViewer,
    { resolved }: z.infer<typeof updateContactMessageInputSchema>['body'],
  ) {
    requireAdmin(viewer);
    const message = await this.contactMessagesPersistence.updateResolved(
      id,
      resolved,
    );

    if (!message) {
      throw new ORPCError('CONTACT_MESSAGE_NOT_FOUND');
    }

    return serializeContactMessage(message);
  }

  async delete(id: string, viewer: UserViewer) {
    requireAdmin(viewer);

    if (!(await this.contactMessagesPersistence.delete(id))) {
      throw new ORPCError('CONTACT_MESSAGE_NOT_FOUND');
    }

    return { ok: true as const };
  }
}
