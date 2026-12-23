import { Flex, Heading } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { useId } from 'react';

import { useAuthSession } from '@/features/auth/api/use-auth';
import { useProfileRanking } from '@/features/profile/api/use-profile';
import { SearchUserItem } from '@/features/search/ui/search-user-item.component';

const MAX_SUGGESTIONS = 5;

/** Las primeras del ranking a las que aún no se sigue. */
export function SearchSuggestions() {
  const { t } = useTranslation();
  const headingId = useId();
  const { data: ranking } = useProfileRanking();
  const { user: me } = useAuthSession();
  const users = ranking
    .filter(({ _id }) => _id !== me?._id && !me?.following.includes(_id))
    .slice(0, MAX_SUGGESTIONS);

  if (users.length === 0) return null;

  return (
    <section aria-labelledby={headingId}>
      <Heading
        id={headingId}
        as="h2"
        size="3"
        mb="3"
        className="text-highlight"
      >
        {t('search.suggestions')}
      </Heading>
      <Flex asChild direction="column" gap="3">
        <ul className="m-0 list-none p-0">
          {users.map(user => (
            <SearchUserItem key={user._id} user={user} />
          ))}
        </ul>
      </Flex>
    </section>
  );
}
