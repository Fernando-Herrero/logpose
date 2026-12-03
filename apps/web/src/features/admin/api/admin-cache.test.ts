import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { adminKeys } from '@/features/admin/api/admin.keys';
import {
  type AdminUsersInfiniteData,
  removeUserFromCaches,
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
