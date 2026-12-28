import {
  Atmosphere,
  Body,
  Equator,
  Horizon,
  KM_PER_AU,
  SearchRiseSet,
  type Observer,
} from 'astronomy-engine';
import { DAY_MS } from './simulation-time';

export type TimeInterval = { start: number; end: number };

export function intersectIntervals(
  first: TimeInterval[],
  second: TimeInterval[],
) {
  return first.flatMap((a) =>
    second.flatMap((b) => {
      const start = Math.max(a.start, b.start);
      const end = Math.min(a.end, b.end);
      return start < end ? [{ start, end }] : [];
    }),
  );
}

export function geometricAltitude(body: Body, time: number, observer: Observer) {
  const date = new Date(time);
  const equator = Equator(body, date, observer, true, true);
  return {
    degrees: Horizon(date, observer, equator.ra, equator.dec).altitude,
    distanceKm: equator.dist * KM_PER_AU,
  };
}

/** Match SearchRiseSet at ground level when a span contains no crossing. */
export function upperLimbIsUp(
  body: Body.Moon | Body.Sun,
  time: number,
  observer: Observer,
) {
  const { degrees, distanceKm } = geometricAltitude(body, time, observer);
  const radiusKm = body === Body.Moon ? 1738.1 : 695700;
  const semidiameter = (Math.asin(radiusKm / distanceKm) * 180) / Math.PI;
  const refraction = (34 / 60) * Atmosphere(observer.height).density;
  return degrees + semidiameter + refraction > 0;
}

/** Partition a span at successive crossings; each crossing sets the new state. */
export function thresholdIntervals(
  { start, end }: TimeInterval,
  search: (direction: 1 | -1, from: Date, days: number) => number | undefined,
  aboveWithoutCrossing: () => boolean,
) {
  const spans: (TimeInterval & { above: boolean })[] = [];
  if (end <= start) return spans;

  const crossing = (direction: 1 | -1, from: number) =>
    search(direction, new Date(from), (end - from) / DAY_MS) ?? Infinity;
  const rise = crossing(1, start);
  const set = crossing(-1, start);
  let edge = Math.min(rise, set);
  let above = Number.isFinite(edge) ? set < rise : aboveWithoutCrossing();
  let cursor = start;
  while (edge < end) {
    if (edge > cursor) spans.push({ start: cursor, end: edge, above });
    cursor = edge;
    above = !above;
    // SearchRiseSet/SearchAltitude resolve roots to 0.1 s and ignore pairs
    // under 1 s apart. Clear the first root before looking for the opposite one.
    edge =
      cursor + 1000 < end ? crossing(above ? -1 : 1, cursor + 1000) : Infinity;
  }
  spans.push({ start: cursor, end, above });
  return spans;
}

export function riseSetIntervals(
  body: Body.Sun | Body.Moon,
  interval: TimeInterval,
  observer: Observer,
) {
  return thresholdIntervals(
    interval,
    (direction, from, days) =>
      SearchRiseSet(body, observer, direction, from, days)?.date.getTime(),
    () => upperLimbIsUp(body, (interval.start + interval.end) / 2, observer),
  );
}
