import { useGSAP } from '@gsap/react';
import {
  experienceForLevel,
  levelFromExperience,
} from '@logpose/contracts/common/level';
import { Box, Flex, Progress, Text } from '@radix-ui/themes';
import { gsap } from 'gsap';
import { useTranslation } from 'next-i18next/pages';
import { useRef, useState } from 'react';

import { isReducedMotion } from '@/integrations/gsap/motion';
import { useLocale } from '@/integrations/next-i18next/use-locale';

// Al subir de nivel, el número cuenta desde el anterior; al montarse o al bajar, sale tal cual.
function useLevelCountUp(level: number) {
  const [counting, setCounting] = useState<number | null>(null);
  const previous = useRef(level);

  useGSAP(
    () => {
      const from = previous.current;
      previous.current = level;
      if (from >= level || isReducedMotion()) return;

      // Antes del primer pintado, para que no asome el nivel final.
      setCounting(from);
      const counter = { level: from };
      gsap.to(counter, {
        level,
        duration: 0.8,
        ease: 'power1.out',
        snap: { level: 1 },
        onUpdate: () => setCounting(counter.level),
        onComplete: () => setCounting(null),
      });
    },
    { dependencies: [level], revertOnUpdate: true },
  );

  return counting ?? level;
}

export function DashboardLevelProgress({ experience }: { experience: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const level = levelFromExperience(experience);
  const shownLevel = useLevelCountUp(level);
  const floor = experienceForLevel(level);
  const next = experienceForLevel(level + 1);

  return (
    <Box className="mt-8 max-w-md">
      <Flex align="center" justify="between" gap="3" mb="2">
        <Text as="p" size="2" weight="bold" className="text-highlight">
          {t('dashboard.pages.home.level', { level: shownLevel })}
        </Text>
        <Text as="p" size="1" className="text-foreground/70">
          {t('dashboard.pages.home.level_remaining', {
            xp: (next - experience).toLocaleString(locale),
            next: level + 1,
          })}
        </Text>
      </Flex>
      {/* Con `key`, al subir de nivel la barra vuelve a llenarse desde cero en vez de encogerse. */}
      <Progress
        key={level}
        aria-label={t('dashboard.pages.home.level', { level })}
        value={((experience - floor) / (next - floor)) * 100}
        size="2"
        className="profile-xp-progress h-2"
      />
    </Box>
  );
}
