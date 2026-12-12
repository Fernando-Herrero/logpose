import {
  type accountNoticeSchema,
  WARNINGS_TO_SUSPEND,
} from '@logpose/contracts/features/moderation/schemas';
import {
  AlertDialog,
  Button,
  Callout,
  Flex,
  Heading,
  Text,
} from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import type * as z from 'zod/v4';

import {
  useAccountNotices,
  useAcknowledgeNoticesMutation,
} from '@/features/auth/api/use-account-notices';

type AccountNotice = z.infer<typeof accountNoticeSchema>;

/** Se abre al entrar si hay novedades y solo se cierra con «Entendido». */
export function AccountNoticesDialog() {
  const { t, i18n } = useTranslation();
  const { data } = useAccountNotices();
  const acknowledge = useAcknowledgeNoticesMutation();
  const notices = data?.notices ?? [];
  const newest = notices[0];

  return (
    <AlertDialog.Root open={newest !== undefined}>
      <AlertDialog.Content
        maxWidth="500px"
        // Sin botón que la abriera, el foco vuelve al contenido de la página.
        onCloseAutoFocus={event => {
          event.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        <AlertDialog.Title>{t('dashboard.notices.title')}</AlertDialog.Title>
        <AlertDialog.Description size="2" mb="4">
          {t('dashboard.notices.description')}
        </AlertDialog.Description>

        <Flex asChild direction="column" gap="3">
          <ul className="m-0 list-none p-0">
            {notices.map(notice => (
              <li key={notice._id}>
                <Callout.Root
                  variant="surface"
                  color={notice.kind === 'warning' ? 'red' : 'gray'}
                >
                  <NoticeBody notice={notice} />
                  <Text as="p" size="1" color="gray">
                    <time dateTime={notice.createdAt}>
                      {new Date(notice.createdAt).toLocaleDateString(
                        i18n.language,
                      )}
                    </time>
                  </Text>
                </Callout.Root>
              </li>
            ))}
          </ul>
        </Flex>

        <Flex justify="end" mt="4">
          {/* Al abrir, Radix lleva el foco a `Cancel`: sin él, se queda fuera del diálogo. */}
          <AlertDialog.Cancel>
            <Button
              disabled={acknowledge.isPending}
              onClick={() => newest && acknowledge.mutate(newest._id)}
            >
              {t('dashboard.notices.acknowledge')}
            </Button>
          </AlertDialog.Cancel>
        </Flex>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}

function NoticeBody({ notice }: { notice: AccountNotice }) {
  const { t } = useTranslation();

  switch (notice.kind) {
    case 'warning':
      return (
        <>
          <Heading as="h2" size="2">
            {t('dashboard.notices.warning_title')}
          </Heading>
          <Text as="p" size="2" className="wrap-anywhere">
            {t('dashboard.notices.reason', { reason: notice.reason })}
          </Text>
          {notice.postText !== null ? (
            <blockquote className="m-0 border-l-2 border-current/20 pl-3">
              <Text
                as="p"
                size="2"
                color="gray"
                className="wrap-anywhere whitespace-pre-wrap"
              >
                {notice.postText}
              </Text>
            </blockquote>
          ) : null}
          <Text as="p" size="2" weight="medium">
            {t(
              notice.activeCount >= WARNINGS_TO_SUSPEND
                ? 'dashboard.notices.warning_suspends'
                : 'dashboard.notices.warning_next',
            )}
          </Text>
        </>
      );
    case 'warning_retired':
      return (
        <>
          <Heading as="h2" size="2">
            {t('dashboard.notices.retired_title')}
          </Heading>
          <Text as="p" size="2" className="wrap-anywhere">
            {t('dashboard.notices.retired_warning', {
              reason: notice.warningReason,
            })}
          </Text>
          <Text as="p" size="2" className="wrap-anywhere">
            {t('dashboard.notices.reason', { reason: notice.reason })}
          </Text>
        </>
      );
    case 'reactivated':
      return (
        <>
          <Heading as="h2" size="2">
            {t('dashboard.notices.reactivated_title')}
          </Heading>
          {/* Con dos avisos o más, el siguiente llega al tercero. */}
          {notice.activeCount >= WARNINGS_TO_SUSPEND - 1 ? (
            <Text as="p" size="2">
              {t('dashboard.notices.reactivated_keep')}
            </Text>
          ) : null}
        </>
      );
  }
}
