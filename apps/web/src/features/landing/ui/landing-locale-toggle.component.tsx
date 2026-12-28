import { Flex, Text } from '@radix-ui/themes';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';

import { Select } from '@/components/select/select.component';
import { LOCALE_FLAGS, LOCALES } from '@/integrations/next-i18next/constants';
import { useLocale } from '@/integrations/next-i18next/use-locale';

type LandingLocaleToggleComponentProps = {
  compactLabel?: boolean;
  variant?: 'surface' | 'ghost';
  className?: string;
};

export function LandingLocaleToggleComponent({
  compactLabel = false,
  variant,
  className,
}: LandingLocaleToggleComponentProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const activeLocale = useLocale();
  const triggerLabel = compactLabel
    ? activeLocale.toUpperCase()
    : t(`landing.locales.${activeLocale}`);

  return (
    <Select
      aria-label={t('landing.nav.language')}
      value={activeLocale}
      onValueChange={locale =>
        router.push(router.pathname, router.asPath, {
          locale,
          scroll: false,
        })
      }
      options={LOCALES.map(locale => ({
        value: locale,
        label: (
          <Flex align="center" gap="2">
            <span aria-hidden>{LOCALE_FLAGS[locale]}</span>
            {t(`landing.locales.${locale}`)}
          </Flex>
        ),
      }))}
      variant={variant}
      className={className}
    >
      <Flex as="span" align="center" gap="2">
        <span aria-hidden>{LOCALE_FLAGS[activeLocale]}</span>
        <Text size="2" className="uppercase">
          {triggerLabel}
        </Text>
      </Flex>
    </Select>
  );
}
