import {
  Button,
  Dialog,
  Flex,
  RadioGroup,
  Spinner,
  Text,
  TextField,
} from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { type ReactElement, type SubmitEvent, Suspense, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import {
  getAuthErrorMessage,
  useGuestMutation,
} from '@/features/auth/api/use-auth';
import {
  useSerieTotalEpisodes,
  useSuspenseSerieAllArcs,
} from '@/features/serie/api/use-serie';

const STARTS = ['zero', 'episode', 'all'] as const;

/** Dice qué es la cuenta de invitado y pregunta desde qué episodio empieza. */
export function GuestEntryDialog({ trigger }: { trigger: ReactElement }) {
  const { t } = useTranslation();

  return (
    <Dialog.Root>
      <Dialog.Trigger>{trigger}</Dialog.Trigger>
      <Dialog.Content maxWidth="450px">
        <Dialog.Title>{t('auth.guest.title')}</Dialog.Title>
        <Dialog.Description size="2" mb="4">
          {t('auth.guest.description')}
        </Dialog.Description>
        <ErrorBoundary FallbackComponent={QueryErrorFallback}>
          <Suspense fallback={<Spinner />}>
            <GuestEntryForm />
          </Suspense>
        </ErrorBoundary>
      </Dialog.Content>
    </Dialog.Root>
  );
}

function GuestEntryForm() {
  const { t } = useTranslation();
  const totalEpisodes = useSerieTotalEpisodes();
  const { data } = useSuspenseSerieAllArcs();
  // Con el último arco por ver, «todo» aún deja episodios que marcar.
  const lastArcStart = Math.max(...data.arcs.map(arc => arc.firstEpisode));
  const guestMutation = useGuestMutation();
  const [start, setStart] = useState('');

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const episode = Number(new FormData(event.currentTarget).get('episode'));
    guestMutation.mutate(start === 'all' ? lastArcStart - 1 : episode);
  };

  return (
    <form onSubmit={handleSubmit}>
      <Flex direction="column" gap="4">
        <RadioGroup.Root
          aria-label={t('auth.guest.start_label')}
          value={start}
          onValueChange={setStart}
        >
          {STARTS.map(option => (
            <RadioGroup.Item key={option} value={option}>
              <Text as="span" weight="bold">
                {t(`auth.guest.start.${option}`)}
              </Text>
              <Text as="div" className="text-foreground/75">
                {t(`auth.guest.start.${option}_hint`)}
              </Text>
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>

        {start === 'episode' ? (
          <Text as="label" size="2">
            {t('auth.guest.episode_label')}
            <TextField.Root
              name="episode"
              type="number"
              min={1}
              max={totalEpisodes}
              required
              className="mt-1 w-28"
            />
          </Text>
        ) : null}

        {guestMutation.isError ? (
          <Text as="p" role="alert" size="2" color="red">
            {getAuthErrorMessage(guestMutation.error, t)}
          </Text>
        ) : null}

        <Flex gap="3" justify="end">
          <Dialog.Close>
            <Button type="button" variant="outline" color="gray">
              {t('auth.guest.cancel')}
            </Button>
          </Dialog.Close>
          <Button
            type="submit"
            disabled={!start}
            loading={guestMutation.isPending || guestMutation.isRedirecting}
          >
            {t('auth.guest.submit')}
          </Button>
        </Flex>
      </Flex>
    </form>
  );
}
