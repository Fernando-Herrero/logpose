import { oc } from '@orpc/contract';

import {
  contactMessageIdParamsSchema,
  contactMessagePageSchema,
  contactMessageSchema,
  createContactMessageOutputSchema,
  createContactMessageSchema,
  deleteContactMessageOutputSchema,
  listContactMessagesInputSchema,
  updateContactMessageInputSchema,
} from './schemas.js';

const contactErrors = {
  CONTACT_MESSAGE_NOT_FOUND: {
    status: 404,
    message: 'Contact message not found',
  },
} as const;

export const contactContract = oc
  .tag('Contact')
  .prefix('/contact')
  .router({
    create: oc
      .route({
        method: 'POST',
        path: '/',
        description: 'Send a contact message',
      })
      .input(createContactMessageSchema)
      .output(createContactMessageOutputSchema),

    list: oc
      .route({
        method: 'GET',
        path: '/',
        description:
          'List contact messages, newest first (admin only, cursor pagination)',
      })
      .input(listContactMessagesInputSchema)
      .output(contactMessagePageSchema),

    update: oc
      .route({
        method: 'PATCH',
        path: '/{id}',
        inputStructure: 'detailed',
        description: 'Mark a contact message as resolved or not (admin only)',
      })
      .input(updateContactMessageInputSchema)
      .errors(contactErrors)
      .output(contactMessageSchema),

    delete: oc
      .route({
        method: 'DELETE',
        path: '/{id}',
        inputStructure: 'detailed',
        description: 'Delete a contact message (admin only)',
      })
      .input(contactMessageIdParamsSchema)
      .errors(contactErrors)
      .output(deleteContactMessageOutputSchema),
  });
