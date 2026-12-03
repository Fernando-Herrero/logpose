import { Flex, Heading, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { type PropsWithChildren, useId } from 'react';

export function DangerZone({
  description,
  children,
}: PropsWithChildren<{ description: string }>) {
  const { t } = useTranslation();
  const titleId = useId();

  return (
    <Flex asChild direction="column" gap="3">
      <section
        aria-labelledby={titleId}
        className="rounded-lg border border-red-500/30 bg-red-500/5 p-4"
      >
        <Heading
          as="h2"
          id={titleId}
          size="3"
          weight="medium"
          className="text-red-400"
        >
          {t('settings.danger_zone.title')}
        </Heading>
        <Text as="p" size="2" className="text-foreground/75">
          {description}
        </Text>
        {children}
      </section>
    </Flex>
  );
}
