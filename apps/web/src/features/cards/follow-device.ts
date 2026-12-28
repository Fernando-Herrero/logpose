import { isReducedMotion } from '@/integrations/gsap/motion';

/** Grados desde la postura inicial hasta el borde de la carta. */
const MAX_TILT = 25;

/** Dónde cae la inclinación en la carta: 0.5 es el centro; 0 y 1, los bordes. */
export function tiltToPosition(angle: number, startAngle: number) {
  const position = 0.5 + (angle - startAngle) / (2 * MAX_TILT);
  return Math.min(1, Math.max(0, position));
}

/**
 * Para el `ref` de la carta grande: escribe las mismas variables que el ratón, y el centro es la postura al abrirla.
 * simplificación: supone el móvil en vertical y sin llegar a ponerlo de pie, donde `gamma` salta de signo.
 */
export function followDevice(card: HTMLElement | null) {
  if (!card || isReducedMotion()) return;
  let start: { beta: number; gamma: number } | undefined;

  const onOrientation = ({ beta, gamma }: DeviceOrientationEvent) => {
    // Un ordenador sin sensor avisa una vez, con los dos a `null`
    if (beta === null || gamma === null) return;
    start ??= { beta, gamma };
    card.style.setProperty('--x', String(tiltToPosition(gamma, start.gamma)));
    card.style.setProperty('--y', String(tiltToPosition(beta, start.beta)));
    card.style.setProperty('--shine', '1');
    // Sin crecer como con el ratón: aquí sería siempre, y taparía «Ver ficha»
    card.style.setProperty('--scale', '1');
  };

  window.addEventListener('deviceorientation', onOrientation);
  return () => window.removeEventListener('deviceorientation', onOrientation);
}
