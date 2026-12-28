import { useTranslation } from 'next-i18next/pages';
import { useEffect, useState } from 'react';

import { CardTextButton } from '@/features/cards/ui/card-text-button.component';
import { isReducedMotion } from '@/integrations/gsap/motion';

type OrientationEventClass = {
  prototype: DeviceOrientationEvent;
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

/** TypeScript no conoce `requestPermission`, y Safari en Mac no tiene ni la clase. */
function getOrientationEventClass(): OrientationEventClass | undefined {
  return window.DeviceOrientationEvent;
}

/** El iPhone no avisa de la inclinación hasta que se le da permiso, y solo deja pedirlo tras un toque. */
export function CardMotionButton() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!getOrientationEventClass()?.requestPermission || isReducedMotion()) {
      return;
    }
    // El permiso no se puede consultar: si llega un aviso, aunque sea vacío, no hace falta pedirlo
    const timer = setTimeout(() => setVisible(true), 500);
    const onOrientation = () => {
      clearTimeout(timer);
      setVisible(false);
    };
    window.addEventListener('deviceorientation', onOrientation);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, []);

  if (!visible) return null;

  return (
    <CardTextButton
      className="sm:col-span-2"
      onClick={async () => {
        await getOrientationEventClass()?.requestPermission?.();
        // También si dice que no: Safari ya no vuelve a preguntar
        setVisible(false);
      }}
    >
      {t('dashboard.pages.cards.detail.enable_motion')}
    </CardTextButton>
  );
}
