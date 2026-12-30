import {
  Body,
  Observer,
  SearchRiseSet,
  SearchAltitude,
  SearchGlobalSolarEclipse,
  NextGlobalSolarEclipse,
  SearchLunarEclipse,
  NextLunarEclipse,
  SearchLocalSolarEclipse,
  NextLocalSolarEclipse,
  Equator,
  Horizon,
  type EclipseEvent,
  type LocalSolarEclipseInfo,
} from 'astronomy-engine';
import { riseSetIntervals, type TimeInterval } from './horizon-intervals';
import { DAY_MS, MAX_TIME, MIN_TIME, validTime } from './simulation-time';

export type SkyLocation = {
  latitude: number;
  longitude: number;
  height: number;
  utcOffset: number;
  /** Absent for an explicitly chosen fixed UTC offset. */
  timeZone?: string;
};
// Where the observation point came from: only a chosen one is worth storing,
// and only a resolved one is worth calculating against.
export type ObserverLocationSource =
  | 'pending'
  | 'device'
  | 'manual'
  | 'fallback';
export type ChosenLocationSource = Extract<
  ObserverLocationSource,
  'device' | 'manual'
>;
export type DailySunQuery = SkyLocation & { day: string };
export type DailySunResults = {
  rise: number | null;
  set: number | null;
  riseAzimuth: number | null;
  setAzimuth: number | null;
  daylight: string;
};
export type TwilightResults = {
  sunset: number | null;
  sunrise: number | null;
  phases: { altitude: -6 | -12 | -18; dusk: number | null; dawn: number | null }[];
  status: 'normal' | 'polarDay' | 'polarNight' | 'noSunset' | 'noSunrise';
};

