import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calendarEntry,
  calendarFile,
  googleCalendarUrl,
  calendarLabels,
} from '../lib/event-calendar';
import { languages, translator } from '../lib/i18n';
import { eventDetailsPath } from '../lib/seo';
import { calculateEclipseList, fallbackSkyLocation } from '../lib/sky-events';
import { calculatePlanetEvents } from '../lib/planet-events';
import { calculateSeasonEvents } from '../lib/season-events';
import { eventOccurrences } from '../lib/event-occurrences';

const t = translator('en');
const eclipse = {
  peak: Date.UTC(2027, 0, 1, 0, 15),
  begin: Date.UTC(2026, 11, 31, 23),
  end: Date.UTC(2027, 0, 1, 2),
};

void test('lunar calendar keeps its stable UTC identity, escapes text and folds by UTF-8 byte length', () => {
  for (const locale of Object.keys(languages) as Array<
    keyof typeof languages
  >) {
    const translate = translator(locale);
    const entry = calendarEntry(
      'lunar',
      eclipse,
      calendarLabels(translate).download,
      locale,
      translate,
    )!;
    const value = calendarFile([
      {
        ...entry,
        description: `${entry.description} — 月食, test; \\ ${'月'.repeat(50)}`,
      },
    ]);
    assert.match(value, /DTSTART:20261231T230000Z\r\nDTEND:20270101T020000Z/);
    assert.match(value, /UID:lunar-1798762500000@orbits.observer/);
    assert.ok(
      entry.guideUrl.endsWith(eventDetailsPath(locale, 'lunar-eclipse')),
    );
    assert.ok(value.replace(/\r\n /g, '').includes('\\, test\\; \\\\'));
    assert.ok(
      value
        .split('\r\n')
        .every((line) => new TextEncoder().encode(line).length <= 75),
    );
    const url = new URL(googleCalendarUrl(entry));
    assert.equal(url.origin, 'https://calendar.google.com');
    assert.equal(url.searchParams.get('action'), 'TEMPLATE');
    assert.equal(
      url.searchParams.get('dates'),
      '20261231T230000Z/20270101T020000Z',
    );
    assert.ok(url.searchParams.get('details')?.includes(entry.guideUrl));
  }
});

void test('calendar text normalizes mixed line breaks and bulk downloads deduplicate by event identity', () => {
  const first = calendarEntry('lunar', eclipse, 'Lunar\r\neclipse', 'en', t)!;
  const second = calendarEntry(
    'transit',
    { ...eclipse, body: 'venus' },
    'Transit',
    'en',
    t,
  )!;
  const output = calendarFile([
    first,
    { ...first, description: 'first\r\nsecond\rthird\nfourth' },
    second,
  ]);
  assert.equal(output.match(/BEGIN:VEVENT/g)?.length, 2);
  assert.equal(output.match(/UID:lunar-/g)?.length, 1);
  assert.match(output, /SUMMARY:Lunar\\neclipse\r\n/);
  assert.match(output, /DESCRIPTION:first\\nsecond\\nthird\\nfourth\r\n/);
  assert.ok(output.split('\r\n').every((line) => !line.includes('\r')));
});

void test('single, bulk, and Google actions all require valid instants and complete contact spans', () => {
  for (const kind of ['lunar', 'transit'] as const)
    for (const event of [
      { ...eclipse, begin: NaN },
      { ...eclipse, end: Infinity },
      { ...eclipse, peak: NaN },
      { ...eclipse, begin: eclipse.end },
      { ...eclipse, peak: eclipse.end + 1 },
      { ...eclipse, begin: 1e17 },
      { ...eclipse, end: undefined },
      { peak: eclipse.peak },
    ])
      assert.equal(calendarEntry(kind, event, 'title', 'en', t), null);
  for (const kind of ['solar', 'opposition', 'seasons', 'phase'] as const)
    assert.equal(calendarEntry(kind, { peak: NaN }, 'title', 'en', t), null);
});

void test('every calculated planner category and historical transit exports the displayed event in UTC', () => {
  const query = { ...fallbackSkyLocation, start: Date.UTC(2026, 8, 1) };
  const { solar, lunar } = calculateEclipseList(query);
  const { opposition, transit, pastTransit, elongation } = calculatePlanetEvents(query);
  const seasons = calculateSeasonEvents(query.start);
  for (const [kind, events] of [
    ['solar', solar.events],
    ['lunar', lunar.events],
    ['opposition', opposition],
    ['transit', transit],
    ['transit', pastTransit],
    ['elongation', elongation],
    ['seasons', seasons],
    ['phase', [{ peak: eclipse.peak }]],
  ] as const) {
    assert.ok(events.length);
    const entries = events.map((event) =>
      calendarEntry(kind, event, kind, 'en', t)!,
    );
    const ics = calendarFile(entries);
    assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, events.length);
    const interval = kind === 'lunar' || kind === 'transit';
    assert.equal(
      (ics.match(/DTEND:/g) || []).length,
      interval ? events.length : 0,
    );
    for (const [index, event] of events.entries()) {
      const entry = entries[index];
      const [start, end] = new URL(googleCalendarUrl(entry)).searchParams
        .get('dates')!
        .split('/');
      if (interval && 'begin' in event && 'end' in event) {
        assert.equal(entry.start, event.begin);
        assert.equal(entry.end, event.end);
        assert.notEqual(start, end);
      } else {
        assert.equal(entry.start, event.peak);
        assert.equal(start, end);
      }
      assert.ok(ics.includes('DTSTART:' + start));
      assert.ok(!ics.includes(String(query.longitude) + ','));
    }
  }
  const saturn = eventOccurrences[0];
  const entry = calendarEntry('opposition', saturn, 'Saturn', 'en', t)!;
  assert.ok(entry.guideUrl.endsWith('/events/' + saturn.id));
  assert.equal(entry.start, saturn.peak);
});

void test('Earth apsides export individually and together with seasons using their own guide', () => {
  const events = [
    { peak: Date.UTC(2027, 0, 3, 2, 33), title: 'Perihelion' },
    { peak: Date.UTC(2027, 6, 5, 5, 6), title: 'Aphelion' },
  ];
  const entries = events.map(({ peak, title }) =>
    calendarEntry('apsis', { peak }, title, 'en', t)!,
  );
  for (const entry of entries) {
    assert.ok(
      entry.guideUrl.endsWith(eventDetailsPath('en', 'perihelion-aphelion')),
    );
    assert.equal(
      new URL(googleCalendarUrl(entry)).searchParams.get('text'),
      entry.title,
    );
  }
  const season = calendarEntry(
    'seasons',
    { peak: Date.UTC(2027, 2, 21) },
    'Equinox',
    'en',
    t,
  )!;
  const file = calendarFile([...entries, season]);
  assert.equal(file.match(/BEGIN:VEVENT/g)?.length, 3);
  assert.match(file, /DTSTART:20270103T023300Z/);
  assert.match(file, /DTSTART:20270705T050600Z/);
});
