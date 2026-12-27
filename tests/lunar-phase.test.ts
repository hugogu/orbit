import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  Body,
  Observer,
  SearchHourAngle,
  SearchRiseSet,
} from 'astronomy-engine';
import {
  earthViewFromMoon,
  lunarApsisComparison,
  lunarMonth,
  monthForTime,
  moonDaylightWindows,
  moonMomentAt,
  moonObservingWindow,
  moonQuarters,
  nearPrincipalPhase,
  observingNotes,
  phaseName,
  phaseNames,
  quarterNames,
  shiftMonth,
  validateMonth,
  QUARTER_LIST_SIZE,
} from '../lib/lunar-phase.ts';
import {
  getMessages,
  languages,
  translator,
  type Locale,
} from '../lib/i18n/index.ts';
import { intersectIntervals } from '../lib/horizon-intervals.ts';
import { DAY_MS, MAX_TIME, MIN_TIME } from '../lib/simulation-time.ts';
import { altitude, type SkyLocation } from '../lib/sky-events.ts';

const beijing: SkyLocation = {
  latitude: 39.9042,
  longitude: 116.4074,
  height: 43,
  utcOffset: 8,
};
const fairbanks: SkyLocation = {
  latitude: 64.8378,
  longitude: -147.7164,
  height: 135,
  utcOffset: -9,
};
const iso = (ms: number) => new Date(ms).toISOString();
const quarterTable = readFileSync(
  new URL('../components/lunar-panel.tsx', import.meta.url),
  'utf8',
);
const styles = readFileSync(
  new URL('../app/globals.css', import.meta.url),
  'utf8',
).replace(/\s+/g, ' ');

