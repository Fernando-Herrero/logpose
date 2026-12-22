import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';
import type { Response } from 'express';

import { contract } from '../../integrations/orpc/orpc.contract.js';
import { requireViewer } from '../../integrations/orpc/orpc-context.js';
import { AuthService } from './auth.service.js';
import { Public } from './public.decorator.js';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private response(res: Response | undefined): Response {
    if (!res) {
      throw new Error('Express response is not available on this request');
    }
    return res;
  }

  @Public()
  @Implement(contract.auth.register)
  register() {
    return implement(contract.auth.register).handler(({ input, context }) =>
      this.authService.register(
        input,
        context.request.viewer,
        this.response(context.request.res),
      ),
    );
  }

  @Public()
  @Implement(contract.auth.guest)
  guest() {
    return implement(contract.auth.guest).handler(({ context }) =>
      this.authService.enterAsGuest(
        context.request.viewer,
        this.response(context.request.res),
      ),
    );
  }

  @Public()
  @Implement(contract.auth.login)
  login() {
    return implement(contract.auth.login).handler(({ input, context }) =>
      this.authService.login(
        input,
        context.request.viewer,
        this.response(context.request.res),
      ),
    );
  }

  @Implement(contract.auth.me)
  me() {
    return implement(contract.auth.me).handler(({ context }) =>
      this.authService.getMe(requireViewer(context.request).id),
    );
  }

  @Implement(contract.auth.changePassword)
  changePassword() {
    return implement(contract.auth.changePassword).handler(
      ({ input, context }) =>
        this.authService.changePassword(
          requireViewer(context.request).id,
          input,
          this.response(context.request.res),
        ),
    );
  }

  // Público: tras borrar la cuenta, la web llama aquí sin sesión para limpiar la cookie.
  @Public()
  @Implement(contract.auth.logout)
  logout() {
    return implement(contract.auth.logout).handler(({ context }) =>
      this.authService.logout(
        context.request,
        this.response(context.request.res),
      ),
    );
  }
}
