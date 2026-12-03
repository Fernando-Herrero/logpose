import { Box, Button, Flex, Heading, TextField } from '@radix-ui/themes';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { type SubmitEvent, Suspense, useRef } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { Icon } from '@/components/icons/icon';
import {
  AdminUserList,
  AdminUserListSkeleton,
} from '@/features/admin/ui/admin-user-list.component';

export default function AdminPageContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const usersTitleRef = useRef<HTMLHeadingElement>(null);
  const search =
    typeof router.query.q === 'string' ? router.query.q.trim() : '';

  function handleSearch(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get('q')).trim();
    void router.replace({ query: q ? { q } : {} }, undefined, {
      shallow: true,
    });
  }

  // El botón pulsado desaparece con su fila: el foco pasa al título, salvo que ya esté escribiendo.
  function handleDeleted() {
    if (!(document.activeElement instanceof HTMLInputElement)) {
      usersTitleRef.current?.focus();
    }
  }

  return (
    <Box className="mx-auto max-w-3xl">
      <Heading
        as="h1"
        size="6"
        mb="4"
        className="font-one-piece text-highlight tracking-wide"
      >
        {t('dashboard.pages.admin.title')}
      </Heading>

      <section aria-labelledby="admin-users-title">
        <Heading
          ref={usersTitleRef}
          as="h2"
          tabIndex={-1}
          id="admin-users-title"
          size="4"
          mb="3"
          className="text-highlight"
        >
          {t('admin.users.title')}
        </Heading>

        <Flex asChild gap="2" mb="4">
          <form role="search" onSubmit={handleSearch}>
            <TextField.Root
              type="search"
              name="q"
              defaultValue={search}
              maxLength={50}
              aria-label={t('admin.users.search_label')}
              placeholder={t('admin.users.search_placeholder')}
              className="flex-1"
            >
              <TextField.Slot>
                <Icon.Search />
              </TextField.Slot>
            </TextField.Root>
            {/* Same width as the delete buttons, so the field lines up with the rows */}
            <Button type="submit" className="min-w-24">
              {t('admin.users.search_submit')}
            </Button>
          </form>
        </Flex>

        <ErrorBoundary key={search} FallbackComponent={QueryErrorFallback}>
          <Suspense fallback={<AdminUserListSkeleton />}>
            <AdminUserList search={search} onDeleted={handleDeleted} />
          </Suspense>
        </ErrorBoundary>
      </section>
    </Box>
  );
}
