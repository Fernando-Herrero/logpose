import { readdirSync, readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

import {
  DEFAULT_LOCALE,
  type Locale,
  LOCALES,
} from '@/integrations/next-i18next/constants';

const translationKeys = (value: object, prefix = ''): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object'
      ? translationKeys(child, `${prefix}${key}.`)
      : `${prefix}${key}`,
  );

const localeKeys = (locale: Locale) =>
  readdirSync(`public/locales/${locale}`, { encoding: 'utf8', recursive: true })
    .filter(file => file.endsWith('.json'))
    .flatMap(file =>
      translationKeys(
        JSON.parse(readFileSync(`public/locales/${locale}/${file}`, 'utf8')),
        `${file}: `,
      ),
    )
    .sort();

// El type-check ya comprueba cada `t('…')` contra el JSON en español.
it.each(LOCALES.filter(locale => locale !== DEFAULT_LOCALE))(
  '%s tiene las mismas claves que el español',
  locale => {
    // El japonés no tiene singular: i18next solo le pide la forma `_other`.
    const expected = localeKeys(DEFAULT_LOCALE).filter(
      key => locale !== 'ja' || !key.endsWith('_one'),
    );

    expect(localeKeys(locale)).toEqual(expected);
  },
);
