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

// USNO's published UTC times, rounded to the minute. The interactive planner
// independently computes apsides across the simulation clock's full range.
export const publishedEarthApsides = {
  year: 2027,
  source: 'https://aa.usno.navy.mil/calculated/seasons?dst=false&submit=Get+Data&tz=0&tz_label=true&tz_sign=1&year=2027',
  events: [
    { label: '地球近日点', utc: '2027-01-03T02:33:00Z' },
    { label: '地球远日点', utc: '2027-07-05T05:06:00Z' },
  ],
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
