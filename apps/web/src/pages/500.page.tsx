import type { GetStaticProps } from 'next';

import ServerErrorPageContent from '@/features/landing/page-content/server-error.page-content';
import { getDefaultI18nProps } from '@/integrations/i18n/server';

export default function ServerErrorPage() {
  return <ServerErrorPageContent />;
}

export const getStaticProps: GetStaticProps = async context => ({
  props: await getDefaultI18nProps(context),
});
