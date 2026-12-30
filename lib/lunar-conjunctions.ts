import {
  AngleBetween,
  AstroTime,
  Body,
  Ecliptic,
  GeoVector,
  Search,
} from 'astronomy-engine';
import { DAY_MS, MAX_TIME, validTime } from './simulation-time';

const planets = {
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
} as const;

export type LunarConjunction = {
  body: keyof typeof planets;
  peak: number;
  separation: number;
};

/** Find the next two Moon conjunctions per planet, clipped to the simulation. */
export function calculateLunarConjunctions(start: number): LunarConjunction[] {
  if (!validTime(start)) return [];
  const events: LunarConjunction[] = [];
  const day = Math.floor(start / DAY_MS) * DAY_MS;
  const end = Math.min(start + 64 * DAY_MS, MAX_TIME);
  for (const body of Object.keys(planets) as LunarConjunction['body'][]) {
    const difference = (time: AstroTime) => {
      const moon = Ecliptic(GeoVector(Body.Moon, time, true)).elon;
      const planet = Ecliptic(GeoVector(planets[body], time, true)).elon;
      return Math.sin(((moon - planet) * Math.PI) / 180);
    };
    // The Moon gains longitude on each of these planets even during retrograde
    // motion. The sine crosses upward at conjunction and downward at opposition.
    // Fixed UTC day brackets give the same millisecond on a seek to the event.
    let left = new AstroTime(new Date(day - DAY_MS));
    let before = difference(left);
    let count = 0;
    for (
      let cursor = day;
      cursor <= end + DAY_MS && count < 2;
      cursor += DAY_MS
    ) {
      const right = new AstroTime(new Date(cursor));
      const after = difference(right);
      if (before < 0 && after >= 0) {
        const root = Search(difference, left, right, {
          dt_tolerance_seconds: 0.001,
          init_f1: before,
          init_f2: after,
        });
        const peak = root?.date.getTime();
        if (peak !== undefined && peak >= start && peak <= end) {
          const date = new Date(peak);
          events.push({
            body,
            peak,
            separation: AngleBetween(
              GeoVector(Body.Moon, date, true),
              GeoVector(planets[body], date, true),
            ),
          });
          count++;
        }
      }
      left = right;
      before = after;
    }
  }
  return events.sort((a, b) => a.peak - b.peak);
}
