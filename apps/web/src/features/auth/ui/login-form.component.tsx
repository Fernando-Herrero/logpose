import { loginSchema } from '@logpose/contracts/features/auth/schemas';
import { Link as RadixLink } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { useState } from 'react';

import {
  getAuthErrorMessage,
  useLoginMutation,
} from '@/features/auth/api/use-auth';
import { useAppForm } from '@/features/auth/form/auth-form';
import {
  AuthFormShell,
  AuthSubmitButton,
} from '@/features/auth/ui/auth-form-shell.component';
import { getDefinedOrpcError } from '@/integrations/orpc/orpc-error';

type SubmitError =
  | { kind: 'message'; text: string }
  | { kind: 'suspended'; reason: string | null };

export function LoginFormComponent() {
  const { t } = useTranslation();
  const loginMutation = useLoginMutation();
  const [submitError, setSubmitError] = useState<SubmitError | null>(null);
  const isBusy = loginMutation.isPending || loginMutation.isRedirecting;

  const form = useAppForm({
    defaultValues: {
      email: '',
      password: '',
    },
    validators: {
      onChange: loginSchema,
    },
    onSubmit: async ({ value }) => {
      setSubmitError(null);

      try {
        await loginMutation.mutateAsync(value);
      } catch (error) {
        const defined = getDefinedOrpcError(error);

        setSubmitError(
          defined?.code === 'ACCOUNT_SUSPENDED'
            ? { kind: 'suspended', reason: defined.data.reason }
            : { kind: 'message', text: getAuthErrorMessage(error, t) },
        );
      }
    },
    onSubmitInvalid: () => {
      setSubmitError({ kind: 'message', text: t('auth.form_invalid') });
    },
  });

  return (
    <AuthFormShell
      title={t('auth.login_title')}
      errorMessage={
        submitError?.kind === 'suspended' ? (
          <SuspendedMessage reason={submitError.reason} />
        ) : (
          submitError?.text
        )
      }
      onSubmit={() => void form.handleSubmit()}
      footerText={t('auth.not_registered')}
      footerLinkText={t('auth.register_link')}
      footerLinkHref="/register"
    >
      <form.AppField name="email">
        {field => (
          <field.Field
            label={t('auth.email')}
            type="email"
            autoComplete="email"
            placeholder={t('auth.email_placeholder')}
            required
          />
        )}
      </form.AppField>

      <form.AppField name="password">
        {field => (
          <field.Field
            label={t('auth.password')}
            type="password"
            autoComplete="current-password"
            placeholder={t('auth.password_placeholder')}
            passwordToggle
            required
          />
        )}
      </form.AppField>

      <form.Subscribe selector={state => state.isSubmitting}>
        {isSubmitting => (
          <AuthSubmitButton
            label={t('auth.submit_login')}
            pendingLabel={
              loginMutation.isRedirecting
                ? t('auth.submit_redirect_pending')
                : t('auth.submit_login_pending')
            }
            pending={isSubmitting || isBusy}
            disabled={isSubmitting || isBusy}
          />
        )}
      </form.Subscribe>
    </AuthFormShell>
  );
}

/** Le dice por qué y dónde reclamar: sin esto, solo sabría que no puede entrar. */
function SuspendedMessage({ reason }: { reason: string | null }) {
  const { t } = useTranslation();

  return (
    <>
      <p>{t('auth.errors.ACCOUNT_SUSPENDED')}</p>
      {reason !== null ? (
        <p className="mt-1 wrap-anywhere">
          {t('auth.suspended.reason', { reason })}
        </p>
      ) : null}
      <p className="mt-1">
        <RadixLink
          asChild
          className="text-highlight hover:text-foreground underline"
        >
          <Link href="/contact">{t('auth.suspended.contact')}</Link>
        </RadixLink>
      </p>
    </>
  );
}
