import type { userListEntrySchema } from '@logpose/contracts/features/users/schemas';
import { Avatar, Flex, Grid, Skeleton, Text } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import type * as z from 'zod/v4';

import { AdminLoadMore } from '@/features/admin/ui/admin-load-more.component';
import { useAdminUsers } from '@/features/admin/users/api/use-admin-users';
import { AdminDeleteUser } from '@/features/admin/users/ui/admin-delete-user.component';
import { AdminUserStatus } from '@/features/admin/users/ui/admin-user-status.component';
import { resolveAvatarSrc } from '@/features/avatar/avatar.constants';
import { getUserDisplayName } from '@/features/profile/profile.constants';

type AdminUserRowProps = {
  user: z.infer<typeof userListEntrySchema>;
  search: string;
};

function AdminUserRow({ user, search }: AdminUserRowProps) {
  const name = getUserDisplayName(user);

  return (
    <Link
      href={{
        pathname: '/dashboard/admin/users/[id]',
        query: { id: user._id, ...(search && { q: search }) },
      }}
      className="tile clickable flex flex-wrap items-center gap-3 sm:flex-nowrap"
    >
      <Avatar
        src={resolveAvatarSrc(user.avatar)}
        alt=""
        fallback={name.slice(0, 1).toUpperCase()}
        size="2"
        radius="full"
        className="border-highlight/20 shrink-0 border"
      />
      <Flex direction="column" className="min-w-0 flex-1">
        <Text as="span" size="2" weight="medium" truncate>
          {name}
        </Text>
        <Text as="span" size="1" color="gray" truncate>
          @{user.username} · {user.email}
        </Text>
      </Flex>
      {/* En móvil baja a su línea: al lado no dejaba leer el nombre ni el email. */}
      <Flex
        direction={{ initial: 'row', sm: 'column' }}
        align={{ initial: 'center', sm: 'end' }}
        wrap="wrap"
        gapX="2"
        gapY="1"
        className="shrink-0 basis-full sm:basis-auto"
      >
        <AdminUserStatus user={user} />
      </Flex>
    </Link>
  );
}

type AdminUserListProps = { search: string; onDeleted: () => unknown };

export function AdminUserList({ search, onDeleted }: AdminUserListProps) {
  const { t } = useTranslation();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useAdminUsers(search);
  const users = data.pages.flatMap(page => page.users);

  if (users.length === 0) {
    return (
      <Text as="p" size="2" className="text-foreground/50 italic">
        {t('admin.users.empty')}
      </Text>
    );
  }

  return (
    <Flex direction="column" gap="4">
      <Grid asChild columns="minmax(0, 1fr) auto" gap="2">
        <ul className="m-0 list-none p-0">
          {users.map(user => (
            <li
              key={user._id}
              className="col-span-2 grid grid-cols-subgrid items-center"
            >
              <AdminUserRow user={user} search={search} />
              {user.role === 'admin' ? null : (
                <AdminDeleteUser user={user} onDeleted={onDeleted}>
                  {t('admin.users.delete')}
                </AdminDeleteUser>
              )}
            </li>
          ))}
        </ul>
      </Grid>

      {hasNextPage ? (
        <AdminLoadMore
          isPending={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        />
      ) : null}
    </Flex>
  );
}

export function AdminUserListSkeleton() {
  return (
    <Flex direction="column" gap="2">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} height="56px" />
      ))}
    </Flex>
  );
}
