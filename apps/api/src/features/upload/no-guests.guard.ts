import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

import { requireViewer } from '../../integrations/orpc/orpc-context.js';
import type { Viewer } from '../auth/access.js';
import { UsersPersistence } from '../users/users.persistence.js';

/** Un guard y no el handler: aquí el archivo aún no ha salido hacia Cloudinary. */
@Injectable()
export class NoGuestsGuard implements CanActivate {
  constructor(private readonly users: UsersPersistence) {}

  async canActivate(context: ExecutionContext) {
    const request = context
      .switchToHttp()
      .getRequest<Request & { viewer: Viewer }>();
    const user = await this.users.findById(requireViewer(request).id);

    return !user?.guestExpiresAt;
  }
}
