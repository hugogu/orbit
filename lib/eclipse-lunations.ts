import {
  EclipticGeoMoon,
  SearchGlobalSolarEclipse,
  SearchMoonPhase,
  type AstroTime,
} from 'astronomy-engine';
import { eclipseKinds } from './sky-events';
import { DAY_MS, validTime } from './simulation-time';

export type EclipseLunation =
  | { status: 'found'; time: number; latitude: number; eclipse?: string }
  | { status: 'outside' | 'unavailable' };

function describeNewMoon(phase: AstroTime | null): EclipseLunation {
  if (!phase) return { status: 'unavailable' };
  const time = phase.date.getTime();
  if (!validTime(time)) return { status: 'outside' };

  // The global search starts at a new moon. Give it a day's lead so it
  // considers this lunation, then reject peaks from later lunations.
  const global = SearchGlobalSolarEclipse(new Date(time - DAY_MS));
  const matches = Math.abs(global.peak.date.getTime() - time) <= DAY_MS;
  return {
    status: 'found',
    time,
    latitude: EclipticGeoMoon(phase).lat,
    eclipse: matches ? '日' + eclipseKinds[global.kind] : undefined,
  };
}

/** Compare a planner row's global peak with its new moon and the two adjacent ones. */
export function compareEclipseLunations(globalPeak: number) {
  if (!validTime(globalPeak)) return null;
  const phase = SearchMoonPhase(0, new Date(globalPeak - DAY_MS), 2);
  if (!phase) return null;
  const selected = describeNewMoon(phase);
  if (selected.status === 'found' && !selected.eclipse) return null;

  // Start one day away to exclude the root just found. A lunation takes
  // about 29.5 days, so either adjacent phase fits in this bounded search.
  const time = phase.date.getTime();
  return {
    previous: describeNewMoon(SearchMoonPhase(0, new Date(time - DAY_MS), -31)),
    selected,
    next: describeNewMoon(SearchMoonPhase(0, new Date(time + DAY_MS), 31)),
  };
}
