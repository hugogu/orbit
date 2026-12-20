import { Body, Illumination } from 'astronomy-engine';
import { MAX_TIME, MIN_TIME } from './simulation-time';

export function venusPhaseAt(time: number) {
  if (!Number.isFinite(time) || time < MIN_TIME || time > MAX_TIME) return null;
  const light = Illumination(Body.Venus, new Date(time));
  return { fraction: light.phase_fraction, angle: light.phase_angle };
}

// Right-hand bright limb is illustrative; its sky orientation depends on the observer.
export function venusPhasePath(fraction: number) {
  const points = Array.from({ length: 41 }, (_, index) => {
    const y = -1 + index / 20;
    return { y, x: Math.sqrt(Math.max(0, 1 - y * y)) };
  });
  const outer = points.map(
    ({ x, y }) => `${(50 + 40 * x).toFixed(2)} ${(50 + 40 * y).toFixed(2)}`,
  );
  const inner = points
    .toReversed()
    .map(
      ({ x, y }) =>
        `${(50 + 40 * (1 - 2 * fraction) * x).toFixed(2)} ${(50 + 40 * y).toFixed(2)}`,
    );
  return `M ${outer.join(' L ')} L ${inner.join(' L ')} Z`;
}
