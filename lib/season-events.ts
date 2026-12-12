import { Seasons } from 'astronomy-engine';
import { MAX_TIME, validTime } from './simulation-time';

export type SeasonEvent = {
  kind: 'march' | 'june' | 'september' | 'december';
  peak: number;
};

/** Next four global equinoxes and solstices, bounded by the simulation clock. */
export function calculateSeasonEvents(start: number): SeasonEvent[] {
  if (!validTime(start)) throw new Error('请选择 1700—2200 年内的有效日期。');
  const events: SeasonEvent[] = [];
  const maxYear = new Date(MAX_TIME).getUTCFullYear();
  for (let year = new Date(start).getUTCFullYear(); year <= maxYear && events.length < 4; year++) {
    const seasons = Seasons(year);
    for (const [kind, instant] of [
      ['march', seasons.mar_equinox],
      ['june', seasons.jun_solstice],
      ['september', seasons.sep_equinox],
      ['december', seasons.dec_solstice],
    ] as const) {
      const peak = instant.date.getTime();
      if (peak >= start && peak <= MAX_TIME) events.push({ kind, peak });
      if (events.length === 4) break;
    }
  }
  return events;
}
