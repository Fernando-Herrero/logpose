import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { adminKeys } from '@/features/admin/api/admin.keys';
import {
  type AdminMessagesInfiniteData,
  type AdminUsersInfiniteData,
  removeMessageFromCache,
  removeUserFromCaches,
  replaceMessageInCache,
} from '@/features/admin/api/admin-cache';

function makeUser(id: string): AdminUsersInfiniteData['pages'][0]['users'][0] {
  return {
    _id: id,
    username: id,
    firstName: 'Monkey',
    lastName: 'D. Luffy',
    email: `${id}@logpose.test`,
    verified: false,
    role: 'user',
    isActive: true,
  };
}

function makeMessage(
  id: string,
  resolved = false,
): AdminMessagesInfiniteData['pages'][0]['messages'][0] {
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
    const everyone = adminKeys.userList('');
    const search = adminKeys.userList('bug');
    queryClient.setQueryData<AdminUsersInfiniteData>(everyone, {
      pages: [
        { users: [makeUser('luffy')], nextCursor: 'luffy' },
        { users: [makeUser('zoro'), makeUser('buggy')], nextCursor: 'buggy' },
      ],
      pageParams: [undefined, 'luffy'],
    });
    queryClient.setQueryData<AdminUsersInfiniteData>(search, {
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
  function makeClient() {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { gcTime: Infinity } },
    });
    queryClient.setQueryData<AdminMessagesInfiniteData>(adminKeys.messages(), {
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

    expect(queryClient.getQueryData(adminKeys.messages())).toEqual({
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

    expect(queryClient.getQueryData(adminKeys.messages())).toEqual({
      pages: [
        { messages: [], nextCursor: 'm3' },
        { messages: [makeMessage('m2'), makeMessage('m1')], nextCursor: null },
      ],
      pageParams: [undefined, 'm3'],
    });
  });
});
