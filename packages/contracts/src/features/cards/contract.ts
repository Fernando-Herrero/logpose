import { oc } from '@orpc/contract';
import * as z from 'zod/v4';

import { cardSchema } from '../../common/card.schemas.js';

export const cardsContract = oc
  .tag('Cards')
  .prefix('/cards')
  .router({
    list: oc
      .route({
        method: 'GET',
        path: '/',
        description: 'List every card, sorted by the episode that unlocks it',
      })
      .output(z.object({ cards: z.array(cardSchema) })),
  });
