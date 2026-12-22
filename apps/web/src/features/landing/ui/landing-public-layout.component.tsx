import { Flex } from '@radix-ui/themes';
import type { ReactNode } from 'react';

import { SeoHead } from '@/components/seo-head/seo-head.component';
import { SkipLink } from '@/components/skip-link/skip-link.component';
import { useSmoothScroll } from '@/features/landing/motion/use-smooth-scroll';
import { LandingFooterComponent } from '@/features/landing/ui/landing-footer.component';
import { LandingHeaderComponent } from '@/features/landing/ui/landing-header.component';

type LandingPublicLayoutProps = {
  children: ReactNode;
  title: string;
  wide?: boolean;
  centered?: boolean;
};

export function LandingPublicLayout({
  children,
  title,
  wide = false,
  centered = false,
}: LandingPublicLayoutProps) {
  useSmoothScroll();

  return (
    <Flex direction="column" className="bg-deep text-foreground min-h-screen">
      <SeoHead title={title} />
      <SkipLink />
      <LandingHeaderComponent />
      <main
        id="main"
        tabIndex={-1}
        className={`mx-auto flex w-full flex-1 flex-col px-6 pt-24 pb-8 ${wide ? 'max-w-6xl' : 'max-w-3xl'} ${centered ? 'justify-center' : ''}`}
      >
        {children}
      </main>
      <LandingFooterComponent />
    </Flex>
  );
}
