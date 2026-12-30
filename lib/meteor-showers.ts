import { Body, Illumination, MoonPhase } from 'astronomy-engine';
import { topicsByCategory } from './event-guide';
import { phaseName } from './lunar-phase';
import {
  observerOffset,
  observerOffsetSpans,
  type ObserverClock,
} from './observer-time';
import { DAY_MS, MAX_TIME, validTime } from './simulation-time';

const referenceShowers = topicsByCategory('meteor-shower');
const civilYear = (date: number) => new Date(date).getUTCFullYear();

/** UTC midnight encodes the calendar date; it is not an event instant. */
function wallDate(year: number, [month, day]: readonly [number, number]) {
  return Date.UTC(year, month - 1, day);
}

/** One upcoming reference peak per guide, including a peak on today's local date. */
export function upcomingMeteorShowers(start: number, clock: ObserverClock) {
  if (!validTime(start)) return [];
  const localStart = start + observerOffset(start, clock) * 3600000;
  const today = Math.floor(localStart / DAY_MS) * DAY_MS;
  const year = civilYear(today);
  return referenceShowers
    .flatMap((topic) => {
      const season = topic.meteorSeason;
      if (!season) return [];
      const peakYear = wallDate(year, season.peak) < today ? year + 1 : year;
      if (peakYear > civilYear(MAX_TIME)) return [];
      const peakDate = wallDate(peakYear, season.peak);
      const startDate = wallDate(peakYear, season.start);
      const endDate = wallDate(peakYear, season.end);
      return [
        {
          topic,
          peakDate,
          activityStart:
            startDate > peakDate
              ? wallDate(peakYear - 1, season.start)
              : startDate,
          activityEnd:
            endDate < peakDate ? wallDate(peakYear + 1, season.end) : endDate,
        },
      ];
    })
    .sort((a, b) => a.peakDate - b.peakDate);
}

/** At a repeated midnight use its first instant. A skipped midnight has no sample. */
export function referenceNightMoon(peakDate: number, clock: ObserverClock) {
  for (const span of observerOffsetSpans(
    peakDate - DAY_MS,
    peakDate + DAY_MS,
    clock,
  )) {
    const time = peakDate - span.offset * 3600000;
    if (time < span.start || time >= span.end || !validTime(time)) continue;
    const date = new Date(time);
    return {
      time,
      phase: phaseName(MoonPhase(date)),
      illuminated: Illumination(Body.Moon, date).phase_fraction,
    };
  }
  return null;
}
