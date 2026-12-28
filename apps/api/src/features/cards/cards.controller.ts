import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { contract } from '../../integrations/orpc/orpc.contract.js';
import { Public } from '../auth/public.decorator.js';
import { cards } from '../serie/serie-data.js';

@Controller()
@Public()
export class CardsController {
  @Implement(contract.cards.list)
  list() {
    return implement(contract.cards.list).handler(() => ({ cards }));
  }
}
