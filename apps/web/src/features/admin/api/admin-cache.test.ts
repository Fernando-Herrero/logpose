import type { contactMessageSchema } from '@logpose/contracts/features/contact/schemas';
import type { failedNotificationSchema } from '@logpose/contracts/features/notifications/schemas';
import type { userListEntrySchema } from '@logpose/contracts/features/users/schemas';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import type * as z from 'zod/v4';

import {
  removeFailedNotificationFromCache,
  removeMessageFromCache,
  removeUserFromCaches,
  replaceMessageInCache,
} from '@/features/admin/api/admin-cache';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

const queries = allQueriesOptions.admin;

function makeUser(id: string): z.infer<typeof userListEntrySchema> {
  return {
    _id: id,
    username: id,
    firstName: 'Monkey',
    lastName: 'D. Luffy',
    email: `${id}@logpose.test`,
    verified: false,
    role: 'user',
    isActive: true,
    warningsCount: 0,
  };
}

function makeMessage(
  id: string,
  resolved = false,
): z.infer<typeof contactMessageSchema> {
  return {
    _id: id,
    name: 'Monkey',
    surname: 'D. Luffy',
    email: 'luffy@logpose.test',
    subject: id,
    message: 'Carne',
    resolved,
    createdAt: '2026-12-03T10:00:00.000Z',
  };
}

describe('removeUserFromCaches', () => {
  it('quita al usuario de todas las búsquedas y páginas, y deja el resto', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { gcTime: Infinity } },
    });
    const everyone = queries.users('').queryKey;
    const search = queries.users('bug').queryKey;
    queryClient.setQueryData(everyone, {
      pages: [
        { users: [makeUser('luffy')], nextCursor: 'luffy' },
        { users: [makeUser('zoro'), makeUser('buggy')], nextCursor: 'buggy' },
      ],
      pageParams: [undefined, 'luffy'],
    });
    queryClient.setQueryData(search, {
      pages: [{ users: [makeUser('buggy')], nextCursor: null }],
      pageParams: [undefined],
    });

    removeUserFromCaches(queryClient, 'buggy');

    expect(queryClient.getQueryData(everyone)).toEqual({
      pages: [
        { users: [makeUser('luffy')], nextCursor: 'luffy' },
        { users: [makeUser('zoro')], nextCursor: 'buggy' },
      ],
      pageParams: [undefined, 'luffy'],
    });
    expect(queryClient.getQueryData(search)).toEqual({
      pages: [{ users: [], nextCursor: null }],
      pageParams: [undefined],
    });
  });
});

describe('mensajes de contacto', () => {
  const key = queries.messages().queryKey;

  function makeClient() {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { gcTime: Infinity } },
    });
    queryClient.setQueryData(key, {
      pages: [
        { messages: [makeMessage('m3')], nextCursor: 'm3' },
        { messages: [makeMessage('m2'), makeMessage('m1')], nextCursor: null },
      ],
      pageParams: [undefined, 'm3'],
    });
    return queryClient;
  }

  it('replaceMessageInCache cambia solo ese mensaje', () => {
    const queryClient = makeClient();

    replaceMessageInCache(queryClient, makeMessage('m2', true));

    expect(queryClient.getQueryData(key)).toEqual({
      pages: [
        { messages: [makeMessage('m3')], nextCursor: 'm3' },
        {
          messages: [makeMessage('m2', true), makeMessage('m1')],
          nextCursor: null,
        },
      ],
      pageParams: [undefined, 'm3'],
    });
  });

  it('removeMessageFromCache quita solo ese mensaje y deja el cursor', () => {
    const queryClient = makeClient();

    removeMessageFromCache(queryClient, 'm3');

    expect(queryClient.getQueryData(key)).toEqual({
      pages: [
        { messages: [], nextCursor: 'm3' },
        { messages: [makeMessage('m2'), makeMessage('m1')], nextCursor: null },
      ],
      pageParams: [undefined, 'm3'],
    });
  });
});

describe('removeFailedNotificationFromCache', () => {
  it('quita solo esa notificación y deja el cursor', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { gcTime: Infinity } },
    });
    const makeFailed = (
      id: string,
    ): z.infer<typeof failedNotificationSchema> => ({
      _id: id,
      type: 'follow',
      from: null,
      to: null,
      error: 'connection lost',
      failedAt: '2026-12-04T10:00:00.000Z',
    });
    const key = queries.failedNotifications().queryKey;
    queryClient.setQueryData(key, {
      pages: [
        { notifications: [makeFailed('n3')], nextCursor: 'n3' },
        { notifications: [makeFailed('n2')], nextCursor: null },
      ],
      pageParams: [undefined, 'n3'],
    });

    removeFailedNotificationFromCache(queryClient, 'n3');

    expect(queryClient.getQueryData(key)).toEqual({
      pages: [
        { notifications: [], nextCursor: 'n3' },
        { notifications: [makeFailed('n2')], nextCursor: null },
      ],
      pageParams: [undefined, 'n3'],
    });
  });
});
