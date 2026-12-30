import {
  Body,
  Ecliptic,
  Equator,
  GeoVector,
  Horizon,
  Illumination,
  Observer,
  Search,
  SearchHourAngle,
  SearchMaxElongation,
  SearchRelativeLongitude,
  SearchTransit,
  type TransitInfo,
} from 'astronomy-engine';
import { DAY_MS, MIN_TIME, MAX_TIME, validTime } from './simulation-time';
import {
  geometricAltitude,
  riseSetIntervals,
  type TimeInterval,
} from './horizon-intervals';
import type { EclipseQuery } from './sky-events';
import {
  calculateLunarConjunctions,
  type LunarConjunction,
} from './lunar-conjunctions';

export type PlannerTab =
  | 'solar'
  | 'lunar'
  | 'opposition'
  | 'transit'
  | 'elongation'
  | 'conjunction'
  | 'seasons';
export type PlanetEvent = {
  body: string;
  peak: number;
  altitude: number;
  distance: number;
  magnitude: number;
};
export type OppositionEvent = PlanetEvent & {
  observing:
    | { time: number; altitude: number }
    | 'noNight'
    | 'belowHorizon'
    | 'noCulmination';
};
export type TransitEvent = PlanetEvent & {
  begin: number;
  end: number;
  /** Geocentric contact span clipped to local ideal-horizon daylight. */
  horizonWindows: TimeInterval[];
};
export type ElongationEvent = {
  body: 'mercury' | 'venus';
  peak: number;
  angle: number;
  side: 'east' | 'west';
};
export type PlanetEventList = {
  opposition: OppositionEvent[];
  transit: TransitEvent[];
  pastTransit: TransitEvent[];
  elongation: ElongationEvent[];
  conjunction: LunarConjunction[];
};
const outerPlanets = [
  Body.Mars,
  Body.Jupiter,
  Body.Saturn,
  Body.Uranus,
  Body.Neptune,
];
const innerPlanets = [Body.Mercury, Body.Venus] as const;

/** Apparent geocentric opposition, rather than instantaneous heliocentric alignment. */
export function nextOpposition(body: Body, start: number): number {
  if (!outerPlanets.includes(body))
    throw new Error('Opposition requires an outer planet.');
  let alignment = SearchRelativeLongitude(
    body,
    0,
    new Date(start - 2 * DAY_MS),
  );
  for (;;) {
    const peak = Search(
      (time) => {
        const sun = Ecliptic(GeoVector(Body.Sun, time, true)).elon;
        const planet = Ecliptic(GeoVector(body, time, true)).elon;
        return ((sun + 180 - planet + 540) % 360) - 180;
      },
      alignment.AddDays(-2),
      alignment.AddDays(2),
    );
    if (!peak) throw new Error('暂时无法计算，请调整日期后重试。');
    const ms = peak.date.getTime();
    if (ms >= start) return ms;
    alignment = SearchRelativeLongitude(body, 0, alignment.AddDays(3));
  }
}

/** Check the local noon-to-noon span containing opposition and its two neighbors. */
function oppositionObservingTime(
  body: Body,
  peak: number,
  observer: Observer,
  utcOffset: number,
): OppositionEvent['observing'] {
  const offset = utcOffset * 3_600_000;
  const noon = DAY_MS / 2;
  const nightStart =
    Math.floor((peak + offset - noon) / DAY_MS) * DAY_MS + noon - offset;
  const start = Math.max(MIN_TIME, nightStart - DAY_MS);
  const end = Math.min(MAX_TIME + 1, nightStart + 2 * DAY_MS);
  const dark = riseSetIntervals(Body.Sun, { start, end }, observer).filter(
    ({ above }) => !above,
  );
  if (!dark.length) return 'noNight';

  let closest: { time: number; altitude: number } | undefined;
  let found = false;
  let aboveHorizon = false;
  for (let cursor = start; cursor < end;) {
    const transit = SearchHourAngle(body, observer, 0, new Date(cursor));
    const time = transit.time.date.getTime();
    if (time >= end) break;
    // SearchHourAngle converges to within a fraction of a second.
    cursor = time + 1000;
    found = true;
    const altitude = geometricAltitude(body, time, observer).degrees;
    if (altitude <= 0) continue;
    aboveHorizon = true;
    if (
      dark.some((span) => span.start <= time && time < span.end) &&
      (!closest || Math.abs(time - peak) < Math.abs(closest.time - peak))
    )
      closest = { time, altitude };
  }
  if (closest) return closest;
  return found && !aboveHorizon ? 'belowHorizon' : 'noCulmination';
}

