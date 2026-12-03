import { oc } from '@orpc/contract';

import {
  createContactMessageOutputSchema,
  createContactMessageSchema,
} from './schemas.js';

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
  });
