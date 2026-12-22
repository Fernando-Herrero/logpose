import Head from 'next/head';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';

import { DEFAULT_LOCALE, LOCALES } from '@/integrations/next-i18next/constants';
import { useLocale } from '@/integrations/next-i18next/use-locale';

/** También está en `public/robots.txt` y `public/sitemap.xml`, que son estáticos. */
const SITE_URL = 'https://onepiece-final-project-web.vercel.app';

/** Título de una página pública y lo que leen los buscadores y las redes al compartirla. */
export function SeoHead({ title }: { title: string }) {
  const { t } = useTranslation();
  const { pathname } = useRouter();
  const locale = useLocale();
  const description = t('landing.meta_description');
  const image = `${SITE_URL}/og.jpg`;

  const urlFor = (target: string) => {
    const prefix = target === DEFAULT_LOCALE ? '' : `/${target}`;
    return `${SITE_URL}${prefix}${pathname === '/' ? '' : pathname}`;
  };

  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={urlFor(locale)} />
      {LOCALES.map(item => (
        <link key={item} rel="alternate" hrefLang={item} href={urlFor(item)} />
      ))}
      <link
        rel="alternate"
        hrefLang="x-default"
        href={urlFor(DEFAULT_LOCALE)}
      />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="LogPose" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={urlFor(locale)} />
      <meta property="og:locale" content={locale} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta name="twitter:card" content="summary_large_image" />
    </Head>
  );
}