/** Maximum apparent three-dimensional Sun–planet angles as seen from Earth. */
function greatestElongations(start: number): ElongationEvent[] {
  const events: ElongationEvent[] = [];
  for (const body of innerPlanets) {
    let cursor = start - DAY_MS;
    for (let count = 0; count < 3;) {
      const event = SearchMaxElongation(body, new Date(cursor));
      // Reusing a search origin near the maximum keeps the returned instant
      // stable when reopening the planner at that event.
      const day = Math.floor(event.time.date.getTime() / DAY_MS) * DAY_MS;
      const maximum = SearchMaxElongation(body, new Date(day - DAY_MS));
      const peak = maximum.time.date.getTime();
      if (peak > MAX_TIME) break;
      cursor = peak + DAY_MS;
      if (peak < start) continue;
      events.push({
        body: body === Body.Mercury ? 'mercury' : 'venus',
        peak,
        angle: maximum.elongation,
        side: maximum.visibility === 'evening' ? 'east' : 'west',
      });
      count++;
    }
  }
  return events.sort((a, b) => a.peak - b.peak);
}

/** Upcoming planet events from the planner's opening snapshot. */
export function calculatePlanetEvents(query: EclipseQuery): PlanetEventList {
  if (!validTime(query.start))
    throw new Error('暂时无法计算，请调整日期后重试。');
  const observer = new Observer(query.latitude, query.longitude, query.height);
  const at = (body: Body, peak: number): PlanetEvent => {
    const date = new Date(peak);
    const eq = Equator(body, date, observer, true, true);
    const light = Illumination(body, date);
    return {
      body: body.toLowerCase(),
      peak,
      altitude: Horizon(date, observer, eq.ra, eq.dec, 'normal').altitude,
      distance: light.geo_dist,
      magnitude: light.mag,
    };
  };
  const transitAt = (body: Body, event: TransitInfo): TransitEvent => {
    const begin = event.start.date.getTime();
    const end = event.finish.date.getTime();
    const eq = Equator(Body.Sun, event.peak, observer, true, true);
    return {
      ...at(body, event.peak.date.getTime()),
      altitude: Horizon(event.peak, observer, eq.ra, eq.dec, 'normal').altitude,
      begin,
      end,
      horizonWindows: riseSetIntervals(
        Body.Sun,
        { start: begin, end },
        observer,
      )
        .filter(({ above }) => above)
        .map(({ start, end }) => ({ start, end })),
    };
  };
  const opposition: OppositionEvent[] = [],
    transit: TransitEvent[] = [];
  for (const body of outerPlanets) {
    let start = query.start;
    for (let i = 0; i < 3; i++) {
      const peak = nextOpposition(body, start);
      if (peak > MAX_TIME) break;
      opposition.push({
        ...at(body, peak),
        observing: oppositionObservingTime(
          body,
          peak,
          observer,
          query.utcOffset,
        ),
      });
      start = peak + DAY_MS;
    }
  }
  for (const body of innerPlanets) {
    let start = query.start;
    for (let i = 0; i < 2; i++) {
      let event = SearchTransit(
        body,
        new Date(Math.max(MIN_TIME, start - DAY_MS)),
      );
      // A search begun during a transit can return the same event again.
      if (event.peak.date.getTime() < start)
        event = SearchTransit(body, event.finish.AddDays(1));
      const peak = event.peak.date.getTime();
      if (peak > MAX_TIME) break;
      transit.push(transitAt(body, event));
      start = event.finish.date.getTime() + DAY_MS;
    }
  }
  const pastTransit: TransitEvent[] = [];
  for (const body of innerPlanets) {
    let cursor = MIN_TIME;
    let previous: TransitInfo | undefined;
    while (cursor < query.start) {
      const event = SearchTransit(body, new Date(cursor));
      const peak = event.peak.date.getTime();
      if (peak >= query.start || peak > MAX_TIME) break;
      previous = event;
      cursor = event.finish.date.getTime() + DAY_MS;
    }
    if (previous) pastTransit.push(transitAt(body, previous));
  }
  const byTime = (a: PlanetEvent, b: PlanetEvent) => a.peak - b.peak;
  return {
    opposition: opposition.sort(byTime),
    transit: transit.sort(byTime),
    pastTransit: pastTransit.sort(byTime),
    elongation: greatestElongations(query.start),
    conjunction: calculateLunarConjunctions(query.start),
  };
}
