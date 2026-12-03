import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';

import { contract } from '../../integrations/orpc/orpc.contract.js';
import { requireViewer } from '../../integrations/orpc/orpc-context.js';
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

  @Implement(contract.contact.list)
  list() {
    return implement(contract.contact.list).handler(({ input, context }) =>
      this.contactService.list(requireViewer(context.request), input),
    );
  }

  @Implement(contract.contact.update)
  update() {
    return implement(contract.contact.update).handler(({ input, context }) =>
      this.contactService.update(
        input.params.id,
        requireViewer(context.request),
        input.body,
      ),
    );
  }

  @Implement(contract.contact.delete)
  delete() {
    return implement(contract.contact.delete).handler(({ input, context }) =>
      this.contactService.delete(
        input.params.id,
        requireViewer(context.request),
      ),
    );
  }
}
