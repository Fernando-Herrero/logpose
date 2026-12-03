import type { userListEntrySchema } from '@logpose/contracts/features/users/schemas';
import { Avatar, Badge, Button, Flex, Skeleton, Text } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import type * as z from 'zod/v4';

import { useAdminUsers } from '@/features/admin/api/use-admin-users';
import { resolveAvatarSrc } from '@/features/avatar/avatar.constants';
import { getUserDisplayName } from '@/features/profile/profile.constants';

function AdminUserRow({ user }: { user: z.infer<typeof userListEntrySchema> }) {
  const { t, i18n } = useTranslation();
  const name = getUserDisplayName(user);

  return (
    <Link
      href={`/dashboard/admin/users/${user._id}`}
      className="tile clickable flex items-center gap-3"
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
      <Flex direction="column" align="end" gap="1" className="shrink-0">
        <Badge color={user.isActive ? 'green' : 'red'}>
          {t(user.isActive ? 'admin.users.active' : 'admin.users.inactive')}
        </Badge>
        {user.createdAt ? (
          <Text as="span" size="1" color="gray">
            {t('admin.users.joined', {
              date: new Date(user.createdAt).toLocaleDateString(i18n.language),
            })}
          </Text>
        ) : null}
      </Flex>
    </Link>
  );
}

export function AdminUserList({ search }: { search: string }) {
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
      <Flex asChild direction="column" gap="2">
        <ul className="m-0 list-none p-0">
          {users.map(user => (
            <li key={user._id}>
              <AdminUserRow user={user} />
            </li>
          ))}
        </ul>
      </Flex>

      {hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          color="gray"
          className="self-center"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {t(
            isFetchingNextPage
              ? 'admin.users.load_more_pending'
              : 'admin.users.load_more',
          )}
        </Button>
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
