import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { RefObject } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Para animaciones que responden a una acción: solo «reducir movimiento» las apaga (ADR 0023).
export function isReducedMotion(): boolean {
  // Preferencia explícita del usuario (ajustes › accesibilidad) en <html data-reduce-motion>,
  // que el script de `_document` aplica antes de montar y `applyAccessibilityPreferences` mantiene.
  return (
    document.documentElement.dataset.reduceMotion === 'true' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

// Para efectos de ambiente: además se apagan en móvil y pantallas táctiles (ADR 0008).
export function isMotionDisabled(): boolean {
  return (
    isReducedMotion() ||
    window.matchMedia('(max-width: 767px), (pointer: coarse)').matches
  );
}

// Lo que GSAP crea en `animate` se revierte al desmontar; con movimiento reducido no se anima.
export function useGsapMotion(
  animate: () => void,
  scope: RefObject<HTMLElement | null>,
) {
  useGSAP(
    () => {
      if (!isMotionDisabled()) animate();
    },
    { scope },
  );
}
