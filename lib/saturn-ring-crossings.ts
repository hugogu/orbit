import {
  AngleFromSun,
  Body,
  BackdatePosition,
  RotationAxis,
} from 'astronomy-engine';
import { DAY_MS, MAX_TIME, validTime } from './simulation-time';

export type SaturnRingCrossing = { peak: number; elongation: number };

/** Earth-center line of sight in EQJ, at Saturn's light emission time and
 * without stellar aberration, which does not change the viewing geometry. */
export function saturnSightline(time: number) {
  return BackdatePosition(new Date(time), Body.Earth, Body.Saturn, false);
}

/** Sine of the opening angle seen from Earth, positive from Saturn's north. */
export function saturnRingOpening(time: number) {
  const sightline = saturnSightline(time);
  const distance = sightline.Length();
  const pole = RotationAxis(Body.Saturn, sightline.t).north;
  return (
    -(sightline.x * pole.x + sightline.y * pole.y + sightline.z * pole.z) /
    distance
  );
}

/** Find sign changes on a fixed two-day UTC grid, then refine to one second.
 * Starting a grid interval earlier keeps a jump to a listed instant inclusive. */
export function calculateSaturnRingCrossings(
  start: number,
): SaturnRingCrossing[] {
  if (!validTime(start)) return [];
  const step = 2 * DAY_MS;
  const first = Math.floor(start / step) * step - step;
  const events: SaturnRingCrossing[] = [];
  let north = saturnRingOpening(first) >= 0;
  for (let left = first; left <= MAX_TIME && events.length < 3; left += step) {
    const right = left + step;
    const nextNorth = saturnRingOpening(right) >= 0;
    if (north !== nextNorth) {
      let low = left;
      let high = right;
      while (high - low > 1000) {
        const middle = Math.floor((low + high) / 2);
        if (saturnRingOpening(middle) >= 0 === north) low = middle;
        else high = middle;
      }
      const peak = Math.round((low + high) / 2);
      if (peak >= start && peak <= MAX_TIME) {
        events.push({
          peak,
          elongation: AngleFromSun(Body.Saturn, new Date(peak)),
        });
      }
    }
    north = nextNorth;
  }
  return events;
}