// Use a stable reference point until the user chooses a location in the
// observer settings. Browser geolocation is intentionally opt-in.
export const fallbackSkyLocation: SkyLocation = {
  latitude: 39.9042,
  longitude: 116.4074,
  height: 43,
  utcOffset: 8,
};
// One screen of upcoming events per kind keeps the panel instant to read and
// cheap enough to recalculate whenever the simulation clock is moved.
export const ECLIPSE_LIST_SIZE = 5;
type SolarContact = { time: number; altitude: number };
/** What the observer sees, when this eclipse reaches their own horizon. */
export type LocalCircumstances = {
  kind: string;
  peak: number;
  begin: number;
  end: number;
  altitude: number;
  beginAltitude: number;
  endAltitude: number;
  centralPhase?: {
    kind: 'total' | 'annular';
    begin: SolarContact;
    end: SolarContact;
  };
  horizonPhase: 'afterSunrise' | 'beforeSunset' | 'other';
  obscuration: number;
};
export type SkyEvent = {
  /** The eclipse's global classification. */
  kind: string;
  /** The global peak: for a solar eclipse, the axis' closest approach. */
  peak: number;
  /** A lunar eclipse's penumbral span. */
  begin?: number;
  end?: number;
  /** First and last contact with Earth's umbra, when the Moon enters it. */
  umbral?: { begin: number; end: number };
  /** The span during which the Moon is fully inside Earth's umbra. */
  totality?: { begin: number; end: number };
  /** The Moon's altitude at peak, for a lunar eclipse. */
  altitude?: number;
  /** Parts of a lunar eclipse's penumbral span with the Moon's upper limb up. */
  moonAboveHorizon?: TimeInterval[];
  obscuration?: number;
  local?: LocalCircumstances;
};
export type EclipseQuery = SkyLocation & {
  start: number;
  count?: number;
  /**
   * A follow-up page continues a sequence the reader is already holding, so it
   * skips the hunt for the next locally visible eclipse: the first page either
   * found one or proved there is none, and repeating it would both cost the
   * long walk again and duplicate the entry.
   */
  page?: boolean;
};
export type EclipsePage = {
  events: SkyEvent[];
  /**
   * Where the following page starts, or null once the range is exhausted. It
   * is one tick past the last event listed, because a page includes an eclipse
   * that falls exactly on its start and would otherwise repeat it.
   */
  next: number | null;
};
export type EclipseList = { solar: EclipsePage; lunar: EclipsePage };
/** Eclipse classifications, shared with the lunar almanac's calendar marks. */
export const eclipseKinds: Record<string, string> = {
  total: '全食',
  annular: '环食',
  partial: '偏食',
  penumbral: '半影食',
};
export function validateEclipseQuery(q: EclipseQuery) {
  if (!validTime(q.start)) throw new Error('请选择 1700—2200 年内的有效日期。');
  validateLocation(q);
}
export function validateLocation(q: SkyLocation) {
  for (const [value, min, max] of [
    [q.latitude, -90, 90],
    [q.longitude, -180, 180],
    [q.height, -500, 10000],
    [q.utcOffset, -12, 14],
  ])
    if (!Number.isFinite(value) || value < min || value > max)
      throw new Error('请检查经纬度、海拔和 UTC 时差。');
}
function dailySunMidnight(query: DailySunQuery) {
  validateLocation(query);
  const localDate = query.day;
  const wallMidnight = Date.parse(`${localDate}T00:00:00Z`);
  const midnight = wallMidnight - query.utcOffset * 3600000;
  // A local calendar day can start before or cross past the UTC simulation range.
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(localDate) ||
    !Number.isFinite(wallMidnight) ||
    new Date(wallMidnight).toISOString().slice(0, 10) !== localDate ||
    midnight > MAX_TIME ||
    midnight + DAY_MS <= MIN_TIME
  )
    throw new Error('请选择 1700—2200 年内的有效日期。');
  return midnight;
}
export function localDayForTime(time: number, utcOffset: number) {
  return new Date(time + utcOffset * 3600000).toISOString().slice(0, 10);
}
export function calculateDailySunEvents(q: DailySunQuery): DailySunResults {
  const midnight = dailySunMidnight(q);
  const observer = new Observer(q.latitude, q.longitude, q.height);
  const daily = (direction: 1 | -1) => {
    const t = SearchRiseSet(
      Body.Sun,
      observer,
      direction,
      new Date(midnight),
      1,
    )?.date.getTime();
    return t !== undefined && t >= midnight && t < midnight + DAY_MS ? t : null;
  };
  const rise = daily(1),
    set = daily(-1);
  const azimuth = (ms: number | null) => {
    if (ms === null || Math.abs(q.latitude) === 90) return null;
    const date = new Date(ms);
    const eq = Equator(Body.Sun, date, observer, true, true);
    const angle = Horizon(date, observer, eq.ra, eq.dec, 'normal').azimuth;
    return Number.isFinite(angle) ? (angle + 360) % 360 : null;
  };
  const daylight =
    rise === null && set === null
      ? altitude(Body.Sun, midnight + DAY_MS / 2, observer) > 0
        ? '极昼：全天太阳不落'
        : '极夜：全天太阳不升'
      : rise === null || set === null
        ? '当天仅有一次升落事件'
        : '按太阳上缘和标准大气折射计算';
  return { rise, set, riseAzimuth: azimuth(rise), setAzimuth: azimuth(set), daylight };
}
/** Geometric solar-centre twilight for the evening of a local calendar day. */
export function calculateTwilight(q: DailySunQuery): TwilightResults {
  const midnight = dailySunMidnight(q);
  const observer = new Observer(q.latitude, q.longitude, q.height);
  const sunset = SearchRiseSet(Body.Sun, observer, -1, new Date(midnight), 1)?.date.getTime();
  const empty = (status: TwilightResults['status']): TwilightResults => ({
    sunset: null, sunrise: null, status,
    phases: ([-6, -12, -18] as const).map((altitude) => ({ altitude, dusk: null, dawn: null })),
  });
  if (sunset === undefined || sunset >= midnight + DAY_MS) {
    return empty(altitude(Body.Sun, midnight + DAY_MS / 2, observer) > 0 ? 'polarDay' : 'polarNight');
  }
  const sunrise = SearchRiseSet(Body.Sun, observer, 1, new Date(sunset + 1000), 2)?.date.getTime();
  if (sunrise === undefined || sunrise > MAX_TIME) return { ...empty('noSunrise'), sunset };
  const span = (start: number) => Math.max((sunrise - start) / DAY_MS, 0);
  const phases = ([-6, -12, -18] as const).map((angle) => {
    const dusk = SearchAltitude(Body.Sun, observer, -1, new Date(sunset), span(sunset), angle)?.date.getTime() ?? null;
    const dawn = dusk === null ? null : SearchAltitude(Body.Sun, observer, 1, new Date(dusk + 1000), span(dusk + 1000), angle)?.date.getTime() ?? null;
    return { altitude: angle, dusk, dawn };
  });
  return { sunset, sunrise, phases, status: 'normal' };
}
export function altitude(body: Body, ms: number, observer: Observer) {
  const date = new Date(ms),
    eq = Equator(body, date, observer, true, true);
  return Horizon(date, observer, eq.ra, eq.dec, 'normal').altitude;
}
function localSolarVisible(e: LocalSolarEclipseInfo, observer: Observer) {
  if ([e.partial_begin, e.peak, e.partial_end].some((x) => x.altitude > 0))
    return true;
  const start = e.partial_begin.time.date.getTime(),
    end = e.partial_end.time.date.getTime();
  const rise = SearchRiseSet(
    Body.Sun,
    observer,
    1,
    new Date(start),
    (end - start) / DAY_MS,
  );
  return !!rise && rise.date.getTime() < end;
}
function solarContact(event: EclipseEvent): SolarContact {
  return { time: event.time.date.getTime(), altitude: event.altitude };
}
function localCircumstances(
  e: LocalSolarEclipseInfo,
  observer: Observer,
): LocalCircumstances {
  const begin = e.partial_begin.time.date.getTime();
  const end = e.partial_end.time.date.getTime();
  const rise = SearchRiseSet(
    Body.Sun,
    observer,
    1,
    new Date(begin),
    (end - begin) / DAY_MS,
  );
  const set = SearchRiseSet(
    Body.Sun,
    observer,
    -1,
    new Date(begin),
    (end - begin) / DAY_MS,
  );
  const riseTime = rise?.date.getTime();
  const setTime = set?.date.getTime();
  const peak = e.peak.time.date.getTime();
  const centralPhase: LocalCircumstances['centralPhase'] =
    (e.kind === 'total' || e.kind === 'annular') && e.total_begin && e.total_end
      ? {
          kind: e.kind,
          begin: solarContact(e.total_begin),
          end: solarContact(e.total_end),
        }
      : undefined;
  return {
    kind: '日' + eclipseKinds[e.kind],
    peak,
    begin,
    end,
    altitude: e.peak.altitude,
    beginAltitude: e.partial_begin.altitude,
    endAltitude: e.partial_end.altitude,
    ...(centralPhase && { centralPhase }),
    horizonPhase:
      e.peak.altitude > 0
        ? 'other'
        : riseTime !== undefined && riseTime > peak && riseTime < end
          ? 'afterSunrise'
          : setTime !== undefined && setTime > begin && setTime < peak
            ? 'beforeSunset'
            : 'other',
    obscuration: e.obscuration,
  };
}
// The global and local searches skip different eclipses, so they are walked as
// two ordered series: a global entry is annotated when the local cursor lands on
// the same peak. Half a day of tolerance covers the two searches' own precision
// without ever reaching a neighbouring new moon.
const PEAK_TOLERANCE = DAY_MS / 2;
export function calculateEclipseList(q: EclipseQuery): EclipseList {
  validateEclipseQuery(q);
  const count = q.count ?? ECLIPSE_LIST_SIZE;
  const observer = new Observer(q.latitude, q.longitude, q.height);
  const within = (ms: number) => ms >= q.start && ms <= MAX_TIME;
  let local: LocalSolarEclipseInfo | null = SearchLocalSolarEclipse(
    new Date(q.start),
    observer,
  );
  const nextVisibleLocal = () => {
    while (local && local.peak.time.date.getTime() <= MAX_TIME) {
      if (localSolarVisible(local, observer)) return local;
      local = NextLocalSolarEclipse(local.peak.time, observer);
    }
    local = null;
    return null;
  };
  const solar: SkyEvent[] = [];
  let global = SearchGlobalSolarEclipse(new Date(q.start));
  while (solar.length < count && global.peak.date.getTime() <= MAX_TIME) {
    const peak = global.peak.date.getTime();
    // Each search begins at a new moon, so it can land back on the eclipse the
    // cursor has just passed. That one is stepped over, not read as the end of
    // the series, or every following page would come back empty.
    if (peak >= q.start) {
      // Advance past local eclipses the global series has already left behind.
      while (local && local.peak.time.date.getTime() < peak - PEAK_TOLERANCE)
        local = NextLocalSolarEclipse(local.peak.time, observer);
      const here =
        local &&
        Math.abs(local.peak.time.date.getTime() - peak) < PEAK_TOLERANCE
          ? local
          : null;
      solar.push({
        kind: '日' + eclipseKinds[global.kind],
        peak,
        ...(here && localSolarVisible(here, observer)
          ? { local: localCircumstances(here, observer) }
          : {}),
      });
    }
    global = NextGlobalSolarEclipse(global.peak);
  }
  // The cursor follows the global run alone. An appended visible eclipse sits
  // beyond it, and continuing from there would skip everything in between.
  const solarNext =
    solar.length === count && global.peak.date.getTime() <= MAX_TIME
      ? solar.at(-1)!.peak + 1
      : null;
  // A locally visible eclipse can be decades beyond the listed ones, so it is
  // appended rather than left out; the list stays in chronological order. Its
  // own global entry is looked up directly instead of walking there one new
  // moon at a time.
  if (!q.page && !solar.some((event) => event.local)) {
    const visible = nextVisibleLocal();
    const peak = visible?.peak.time.date.getTime();
    if (visible && peak !== undefined && within(peak)) {
      const counterpart = SearchGlobalSolarEclipse(new Date(peak - DAY_MS));
      solar.push({
        kind: '日' + eclipseKinds[counterpart.kind],
        peak: counterpart.peak.date.getTime(),
        local: localCircumstances(visible, observer),
      });
    }
  }
  const lunar: SkyEvent[] = [];
  let moon = SearchLunarEclipse(new Date(q.start));
  while (lunar.length < count && moon.peak.date.getTime() <= MAX_TIME) {
    const peak = moon.peak.date.getTime();
    if (peak >= q.start) {
      // Astronomy Engine gives each lunar phase as minutes on either side of maximum.
      const span = (minutes: number) => ({
        begin: peak - minutes * 60_000,
        end: peak + minutes * 60_000,
      });
      const penumbral = span(moon.sd_penum);
      const moonAboveHorizon = riseSetIntervals(
        Body.Moon,
        { start: penumbral.begin, end: penumbral.end },
        observer,
      )
        .filter(({ above }) => above)
        .map(({ start, end }) => ({ start, end }));
      lunar.push({
        kind: '月' + eclipseKinds[moon.kind],
        peak,
        ...penumbral,
        umbral: moon.sd_partial > 0 ? span(moon.sd_partial) : undefined,
        totality: moon.sd_total > 0 ? span(moon.sd_total) : undefined,
        altitude: altitude(Body.Moon, peak, observer),
        moonAboveHorizon,
        obscuration: moon.obscuration,
      });
    }
    moon = NextLunarEclipse(moon.peak);
  }
  const lunarNext =
    lunar.length === count && moon.peak.date.getTime() <= MAX_TIME
      ? lunar.at(-1)!.peak + 1
      : null;
  return {
    solar: { events: solar, next: solarNext },
    lunar: { events: lunar, next: lunarNext },
  };
}

/**
 * Join a freshly loaded page onto the list already on screen. The previewed
 * visible eclipse sits ahead of the run, so paging eventually reaches that same
 * eclipse from the other direction; entries closer together than any two real
 * eclipses can be are therefore one, and the earlier copy wins.
 */
export function mergeEvents(current: SkyEvent[], incoming: SkyEvent[]) {
  const all = [...current, ...incoming].sort((a, b) => a.peak - b.peak);
  return all.filter(
    (event, index) =>
      index === 0 || event.peak - all[index - 1].peak > PEAK_TOLERANCE,
  );
}
