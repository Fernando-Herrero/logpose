import { Button, Flex, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import type { PropsWithChildren } from 'react';

type SearchResultsProps = PropsWithChildren<{
  search: string;
  isEmpty: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
}>;

/** La lista, «Cargar más» y el aviso de que no hay nada, iguales en cada pestaña. */
export function SearchResults({
  search,
  isEmpty,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  children,
}: SearchResultsProps) {
  const { t } = useTranslation();

  if (isEmpty) {
    return (
      <Text
        as="p"
        size="2"
        align="center"
        className="text-foreground/50 py-12 wrap-anywhere italic"
      >
        {t('search.empty', { search })}
      </Text>
    );
  }

  return (
    <Flex direction="column" gap="4">
      <Flex asChild direction="column" gap="3">
        <ul className="m-0 list-none p-0">{children}</ul>
      </Flex>
      {hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          color="gray"
          className="self-center"
          loading={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {t('search.load_more')}
        </Button>
      ) : null}
    </Flex>
  );
}
