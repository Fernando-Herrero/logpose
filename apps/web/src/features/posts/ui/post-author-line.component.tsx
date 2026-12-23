import { Flex, Text } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import type { PropsWithChildren } from 'react';

import { SuspendedBadge } from '@/components/suspended-badge/suspended-badge.component';
import { VerifiedBadge } from '@/components/verified-badge/verified-badge.component';
import type { PostPublic } from '@/features/posts/posts.types';
import { getUserDisplayName } from '@/features/profile/profile.constants';

type PostAuthorLineProps = PropsWithChildren<{
  author: PostPublic['userId'];
  createdAt?: string;
}>;

/** Quién lo ha escrito y hace cuánto. */
export function PostAuthorLine({
  author,
  createdAt,
  children,
}: PostAuthorLineProps) {
  const { i18n } = useTranslation();

  return (
    <Flex
      align="center"
      gap="1"
      wrap="wrap"
      className="text-foreground/55 min-w-0 flex-1"
    >
      <Link
        href={`/dashboard/users/${author._id}`}
        className="text-highlight flex max-w-[45%] items-center gap-1 truncate underline-offset-2 hover:underline"
      >
        <Text as="span" size="2" weight="medium" className="truncate">
          {getUserDisplayName(author)}
        </Text>
        <VerifiedBadge verified={author.verified} />
      </Link>
      <Text as="span" size="1" color="gray">
        ·
      </Text>
      <Text as="span" size="1" color="gray" className="truncate">
        @{author.username}
      </Text>
      <SuspendedBadge isActive={author.isActive} />
      {createdAt ? (
        <>
          <Text as="span" size="1" color="gray">
            ·
          </Text>
          <time
            dateTime={createdAt}
            title={new Date(createdAt).toLocaleString(i18n.language)}
            className="text-foreground/55 shrink-0 text-xs"
          >
            {formatPostRelativeTime(createdAt, i18n.language)}
          </time>
        </>
      ) : null}
      {children}
    </Flex>
  );
}

function formatPostRelativeTime(iso: string, locale: string) {
  const date = new Date(iso);
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 60 * 60 * 24 * 365],
    ['month', 60 * 60 * 24 * 30],
    ['week', 60 * 60 * 24 * 7],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60],
    ['second', 1],
  ];

  for (const [unit, unitSeconds] of units) {
    const value = Math.round(diffSeconds / unitSeconds);
    if (Math.abs(value) >= 1 || unit === 'second') {
      return formatter.format(value, unit);
    }
  }

  return formatter.format(0, 'second');
}