void test('the lunar dialog does not inherit the sky-event category sidebar', () => {
  const eventPanel = readFileSync(
    new URL('../components/astronomy-panel.tsx', import.meta.url),
    'utf8',
  );
  assert.match(
    eventPanel,
    /className="orbit-dialog astronomy-dialog sky-events-dialog"/,
  );
  assert.match(
    quarterTable,
    /className="orbit-dialog astronomy-dialog lunar-dialog"/,
  );
  assert.match(styles, /\.settings-tabs \{[^}]*flex-direction: column;/);
  assert.match(
    styles,
    /\.sky-events-dialog > \.settings-tabs \{ flex-direction: row;/,
  );
  // Shared dialog geometry must not turn the lunar navigation into a sidebar,
  // including the narrow portrait and short landscape overrides.
  for (const [, selector, declarations] of styles.matchAll(
    /([^{}]+)\{([^{}]*)\}/g,
  )) {
    if (!selector.includes('.astronomy-dialog')) continue;
    if (selector.includes('.settings-tabs-list')) {
      assert.fail(`Sidebar selector leaks into lunar dialog: ${selector}`);
    }
    if (selector.includes('> .settings-tabs')) {
      assert.doesNotMatch(declarations, /flex-direction: row/);
    }
  }
});

void test('the phase-time table wraps all readings on phones and keeps its accessible headers', () => {
  assert.match(quarterTable, /<table className="sky-table quarter-table">/);
  assert.match(quarterTable, /<caption className="sr-only">/);
  assert.match(quarterTable, /<th scope="col">\{t\('月相名称'\)\}<\/th>/);
  assert.match(quarterTable, /<th scope="row">[\s\S]*?quarter-name/);
  assert.match(quarterTable, /localStamp\(event\.time\)/);
  assert.match(quarterTable, /utcStamp\(event\.time\)/);

  const phone = readFileSync(
    new URL('../app/mobile-panels.css', import.meta.url),
    'utf8',
  ).replace(/\s+/g, ' ');
  assert.match(
    phone,
    /\.quarter-table tr \{[^}]*grid-template-columns: minmax\(0, 1fr\) auto/,
  );
  assert.match(
    phone,
    /\.quarter-table :is\(th, ?td\) \{[^}]*white-space: normal/,
  );
  assert.match(
    quarterTable,
    /className="quarter-zone"[^>]*>\s*UTC\{offsetLabel\}/,
  );
  assert.match(quarterTable, /className="quarter-zone"[^>]*>\s*UTC\s*<\/span>/);
});

void test('principal phase actions seek the exact computed instant and retain Moon selection', () => {
  const home = readFileSync(
    new URL('../app/_pages/home-page.tsx', import.meta.url),
    'utf8',
  );
  assert.match(quarterTable, /onSeek\(event\.time\);\s*onOpenChange\(false\)/);
  assert.match(
    home,
    /onSeek=\{\(ms\) => \{\s*seekTime\(ms\);\s*select\('moon-moon'\)/,
  );
  assert.match(
    quarterTable,
    /aria-label=\{t\('查看\{\{event\}\}，\{\{time\}\}'/,
  );
  const events = moonQuarters(Date.parse('2026-11-01T00:00:00Z'));
  assert.ok(events.some(({ time }) => time % 60000 !== 0));
  assert.ok(events.every(({ time }) => time >= MIN_TIME && time <= MAX_TIME));
  assert.equal(moonQuarters(MAX_TIME).length, 0);
});

void test('a phase name never contradicts the illuminated fraction beside it', () => {
  for (const [angle, expected] of [
    [0, true],
    [7.4, true],
    [7.6, false],
    [352.4, false],
    [352.6, true],
    [359.9, true],
  ] as const) {
    assert.equal(nearPrincipalPhase(angle), expected, `${angle}°`);
  }
  // The principal phases keep their names for the days around the instant.
  assert.equal(phaseName(0), '新月');
  assert.equal(phaseName(359.9), '新月');
  assert.equal(phaseName(7.4), '新月');
  assert.equal(phaseName(7.6), '蛾眉月');
  assert.equal(phaseName(90), '上弦月');
  assert.equal(phaseName(180), '满月');
  assert.equal(phaseName(270), '下弦月');
  assert.equal(phaseName(352.4), '残月');
  assert.equal(phaseName(352.6), '新月');
  // A crescent is always less than half lit and a gibbous Moon always more, so
  // a reader never sees "waxing crescent" beside 63%.
  const crescents = new Set(['蛾眉月', '残月']);
  const gibbous = new Set(['盈凸月', '亏凸月']);
  for (let angle = 0; angle < 360; angle += 0.25) {
    const name = phaseName(angle);
    const lit = (1 - Math.cos((angle * Math.PI) / 180)) / 2;
    if (crescents.has(name)) assert.ok(lit < 0.5, `${angle}°: ${lit}`);
    if (gibbous.has(name)) assert.ok(lit > 0.5, `${angle}°: ${lit}`);
  }
  // Every name is reachable, and the wrap is handled from either side.
  const seen = new Set<string>();
  for (let angle = 0; angle < 360; angle += 0.5) seen.add(phaseName(angle));
  assert.deepEqual([...seen].sort(), [...phaseNames].sort());
  assert.equal(phaseName(-10), phaseName(350));
});

void test('the instant readout matches the known new moon of the 2024 total solar eclipse', () => {
  // The eclipse of 8 April 2024 happened at new moon: greatest eclipse 18:17 UTC.
  const newMoon = Date.parse('2024-04-08T18:21:00Z');
  const moment = moonMomentAt(newMoon, beijing);
  assert.ok(
    Math.min(moment.elongation, 360 - moment.elongation) < 0.5,
    `elongation ${moment.elongation}`,
  );
  assert.equal(moment.phase, '新月');
  assert.ok(moment.illumination < 0.001, `illumination ${moment.illumination}`);
  assert.ok(moment.age < 0.05 || moment.age > 29, `age ${moment.age}`);
  // A lunation is never far from the 29.53-day mean.
  assert.ok(
    moment.lunation > 29.2 && moment.lunation < 29.9,
    `lunation ${moment.lunation}`,
  );
  // The Moon's distance and apparent size stay inside the published extremes.
  assert.ok(
    moment.distanceKm > 356_000 && moment.distanceKm < 407_000,
    `distance ${moment.distanceKm}`,
  );
  assert.ok(
    moment.apparentDiameter > 29 && moment.apparentDiameter < 34,
    `diameter ${moment.apparentDiameter}`,
  );
  assert.ok(moment.ra >= 0 && moment.ra < 24);
  assert.ok(Math.abs(moment.dec) < 29);
  assert.ok(moment.azimuth >= 0 && moment.azimuth < 360);
});

void test('illumination, age and the waxing flag follow one lunation end to end', () => {
  const start = Date.parse('2026-01-01T00:00:00Z');
  const quarters = moonQuarters(start, 4);
  const [first, second, third, fourth] = quarters;
  // Four consecutive quarters advance by roughly a week and cycle the names.
  for (const [before, after] of [
    [first, second],
    [second, third],
    [third, fourth],
  ]) {
    const gap = (after.time - before.time) / DAY_MS;
    assert.ok(gap > 5.5 && gap < 9, `gap ${gap}`);
    assert.equal(after.quarter, (before.quarter + 1) % 4);
    assert.equal(after.name, quarterNames[after.quarter]);
  }
  for (const quarter of quarters) {
    const moment = moonMomentAt(quarter.time, beijing);
    const expected = [0, 90, 180, 270][quarter.quarter];
    const offset = Math.abs(((moment.elongation - expected + 540) % 360) - 180);
    assert.ok(
      offset < 0.05,
      `${quarter.name}: elongation ${moment.elongation}`,
    );
    assert.equal(moment.phase, quarter.name);
    // Illumination is the projected fraction of the lit hemisphere.
    const projected = (1 - Math.cos((moment.elongation * Math.PI) / 180)) / 2;
    assert.ok(
      Math.abs(moment.illumination - projected) < 0.01,
      `${quarter.name}: ${moment.illumination} vs ${projected}`,
    );
    assert.equal(moment.waxing, moment.elongation < 180);
  }
  const full = quarters.find((q) => q.quarter === 2)!;
  assert.ok(moonMomentAt(full.time, beijing).illumination > 0.995);
});

void test('the quarter series stays ordered and stops at the end of the supported range', () => {
  const events = moonQuarters(Date.parse('2026-09-20T00:00:00Z'));
  assert.equal(events.length, QUARTER_LIST_SIZE);
  for (let index = 1; index < events.length; index++)
    assert.ok(events[index].time > events[index - 1].time);
  assert.ok(events[0].time > Date.parse('2026-09-20T00:00:00Z'));
  // Three lunations is a little under 89 days.
  const span = (events.at(-1)!.time - events[0].time) / DAY_MS;
  assert.ok(span > 78 && span < 84, `span ${span}`);
  assert.equal(moonQuarters(MAX_TIME - DAY_MS, QUARTER_LIST_SIZE).length, 0);
  assert.throws(() => moonQuarters(MIN_TIME - DAY_MS));
});

void test('the observing window is the Moon above the horizon inside the coming night', () => {
  // A waxing gibbous evening: the Moon is already up when the Sun sets.
  const window = moonObservingWindow(
    Date.parse('2026-09-20T09:00:00Z'),
    beijing,
  );
  assert.equal(window.note, '');
  assert.ok(window.start !== null && window.end !== null);
  assert.ok(window.nightStart < window.nightEnd);
  assert.ok(window.start! >= window.nightStart);
  assert.ok(window.end! <= window.nightEnd);
  // Astronomical darkness sits inside the night it belongs to.
  assert.equal(window.darkness.length, 1);
  const [dark] = window.darkness;
  assert.ok(dark.start > window.nightStart);
  assert.ok(dark.end < window.nightEnd);
  assert.ok(dark.start < dark.end);
  // The Moon really is up across the window and down outside the night.
  const observer = new Observer(
    beijing.latitude,
    beijing.longitude,
    beijing.height,
  );
  assert.ok(window.best !== null);
  assert.ok(
    window.best!.time >= window.start! && window.best!.time <= window.end!,
  );
  assert.ok(
    window.best!.altitude > 0,
    `best altitude ${window.best!.altitude}`,
  );
  // Nothing inside the window stands higher than the moment reported as best.
  for (let step = 0; step <= 12; step++) {
    const sample = window.start! + ((window.end! - window.start!) * step) / 12;
    assert.ok(
      altitude(Body.Moon, sample, observer) <= window.best!.altitude + 0.01,
      `sample ${iso(sample)}`,
    );
  }
  assert.equal(window.phase, moonMomentAt(window.best!.time, beijing).phase);
  assert.ok(window.illumination > 0 && window.illumination <= 1);
  // The night it answers is the one that opens at the sunset around that moment.
  const sunset = SearchRiseSet(
    Body.Sun,
    observer,
    -1,
    new Date(Date.parse('2026-09-20T09:00:00Z')),
    2,
  )!;
  assert.equal(iso(window.nightStart), iso(sunset.date.getTime()));
});

void test('a moon already risen by its upper limb is visible at Mumbai dusk', () => {
  const mumbai = {
    latitude: 19.076,
    longitude: 72.8777,
    height: 14,
    utcOffset: 5.5,
  };
  const window = moonObservingWindow(
    Date.parse('2026-10-26T03:14:00Z'), // 08:44 IST
    mumbai,
  );
  const observer = new Observer(
    mumbai.latitude,
    mumbai.longitude,
    mumbai.height,
  );
  const previousRise = SearchRiseSet(
    Body.Moon,
    observer,
    1,
    new Date(window.nightStart),
    -1,
  );
  assert.ok(previousRise);
  assert.ok(previousRise.date.getTime() < window.nightStart);
  assert.ok(altitude(Body.Moon, window.nightStart, observer) < 0);
  assert.equal(window.start, window.nightStart);
  assert.ok(window.end !== null && window.end > window.start!);
  assert.ok(window.best !== null && window.best.altitude > 0);
  assert.notEqual(window.note, observingNotes.belowHorizon);
});

void test('a night already under way is the one answered, not the following one', () => {
  const evening = Date.parse('2026-09-20T14:00:00Z'); // 22:00 local, after sunset
  const window = moonObservingWindow(evening, beijing);
  assert.ok(window.nightStart < evening && window.nightEnd > evening);
});

void test('polar day and polar night are reported rather than invented', () => {
  // Midsummer above the Arctic Circle: the Sun does not set.
  const midsummer = moonObservingWindow(Date.parse('2026-06-21T12:00:00Z'), {
    ...fairbanks,
    latitude: 71.29,
    longitude: -156.79,
  });
  assert.equal(midsummer.note, observingNotes.polarDay);
  assert.equal(midsummer.start, null);
  assert.equal(midsummer.best, null);
  // Midwinter at the same place: the Sun does not rise.
  const midwinter = moonObservingWindow(Date.parse('2026-12-21T12:00:00Z'), {
    ...fairbanks,
    latitude: 71.29,
    longitude: -156.79,
  });
  assert.equal(midwinter.note, observingNotes.polarNight);
  assert.equal((midwinter.nightEnd - midwinter.nightStart) / DAY_MS, 1);
});

void test('daytime Moon overlap matches New York moonrise and sunset', () => {
  const place = {
    latitude: 40.7128,
    longitude: -74.006,
    height: 0,
    utcOffset: -4,
  };
  const time = Date.parse('2026-09-18T16:00:00Z');
  const window = moonDaylightWindows(time, place);
  assert.equal(window.start, Date.parse('2026-09-18T04:00:00Z'));
  assert.equal(window.hasDaylight, true);
  assert.equal(window.sunUpAllDay, false);
  assert.equal(window.intervals.length, 1);
  const [daytime] = window.intervals;
  // US Naval Observatory, 2026-09-18, 40.7128° N, 74.006° W, UTC−04:00.
  assert.ok(
    Math.abs(daytime.start - Date.parse('2026-09-18T14:32:00-04:00')) < 60_000,
  );
  assert.ok(
    Math.abs(daytime.end - Date.parse('2026-09-18T19:00:00-04:00')) < 60_000,
  );
  assert.deepEqual(
    moonDaylightWindows(window.start + DAY_MS - 1, place),
    window,
  );
  assert.equal(
    moonDaylightWindows(window.start + DAY_MS, place).start,
    window.start + DAY_MS,
  );
  assert.equal(
    moonDaylightWindows(time, { ...place, utcOffset: 5.75 }).start,
    Date.parse('2026-09-17T18:15:00Z'),
  );
});

void test('daytime Moon windows follow both high-latitude crossings', () => {
  const place = { latitude: 70, longitude: 0, height: 0, utcOffset: 0 };
  const day = new Date('2026-09-28T00:00:00Z');
  const { intervals } = moonDaylightWindows(day.getTime(), place);
  const observer = new Observer(place.latitude, place.longitude, place.height);
  assert.equal(intervals.length, 2);
  const [morning, evening] = intervals;
  for (const [actual, body, direction] of [
    [morning.start, Body.Sun, 1],
    [morning.end, Body.Moon, -1],
    [evening.start, Body.Moon, 1],
    [evening.end, Body.Sun, -1],
  ] as const) {
    const expected = SearchRiseSet(body, observer, direction, day, 1);
    assert.ok(expected);
    assert.ok(Math.abs(actual - expected.date.getTime()) < 1000);
  }
  assert.ok(morning.end < evening.start);
  assert.deepEqual(
    intersectIntervals(
      [{ start: morning.start, end: morning.end }],
      [{ start: morning.end, end: evening.end }],
    ),
    [],
  );
});

void test('daytime Moon windows handle polar light, dark and missing crossings', () => {
  const place = { latitude: 89, longitude: 0, height: 0, utcOffset: 0 };
  const on = (day: string) => moonDaylightWindows(Date.parse(day), place);

  const setOnly = on('2026-06-21T12:00:00Z');
  assert.equal(setOnly.sunUpAllDay, true);
  assert.equal(setOnly.intervals.length, 1);
  assert.equal(setOnly.intervals[0].start, setOnly.start);
  assert.ok(setOnly.intervals[0].end < setOnly.start + DAY_MS);

  const continuous = on('2026-06-15T12:00:00Z');
  assert.deepEqual(continuous.intervals, [
    { start: continuous.start, end: continuous.start + DAY_MS },
  ]);

  const moonDown = on('2026-06-29T12:00:00Z');
  assert.equal(moonDown.hasDaylight, true);
  assert.deepEqual(moonDown.intervals, []);

  const sunDown = on('2026-12-21T12:00:00Z');
  assert.equal(sunDown.hasDaylight, false);
  assert.deepEqual(sunDown.intervals, []);
});

void test('daytime Moon labels and solar safety are available in every locale', () => {
  const keys = [
    '白天月球地平线时段',
    '当天白昼期间，月球未升到理想地平线上方。',
    '当天太阳始终在理想地平线下方。',
    '当天太阳始终在理想地平线上方。',
    '时段内太阳与月球的上缘都在理想地平线上方（计入标准折射）。月相、与太阳的角距、天气及地形都会影响能否看见月球。切勿直视太阳，也不要把双筒望远镜或其他光学仪器对准太阳。',
  ];
  for (const locale of Object.keys(languages) as Locale[]) {
    const messages = getMessages(locale);
    for (const key of keys) {
      assert.ok(Object.hasOwn(messages, key), locale);
      assert.ok(quarterTable.includes(key));
    }
  }
});

void test('moonless darkness spans local midnight from moonset to astronomical dawn', () => {
  const newYork = {
    latitude: 40.7128,
    longitude: -74.006,
    height: 0,
    utcOffset: -4,
  };
  const time = Date.parse('2026-09-18T16:00:00Z');
  const window = moonObservingWindow(time, newYork);
  assert.equal(window.moonlessDarkness.length, 1);
  const [dark] = window.darkness;
  const [moonless] = window.moonlessDarkness;
  // Timeanddate's New York tables, September 18–19, 2026 (EDT).
  assert.ok(
    Math.abs(dark.start - Date.parse('2026-09-18T20:32:00-04:00')) < 60_000,
  );
  assert.ok(
    Math.abs(moonless.start - Date.parse('2026-09-18T23:10:00-04:00')) < 60_000,
  );
  assert.ok(
    Math.abs(moonless.end - Date.parse('2026-09-19T05:08:00-04:00')) < 60_000,
  );
  assert.equal(moonless.end, dark.end);
  assert.deepEqual(
    moonObservingWindow(Date.parse('2026-09-19T05:00:00Z'), newYork)
      .moonlessDarkness,
    window.moonlessDarkness,
  );
});

void test('a high-latitude moonrise and moonset split astronomical darkness', () => {
  const place = { latitude: 80, longitude: 0, height: 0, utcOffset: 0 };
  const time = Date.parse('2026-01-09T12:00:00Z');
  const window = moonObservingWindow(time, place);
  const observer = new Observer(place.latitude, place.longitude, place.height);
  const [dark] = window.darkness;
  assert.equal(window.moonlessDarkness.length, 2);
  const [beforeRise, afterSet] = window.moonlessDarkness;
  assert.equal(beforeRise.start, dark.start);
  assert.equal(afterSet.end, dark.end);
  const rise = SearchRiseSet(Body.Moon, observer, 1, new Date(time), 1)!;
  const set = SearchRiseSet(Body.Moon, observer, -1, new Date(time), 1)!;
  assert.ok(Math.abs(beforeRise.end - rise.date.getTime()) < 1000);
  assert.ok(Math.abs(afterSet.start - set.date.getTime()) < 1000);
  assert.ok(afterSet.start - beforeRise.end > 3 * 3600000);
});

void test('a moonrise near astronomical dawn does not produce a false second window', () => {
  const window = moonObservingWindow(Date.parse('2026-02-08T12:00:00Z'), {
    latitude: 68,
    longitude: 0,
    height: 0,
    utcOffset: 0,
  });
  assert.equal(window.moonlessDarkness.length, 1);
  const [moonless] = window.moonlessDarkness;
  assert.equal(moonless.end, window.start);
  assert.ok(window.end! > window.darkness[0].end);
});

void test('moonless darkness distinguishes polar day, short summer nights and continuous polar darkness', () => {
  const place = { latitude: 89, longitude: 0, height: 0, utcOffset: 0 };
  const solstice = Date.parse('2026-06-21T12:00:00Z');
  const polarDay = moonObservingWindow(solstice, place);
  assert.equal(polarDay.note, observingNotes.polarDay);
  const shortNight = moonObservingWindow(solstice, { ...place, latitude: 59 });
  assert.ok(shortNight.nightEnd > shortNight.nightStart);
  for (const window of [polarDay, shortNight]) {
    assert.deepEqual(window.darkness, []);
    assert.deepEqual(window.moonlessDarkness, []);
  }

  const below = moonObservingWindow(Date.parse('2026-12-09T12:00:00Z'), place);
  assert.deepEqual(below.darkness, [
    { start: below.nightStart, end: below.nightEnd },
  ]);
  assert.deepEqual(below.moonlessDarkness, below.darkness);
  const above = moonObservingWindow(Date.parse('2026-12-21T12:00:00Z'), place);
  assert.deepEqual(above.darkness, [
    { start: above.nightStart, end: above.nightEnd },
  ]);
  assert.deepEqual(above.moonlessDarkness, []);
});

void test('a month of rows carries every field, keeps local days and flags skipped events', () => {
  const month = lunarMonth({ ...beijing, month: '2026-09' });
  assert.equal(month.days.length, 30);
  assert.equal(month.month, '2026-09');
  assert.equal(month.previous, '2026-08');
  assert.equal(month.next, '2026-10');
  month.days.forEach((day, index) => {
    assert.match(day.day, /^2026-09-\d{2}$/);
    assert.equal(day.day.slice(-2), String(index + 1).padStart(2, '0'));
    // Local noon really is noon at the observer's fixed offset.
    assert.equal(
      new Date(day.noon + beijing.utcOffset * 3600000)
        .toISOString()
        .slice(11, 16),
      '12:00',
    );
    assert.ok(day.age >= 0 && day.age < 30, `age ${day.age}`);
    assert.ok(day.illumination >= 0 && day.illumination <= 1);
    assert.equal(day.phase, phaseName(day.elongation));
    assert.ok(day.distanceKm > 356_000 && day.distanceKm < 407_000);
    assert.ok(day.apparentDiameter > 29 && day.apparentDiameter < 34);
    assert.ok(day.ra >= 0 && day.ra < 24 && Math.abs(day.dec) < 29);
    for (const event of [day.rise, day.set])
      if (event !== null) {
        const local = new Date(event + beijing.utcOffset * 3600000)
          .toISOString()
          .slice(0, 10);
        assert.equal(local, day.day);
      }
    if (day.transit) {
      assert.ok(day.transit.azimuth >= 0 && day.transit.azimuth < 360);
      assert.ok(Math.abs(day.transit.altitude) <= 90);
    }
  });
  // The Moon rises about fifty minutes later each day, so within one month it
  // skips a rise and a set; that is the fact the empty cells report.
  assert.ok(month.days.some((day) => day.rise === null));
  assert.ok(month.days.some((day) => day.set === null));
  // Age runs up and resets at the new moon rather than wrapping mid-month.
  const resets = month.days.filter(
    (day, index) => index > 0 && day.age < month.days[index - 1].age,
  );
  assert.equal(resets.length, 1);
});

void test('principal phases and lunar eclipses are marked on the local day they fall on', () => {
  const month = lunarMonth({ ...beijing, month: '2026-09' });
  const marked = month.days.filter((day) => day.quarter);
  assert.ok(marked.length >= 3 && marked.length <= 5);
  for (const day of marked) {
    assert.equal(
      new Date(day.quarter!.time + beijing.utcOffset * 3600000)
        .toISOString()
        .slice(0, 10),
      day.day,
    );
    assert.equal(day.quarter!.name, quarterNames[day.quarter!.quarter]);
  }
  // The next total lunar eclipse after 2026 is 2028-12-31; the pair of 2025
  // eclipses is what a reader checks the marking against.
  const march = lunarMonth({ ...beijing, month: '2025-03' });
  const eclipse = march.days.find((day) => day.eclipse);
  assert.ok(eclipse, 'March 2025 holds a total lunar eclipse');
  assert.equal(eclipse!.day, '2025-03-14');
  assert.equal(eclipse!.eclipse!.kind, '月全食');
  // A total eclipse buries the whole disc in the umbra: obscuration reaches 1.
  assert.equal(eclipse!.eclipse!.obscuration, 1);
  // A month with no lunar eclipse carries no marks at all.
  assert.ok(month.days.every((day) => !day.eclipse));
  // A penumbral eclipse never reaches the umbra, so its obscuration is zero:
  // the calendar must mark the day without printing that as a depth.
  const penumbral = lunarMonth({ ...beijing, month: '2027-02' }).days.find(
    (day) => day.eclipse,
  );
  assert.equal(penumbral!.eclipse!.kind, '月半影食');
  assert.equal(penumbral!.eclipse!.obscuration, 0);
});

void test('local noon lands back on its own row at every offset the field accepts', () => {
  // The date a row prints is drawn by shifting its local noon into the fixed
  // offset. Past twelve hours that instant is already on another UTC date, so
  // the whole supported range has to round-trip, not just the common offsets.
  for (const utcOffset of [14, 12.75, 8, 0, -5.5, -12]) {
    const month = lunarMonth({ ...beijing, utcOffset, month: '2026-09' });
    for (const day of month.days)
      assert.equal(
        new Date(day.noon + utcOffset * 3600000).toISOString().slice(0, 10),
        day.day,
        `UTC${utcOffset} ${day.day}`,
      );
  }
});

const newYork: SkyLocation = {
  latitude: 40.7128,
  longitude: -74.006,
  height: 10,
  utcOffset: -5,
  timeZone: 'America/New_York',
};

void test('New York civil days use 23 and 25 hour search windows at DST transitions', () => {
  const local = new Intl.DateTimeFormat('sv-SE', {
    timeZone: newYork.timeZone,
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const observer = new Observer(
    newYork.latitude,
    newYork.longitude,
    newYork.height,
  );
  for (const [month, day, offset, midnights, noons] of [
    [
      '2027-03',
      '2027-03-14',
      -5,
      ['2027-03-14T05:00Z', '2027-03-15T04:00Z'],
      ['2027-03-13T17:00Z', '2027-03-14T16:00Z', '2027-03-15T16:00Z'],
    ],
    [
      '2027-11',
      '2027-11-07',
      -4,
      ['2027-11-07T04:00Z', '2027-11-08T05:00Z'],
      ['2027-11-06T16:00Z', '2027-11-07T17:00Z', '2027-11-08T17:00Z'],
    ],
  ] as const) {
    const { days } = lunarMonth({ ...newYork, utcOffset: offset, month });
    const index = days.findIndex((row) => row.day === day);
    assert.deepEqual(
      days.slice(index - 1, index + 2).map((row) => row.noon),
      noons.map(Date.parse),
    );

    const [start, end] = midnights.map(Date.parse);
    const row = days[index];
    const reference = [
      SearchRiseSet(
        Body.Moon,
        observer,
        1,
        new Date(start),
        (end - start) / DAY_MS,
      ),
      SearchHourAngle(Body.Moon, observer, 0, new Date(start), 1).time,
      SearchRiseSet(
        Body.Moon,
        observer,
        -1,
        new Date(start),
        (end - start) / DAY_MS,
      ),
    ];
    [row.rise, row.transit?.time, row.set].forEach((actual, index) => {
      const expected = reference[index]?.date.getTime();
      assert.ok(
        actual != null &&
          expected !== undefined &&
          Math.abs(actual - expected) < 1000,
      );
    });
    for (const row of days) {
      for (const event of [
        row.rise,
        row.transit?.time,
        row.set,
        row.quarter?.time,
        row.eclipse?.peak,
      ])
        if (event != null)
          assert.equal(local.format(event).slice(0, 10), row.day);
      assert.equal(local.format(row.noon), row.day + ' 12:00');
    }
  }

  // This moonset precedes the spring clock change, though noon on its row
  // follows the change. The two events must not share an offset.
  const spring = lunarMonth({ ...newYork, month: '2027-03' }).days[13];
  assert.equal(local.format(spring.set!), '2027-03-14 00:13');
  assert.equal(local.format(spring.rise!), '2027-03-14 10:14');
});

void test('a principal phase just after DST midnight is attached to the right date', () => {
  const named = lunarMonth({ ...newYork, month: '2028-03' });
  const fixed = lunarMonth({
    ...newYork,
    timeZone: undefined,
    month: '2028-03',
  });
  const phase = named.days.find((row) => row.day === '2028-03-26')?.quarter;
  assert.ok(phase);
  assert.equal(
    fixed.days.find((row) => row.day === '2028-03-25')?.quarter?.time,
    phase.time,
  );
});

void test('fixed offsets, stable named zones and skipped civil dates retain their semantics', () => {
  const fixed = lunarMonth({ ...beijing, month: '2027-03' });
  assert.deepEqual(
    lunarMonth({
      ...beijing,
      month: '2027-03',
      utcOffset: -5,
      timeZone: 'Asia/Shanghai',
    }),
    fixed,
  );
  const { days } = lunarMonth({
    latitude: -13.83,
    longitude: -171.76,
    height: 0,
    utcOffset: -10,
    timeZone: 'Pacific/Apia',
    month: '2011-12',
  });
  assert.equal(days.length, 30);
  assert.equal(days[28].day, '2011-12-29');
  assert.equal(days[29].day, '2011-12-31');
  assert.equal(days[29].noon - days[28].noon, DAY_MS);
});

void test('the named calendar time zone is explained in every locale', () => {
  const key =
    '观测点：{{latitude}}°，{{longitude}}° · {{zone}}（时刻按当地时区规则显示）';
  for (const locale of Object.keys(languages) as Locale[]) {
    assert.ok(Object.hasOwn(getMessages(locale), key), locale);
    const label = translator(locale)(key, {
      latitude: '40.7128',
      longitude: '−74.0060',
      zone: 'America/New_York',
    });
    assert.match(label, /40\.7128°.*−74\.0060°.*America\/New_York/);
    assert.doesNotMatch(label, /\{\{/);
  }
  assert.ok(quarterTable.includes(key));
});

void test('the observation point moves the local calendar without moving the sky', () => {
  const east = lunarMonth({ ...beijing, month: '2026-09' });
  const west = lunarMonth({
    ...beijing,
    longitude: -74.006,
    latitude: 40.7128,
    utcOffset: -4,
    month: '2026-09',
  });
  // A quarter is one instant; the two places may file it under different days.
  const eastFull = east.days.find((day) => day.quarter?.quarter === 2)!;
  const westFull = west.days.find((day) => day.quarter?.quarter === 2)!;
  assert.equal(eastFull.quarter!.time, westFull.quarter!.time);
  assert.notEqual(eastFull.day, westFull.day);
  // Rise and set are the observer's own, so they differ; the disc is not.
  assert.notEqual(east.days[0].rise, west.days[0].rise);
  assert.ok(
    Math.abs(east.days[0].illumination - west.days[0].illumination) < 0.05,
  );
});

void test('months are validated, stepped and read back from a moment', () => {
  assert.equal(monthForTime(Date.parse('2026-09-20T18:00:00Z'), 8), '2026-09');
  // Late UTC on the last of the month is already the next month locally.
  assert.equal(monthForTime(Date.parse('2026-09-30T18:00:00Z'), 8), '2026-10');
  assert.equal(monthForTime(Date.parse('2026-10-01T02:00:00Z'), -8), '2026-09');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('1700-01', -1), null);
  assert.equal(shiftMonth('2200-12', 1), null);
  assert.equal(lunarMonth({ ...beijing, month: '2200-12' }).next, null);
  assert.equal(lunarMonth({ ...beijing, month: '1700-01' }).previous, null);
  assert.equal(lunarMonth({ ...beijing, month: '2024-02' }).days.length, 29);
  assert.equal(lunarMonth({ ...beijing, month: '2026-02' }).days.length, 28);
  for (const bad of ['2026-1', '2026/09', '1699-12', '2201-01', ''])
    assert.throws(() => validateMonth(bad), `accepted ${bad}`);
  assert.throws(() =>
    lunarMonth({ ...beijing, latitude: 95, month: '2026-09' }),
  );
  assert.throws(() => moonMomentAt(MAX_TIME + DAY_MS, beijing));
});

void test('a high-latitude month still answers, and every value stays finite', () => {
  const month = lunarMonth({ ...fairbanks, month: '2026-12' });
  assert.equal(month.days.length, 31);
  for (const day of month.days) {
    for (const value of [
      day.age,
      day.illumination,
      day.elongation,
      day.distanceKm,
      day.apparentDiameter,
      day.ra,
      day.dec,
    ])
      assert.ok(Number.isFinite(value), `${day.day}: ${value}`);
  }
  const window = moonObservingWindow(
    Date.parse('2026-12-20T06:00:00Z'),
    fairbanks,
  );
  assert.ok(Number.isFinite(window.nightStart));
  assert.ok(window.nightEnd > window.nightStart);
});

void test('the Moon sees a rotating Earth with opposite phases and the correct bright limb', () => {
  const events = moonQuarters(Date.UTC(2026, 11, 1), 4);
  for (const { time, quarter } of events) {
    const view = earthViewFromMoon(time);
    const moon = moonMomentAt(time, beijing);
    assert.ok(Math.abs(view.illumination + moon.illumination - 1) < 0.003);
    assert.ok(Math.abs(Math.hypot(...view.light) - 1) < 1e-10);
    if (quarter === 1) assert.ok(view.light[0] < -0.8);
    if (quarter === 3) assert.ok(view.light[0] > 0.8);
    const later = earthViewFromMoon(time + DAY_MS / 4);
    const westward = (view.longitude - later.longitude + 360) % 360;
    assert.ok(westward > 83 && westward < 90);
  }
});

void test('lunar apsides pair independent geocentric instants with the nearest full moon', () => {
  const comparison = lunarApsisComparison(Date.UTC(2024, 3, 8));
  assert.ok(comparison);
  assert.ok(comparison.perigee.distanceKm < comparison.apogee.distanceKm);
  assert.ok(
    Math.abs(comparison.fullMoon.time - Date.UTC(2024, 2, 25, 7)) < 60 * 60000,
  );
  assert.ok(comparison.separationDays > 0);
  assert.ok(comparison.separationDays < 15);
  assert.equal(
    (lunarApsisComparison(Date.UTC(2199, 11, 20))?.perigee.time ?? Infinity) <=
      MAX_TIME,
    true,
  );
});
