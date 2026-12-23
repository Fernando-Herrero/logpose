import { SEARCH_MAX_LENGTH } from '@logpose/contracts/features/users/schemas';
import { Button, Flex, TextField } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { type SubmitEvent, useEffect, useRef } from 'react';

import { Icon } from '@/components/icons/icon';

type SearchFormProps = { search: string; onSearch: (search: string) => void };

export function SearchForm({ search, onSearch }: SearchFormProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);

  // La búsqueda también cambia desde la barra superior y con «atrás».
  useEffect(() => {
    if (inputRef.current) inputRef.current.value = search;
  }, [search]);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(inputRef.current?.value.trim() ?? '');
  }

  return (
    <Flex asChild gap="2" mb="4">
      <form role="search" onSubmit={handleSubmit}>
        <TextField.Root
          ref={inputRef}
          type="search"
          defaultValue={search}
          maxLength={SEARCH_MAX_LENGTH}
          aria-label={t('search.label')}
          placeholder={t('search.placeholder')}
          className="flex-1"
        >
          <TextField.Slot>
            <Icon.Search />
          </TextField.Slot>
        </TextField.Root>
        <Button type="submit">{t('search.submit')}</Button>
      </form>
    </Flex>
  );
}
