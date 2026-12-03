import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { contract } from '../../integrations/orpc/orpc.contract.js';
import { Public } from '../auth/public.decorator.js';
import { ContactService } from './contact.service.js';

@Controller()
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Public()
  @Implement(contract.contact.create)
  create() {
    return implement(contract.contact.create).handler(({ input, context }) =>
      this.contactService.create(input, context.request.viewer),
    );
  }
}
