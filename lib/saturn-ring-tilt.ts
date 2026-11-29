import { Body, Illumination } from 'astronomy-engine';

/** Signed geocentric opening angle in degrees, independent of scene scale. */
export function saturnRingTilt(time: number) {
  return Illumination(Body.Saturn, new Date(time)).ring_tilt!;
}

export function formatSaturnRingTilt(tilt: number, locale: string) {
  const displayTilt = Math.abs(tilt) < 0.05 ? 0 : tilt;
  return displayTilt.toLocaleString(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}
