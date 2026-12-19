import {
  ApsisKind,
  Body,
  NextPlanetApsis,
  SearchPlanetApsis,
} from 'astronomy-engine';
import { MAX_TIME, validTime } from './simulation-time';

export type EarthApsis = {
  kind: 'perihelion' | 'aphelion';
  peak: number;
  distanceKm: number;
};

/** The next occurrence of each Earth–Sun distance extreme in the simulation range. */
export function calculateEarthApsides(start: number): EarthApsis[] {
  if (!validTime(start)) throw new Error('请选择 1700—2200 年内的有效日期。');
  const events: EarthApsis[] = [];
  // The library searches strictly after its input; include an event at the snapshot instant.
  let apsis = SearchPlanetApsis(Body.Earth, new Date(start - 86_400_000));
  while (events.length < 2) {
    const peak = apsis.time.date.getTime();
    if (peak > MAX_TIME) break;
    if (peak >= start)
      events.push({
        kind: apsis.kind === ApsisKind.Pericenter ? 'perihelion' : 'aphelion',
        peak,
        distanceKm: apsis.dist_km,
      });
    apsis = NextPlanetApsis(Body.Earth, apsis);
  }
  return events;
}
