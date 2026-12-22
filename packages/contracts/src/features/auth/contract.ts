import { oc } from '@orpc/contract';
import * as z from 'zod/v4';

import {
  createUserSchema,
  sessionUserSchema,
} from '../../common/user.schemas.js';
import {
  authMessageSchema,
  authSessionSchema,
  changePasswordSchema,
  loginSchema,
} from './schemas.js';

export const authErrors = {
  INVALID_CREDENTIALS: {
    status: 401,
    message: 'Invalid email or password',
  },
  ACCOUNT_SUSPENDED: {
    status: 403,
    message: 'Account is suspended',
    /** Motivo del último aviso sin retirar, para que sepa qué reclamar. */
    data: z.object({ reason: z.string().nullable() }),
  },
  USER_NOT_FOUND: {
    status: 404,
    message: 'User not found',
  },
  INVALID_CURRENT_PASSWORD: {
    status: 401,
    message: 'Invalid current password',
  },
  DUPLICATE_ACCOUNT: {
    status: 409,
    message: 'Email or username already exists',
  },
  ALREADY_AUTHENTICATED: {
    status: 403,
    message: 'Already signed in',
  },
} as const;

export const authContract = oc
  .tag('Auth')
  .prefix('/auth')
  .router({
    register: oc
      .route({
        method: 'POST',
        path: '/register',
        description: 'Register a new user',
      })
      .input(createUserSchema)
      .errors(authErrors)
      .output(authSessionSchema),

    guest: oc
      .route({
        method: 'POST',
        path: '/guest',
        description: 'Create a temporary guest account and sign in',
      })
      .errors(authErrors)
      .output(authSessionSchema),

    login: oc
      .route({
        method: 'POST',
        path: '/login',
        description: 'Login with email and password',
      })
      .input(loginSchema)
      .errors(authErrors)
      .output(authSessionSchema),

    me: oc
      .route({
        method: 'GET',
        path: '/me',
        description: 'Get current authenticated user',
      })
      .errors(authErrors)
      .output(sessionUserSchema),

    changePassword: oc
      .route({
        method: 'PATCH',
        path: '/change-password',
        description: 'Change password for authenticated user',
      })
      .input(changePasswordSchema)
      .errors(authErrors)
      .output(authMessageSchema),

    logout: oc
      .route({
        method: 'POST',
        path: '/logout',
        description: 'Logout current session',
      })
      .errors(authErrors)
      .output(authMessageSchema),
  });
