import { SEARCH_MAX_LENGTH } from '@logpose/contracts/features/users/schemas';
import { Box, Heading } from '@radix-ui/themes';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { PostFeedSkeleton } from '@/features/posts/ui/post-card-skeleton.component';
import { SearchForm } from '@/features/search/ui/search-form.component';
import { SearchUserList } from '@/features/search/ui/search-user-list.component';

export default function SearchPageContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const { q } = router.query;
  const search =
    typeof q === 'string' ? q.trim().slice(0, SEARCH_MAX_LENGTH).trim() : '';

  return (
    <Box className="mx-auto max-w-2xl pb-24">
      <Heading
        as="h1"
        size="6"
        mb="4"
        className="font-one-piece text-highlight tracking-wide"
      >
        {t('search.title')}
      </Heading>
      <SearchForm
        search={search}
        onSearch={value =>
          void router.push({ query: value ? { q: value } : {} }, undefined, {
            shallow: true,
          })
        }
      />
      {search ? (
        <ErrorBoundary key={search} FallbackComponent={QueryErrorFallback}>
          <Suspense fallback={<PostFeedSkeleton />}>
            <SearchUserList search={search} />
          </Suspense>
        </ErrorBoundary>
      ) : null}
    </Box>
  );
}
