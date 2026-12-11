import { Button, Heading, Link as RadixLink, Text } from '@radix-ui/themes';
import Link from 'next/link';
import type { ReactNode } from 'react';

const authFormCardClassName =
  'relative flex w-full flex-col gap-4 overflow-hidden rounded-xl border border-highlight/30 bg-linear-to-br from-raised/85 to-page p-7 shadow-[0_0_48px_--alpha(var(--color-highlight)/10%),0_28px_64px_rgba(0,0,0,0.55)] backdrop-blur-md before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-linear-to-r before:from-transparent before:via-highlight/70 before:to-transparent';

type AuthFormShellProps = {
  title: string;
  maxWidthClass?: string;
  onSubmit: () => void;
  footerText: string;
  footerLinkText: string;
  footerLinkHref: string;
  errorMessage?: ReactNode;
  children: ReactNode;
};

export function AuthFormShell({
  title,
  maxWidthClass = 'max-w-sm',
  onSubmit,
  footerText,
  footerLinkText,
  footerLinkHref,
  errorMessage = null,
  children,
}: AuthFormShellProps) {
  return (
    <form
      noValidate
      className={`${authFormCardClassName} ${maxWidthClass}`}
      onSubmit={event => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <Heading
        as="h1"
        size="5"
        align="center"
        className="font-one-piece text-highlight tracking-wide"
      >
        {title}
      </Heading>

      {children}

      {errorMessage ? (
        <Text
          as="div"
          role="alert"
          size="2"
          align="center"
          className="text-red-400"
        >
          {errorMessage}
        </Text>
      ) : null}

      <Text as="p" size="2" align="center" className="text-foreground/75">
        {footerText}{' '}
        <RadixLink
          asChild
          className="text-highlight hover:text-foreground underline"
        >
          <Link href={footerLinkHref}>{footerLinkText}</Link>
        </RadixLink>
      </Text>
    </form>
  );
}

type AuthSubmitButtonProps = {
  label: string;
  pendingLabel: string;
  pending: boolean;
  disabled: boolean;
};

export function AuthSubmitButton({
  label,
  pendingLabel,
  pending,
  disabled,
}: AuthSubmitButtonProps) {
  return (
    <Button
      type="submit"
      size="3"
      disabled={disabled}
      className="font-road-captain tracking-wider uppercase"
    >
      {pending ? pendingLabel : label}
    </Button>
  );
}
