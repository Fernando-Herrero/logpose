import { SEARCH_MAX_LENGTH } from '@logpose/contracts/common/search.schemas';
import { Box, Heading, SegmentedControl } from '@radix-ui/themes';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { PostFeedSkeleton } from '@/features/posts/ui/post-card-skeleton.component';
import { SearchForm } from '@/features/search/ui/search-form.component';
import { SearchPostList } from '@/features/search/ui/search-post-list.component';
import { SearchSuggestions } from '@/features/search/ui/search-suggestions.component';
import { SearchUserList } from '@/features/search/ui/search-user-list.component';

export default function SearchPageContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const { q, tab: tabParam } = router.query;
  const tab = tabParam === 'posts' ? 'posts' : 'people';
  const search =
    typeof q === 'string' ? q.trim().slice(0, SEARCH_MAX_LENGTH).trim() : '';

  /** Con lo que vale por defecto fuera de la URL. */
  const buildQuery = (search: string, tab: string) => ({
    ...(search && { q: search }),
    ...(tab === 'posts' && { tab }),
  });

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
          void router.push({ query: buildQuery(value, tab) }, undefined, {
            shallow: true,
          })
        }
      />
      {search ? (
        <>
          <SegmentedControl.Root
            aria-label={t('search.tabs_label')}
            size="2"
            value={tab}
            onValueChange={value =>
              void router.replace(
                { query: buildQuery(search, value) },
                undefined,
                { shallow: true },
              )
            }
            className="border-highlight/15 mb-6 w-full border"
          >
            <SegmentedControl.Item value="people">
              {t('search.people')}
            </SegmentedControl.Item>
            <SegmentedControl.Item value="posts">
              {t('search.posts')}
            </SegmentedControl.Item>
          </SegmentedControl.Root>
          <ErrorBoundary
            key={`${tab}-${search}`}
            FallbackComponent={QueryErrorFallback}
          >
            <Suspense fallback={<PostFeedSkeleton />}>
              {tab === 'posts' ? (
                <SearchPostList search={search} />
              ) : (
                <SearchUserList search={search} />
              )}
            </Suspense>
          </ErrorBoundary>
        </>
      ) : (
        <ErrorBoundary FallbackComponent={QueryErrorFallback}>
          <Suspense fallback={<PostFeedSkeleton />}>
            <SearchSuggestions />
          </Suspense>
        </ErrorBoundary>
      )}
    </Box>
  );
}
