import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { useTranslation } from 'next-i18next/pages';
import { type ReactNode, useRef } from 'react';

import type { SerieProgressState } from '@/features/serie/serie.types';
import { isReducedMotion } from '@/integrations/gsap/motion';
import { useLocale } from '@/integrations/next-i18next/use-locale';

type ExperienceFloatProps = {
  progress:
    | { before: SerieProgressState; after: SerieProgressState }
    | undefined;
  children: ReactNode;
};

// La XP que acaba de cambiar sube sobre el control y se desvanece; es solo visual, la barra ya la cuenta.
export function ExperienceFloat({ progress, children }: ExperienceFloatProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const ref = useRef<HTMLSpanElement>(null);
  const change = progress
    ? progress.after.experience - progress.before.experience
    : 0;

  useGSAP(
    () => {
      if (change === 0 || isReducedMotion()) return;
      gsap.fromTo(
        ref.current,
        { autoAlpha: 1, y: 0 },
        { autoAlpha: 0, y: -28, duration: 1.2, ease: 'power2.out' },
      );
    },
    { dependencies: [progress] },
  );

  return (
    <span className="relative inline-flex">
      {children}
      <span
        ref={ref}
        aria-hidden
        className="font-road-captain text-highlight pointer-events-none invisible absolute right-0 bottom-full pb-1 text-sm font-bold whitespace-nowrap"
      >
        {t('serie.xp_change', {
          xp: change.toLocaleString(locale, { signDisplay: 'always' }),
        })}
      </span>
    </span>
  );
}
