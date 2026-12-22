import { Box } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

import { SeoHead } from '@/components/seo-head/seo-head.component';
import { SkipLink } from '@/components/skip-link/skip-link.component';
import { useSmoothScroll } from '@/features/landing/motion/use-smooth-scroll';
import { CinematicShowcaseComponent } from '@/features/landing/ui/cinematic-showcase.component';
import { FeatureCardsComponent } from '@/features/landing/ui/feature-cards.component';
import { HeroMaskComponent } from '@/features/landing/ui/hero-mask.component';
import { LandingCtaComponent } from '@/features/landing/ui/landing-cta.component';
import { LandingFooterComponent } from '@/features/landing/ui/landing-footer.component';
import { LandingHeaderComponent } from '@/features/landing/ui/landing-header.component';

export default function LandingPageContent() {
  const { t } = useTranslation();
  useSmoothScroll();

  return (
    <Box className="landing bg-deep text-foreground scroll-smooth">
      <SeoHead title={t('landing.meta_title')} />
      <SkipLink />
      <LandingHeaderComponent />
      <main id="main" tabIndex={-1}>
        <HeroMaskComponent />
        <FeatureCardsComponent />
        <CinematicShowcaseComponent />
        <LandingCtaComponent />
      </main>
      <LandingFooterComponent />
    </Box>
  );
}
