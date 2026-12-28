import { Card, Flex, Heading, Text } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';

import { useUnlockedCards } from '@/features/cards/api/use-cards';

type ProfileCollectionTeaserProps = {
  lastWatchedEpisode: number;
  isOwner?: boolean;
};

export function ProfileCollectionTeaser({
  lastWatchedEpisode,
  isOwner = true,
}: ProfileCollectionTeaserProps) {
  const { t } = useTranslation();

  const unlockedCards = useUnlockedCards(lastWatchedEpisode);

  return (
    <Card asChild className="card p-4">
      <section aria-labelledby="profile-collection-title">
        <Flex align="center" justify="between" gap="3" mb="4">
          <Heading
            as="h2"
            id="profile-collection-title"
            size="3"
            className="text-highlight"
          >
            {t('profile.collection_title')}
          </Heading>
          {isOwner ? (
            <Link
              href="/dashboard/cards"
              className="text-highlight/80 hover:text-highlight text-xs underline-offset-2 transition hover:underline"
            >
              {t('profile.collection_view_all')}
            </Link>
          ) : null}
        </Flex>

        <Text as="p" size="2" className="text-foreground/85">
          {t('profile.collection_total', { count: unlockedCards.length })}
        </Text>
      </section>
    </Card>
  );
}
