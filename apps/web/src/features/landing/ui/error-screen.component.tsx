import { Button, Flex, Heading, Text } from '@radix-ui/themes';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';

type ErrorScreenProps = {
  metaTitle: string;
  title: string;
  message: string;
  onRetry?: () => void;
};

/** Pantalla completa de las páginas de error (404 y 500). */
export function ErrorScreenComponent({
  metaTitle,
  title,
  message,
  onRetry,
}: ErrorScreenProps) {
  const { t } = useTranslation();

  return (
    <Flex asChild align="center" justify="center">
      <main className="relative h-screen w-screen overflow-hidden">
        <Head>
          <title>{metaTitle}</title>
        </Head>

        <picture className="fixed inset-0 size-full">
          <source
            srcSet="/landing/not-found/background-not-found-1024.webp"
            media="(min-width: 1024px)"
            type="image/webp"
          />
          <source
            srcSet="/landing/not-found/background-not-found-700.webp"
            media="(min-width: 700px)"
            type="image/webp"
          />
          <source
            srcSet="/landing/not-found/background-not-found-400.webp"
            media="(min-width: 400px)"
            type="image/webp"
          />
          <img
            src="/landing/not-found/background-not-found-400.webp"
            alt=""
            className="not-found-bg size-full object-cover object-center"
          />
        </picture>

        <Flex
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-black/65"
        />

        <Flex
          direction="column"
          align="center"
          gap="6"
          px="6"
          className="relative z-10 mx-auto max-w-lg text-center text-white"
        >
          <Flex direction="column" align="center" gap="3">
            <Image
              src="/landing/one-piece-logo.webp"
              alt="One Piece LogPose"
              width={120}
              height={60}
              className="h-auto w-28 md:w-32"
              style={{ width: 'auto', height: 'auto' }}
              priority
            />
            <Heading
              as="h1"
              size="8"
              className="font-one-piece text-highlight tracking-wide md:text-5xl"
            >
              {title}
            </Heading>
            <Text as="p" size="4" className="text-foreground/90 md:text-2xl">
              {message}
            </Text>
          </Flex>

          <Flex direction="column" align="center" gap="4">
            <Image
              src="/landing/not-found/sombrero-first-crew.png"
              alt={t('errors.crew_alt')}
              width={280}
              height={200}
              className="h-auto w-48 md:w-56"
            />
            <Flex gap="3" wrap="wrap" justify="center">
              {onRetry ? (
                <Button
                  type="button"
                  size="3"
                  className="text-xl"
                  onClick={onRetry}
                >
                  {t('errors.retry')}
                </Button>
              ) : null}
              <Button
                asChild
                size="3"
                className="text-xl"
                variant={onRetry ? 'outline' : 'solid'}
                color={onRetry ? 'gray' : undefined}
              >
                <Link href="/">{t('errors.back_home')}</Link>
              </Button>
            </Flex>
          </Flex>
        </Flex>
      </main>
    </Flex>
  );
}
