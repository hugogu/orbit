import test from 'node:test';
import assert from 'node:assert/strict';
import {
  googleCalendarUrl,
  isExportableLunarEclipse,
  lunarCalendar,
  lunarCalendars,
} from '../lib/lunar-calendar';
import { languages, translator } from '../lib/i18n';
import { eventDetailsPath } from '../lib/seo';

void test('lunar calendar emits a stable UTC event and safely folds non-ASCII text', () => {
  const event = {
    kind: '月全食',
    peak: Date.UTC(2027, 0, 1, 0, 15),
    begin: Date.UTC(2026, 11, 31, 23),
    end: Date.UTC(2027, 0, 1, 2),
  };
  for (const locale of Object.keys(languages) as Array<
    keyof typeof languages
  >) {
    const t = translator(locale);
    const title = t('下载月食日历文件');
    const description = `${t('全球半影阶段')} — 月食, test; \\ ${'月'.repeat(50)}`;
    const value = lunarCalendar(
      event,
      title,
      description,
      `https://orbits.observer${eventDetailsPath(locale, 'lunar-eclipse')}`,
    )!;
    assert.match(value, /DTSTART:20261231T230000Z\r\nDTEND:20270101T020000Z/);
    assert.match(value, /UID:lunar-1798762500000@orbits.observer/);
    assert.ok(
      value.includes(
        `URL:https://orbits.observer${eventDetailsPath(locale, 'lunar-eclipse')}`,
      ),
    );
    assert.ok(value.includes('\\, test\\; \\\\'));
    assert.ok(
      value
        .split('\r\n')
        .every((line) => new TextEncoder().encode(line).length <= 75),
    );
  }
  assert.equal(
    lunarCalendar(
      { kind: '月食', peak: 0 },
      'title',
      'body',
      'https://example.com',
    ),
    null,
  );
});

void test('bulk export includes each loaded valid eclipse once and keeps global boundaries', () => {
  const first = {
    kind: '月全食',
    peak: Date.UTC(2027, 0, 1, 0, 15),
    begin: Date.UTC(2026, 11, 31, 23),
    end: Date.UTC(2027, 0, 1, 2),
  };
  const second = {
    kind: '月偏食',
    peak: Date.UTC(2027, 6, 1, 10),
    begin: Date.UTC(2027, 6, 1, 9),
    end: Date.UTC(2027, 6, 1, 11),
  };
  const entries = [
    first,
    first,
    { kind: '月食', peak: Date.UTC(2027, 5, 1) },
    second,
  ].map((event) => ({ event, title: event.kind, description: 'Global' }));
  const output = lunarCalendars(
    entries,
    'https://orbits.observer/en-US/events/lunar-eclipse',
  )!;
  assert.equal(output.match(/BEGIN:VEVENT/g)?.length, 2);
  assert.equal(output.match(/UID:lunar-/g)?.length, 2);
  assert.match(output, /DTSTART:20261231T230000Z/);
  assert.match(output, /DTEND:20270701T110000Z/);
  assert.equal(lunarCalendars([entries[2]], 'https://orbits.observer'), null);
});

void test('Google Calendar link opens an unsaved UTC event template', () => {
  const event = {
    kind: '月全食',
    peak: Date.UTC(2027, 0, 1, 0, 15),
    begin: Date.UTC(2026, 11, 31, 23),
    end: Date.UTC(2027, 0, 1, 2),
  };
  const url = new URL(
    googleCalendarUrl(
      event,
      'Total lunar eclipse',
      'Global phase',
      'https://orbits.observer/en-US/events/lunar-eclipse',
    )!,
  );
  assert.equal(url.origin, 'https://calendar.google.com');
  assert.equal(url.searchParams.get('action'), 'TEMPLATE');
  assert.equal(
    url.searchParams.get('dates'),
    '20261231T230000Z/20270101T020000Z',
  );
  assert.match(url.searchParams.get('details')!, /Global phase/);
  assert.equal(
    googleCalendarUrl(
      { kind: '月食', peak: 0 },
      'x',
      'x',
      'https://orbits.observer',
    ),
    null,
  );
});

void test('calendar text normalizes CRLF and bare CR without breaking properties', () => {
  const event = {
    kind: '月全食',
    begin: Date.UTC(2027, 0, 1, 0),
    peak: Date.UTC(2027, 0, 1, 1),
    end: Date.UTC(2027, 0, 1, 2),
  };
  const output = lunarCalendar(
    event,
    'Lunar\r\neclipse',
    'first\r\nsecond\rthird\nfourth',
    'https://orbits.observer',
  )!;
  assert.match(output, /SUMMARY:Lunar\\neclipse\r\n/);
  assert.match(output, /DESCRIPTION:first\\nsecond\\nthird\\nfourth\r\n/);
  assert.ok(output.split('\r\n').every((line) => !line.includes('\r')));
});

void test('one validity rule gates single, bulk, and Google exports', () => {
  const valid = {
    kind: '月食',
    begin: Date.UTC(2027, 0, 1, 0),
    peak: Date.UTC(2027, 0, 1, 1),
    end: Date.UTC(2027, 0, 1, 2),
  };
  for (const event of [
    { ...valid, begin: NaN },
    { ...valid, end: Infinity },
    { ...valid, peak: NaN },
    { ...valid, begin: valid.end },
    { ...valid, peak: valid.end + 1 },
    { ...valid, begin: 1e17 },
    { ...valid, end: undefined },
  ]) {
    assert.equal(isExportableLunarEclipse(event), false);
    assert.equal(
      lunarCalendar(event, 'x', 'x', 'https://orbits.observer'),
      null,
    );
    assert.equal(
      lunarCalendars(
        [{ event, title: 'x', description: 'x' }],
        'https://orbits.observer',
      ),
      null,
    );
    assert.equal(
      googleCalendarUrl(event, 'x', 'x', 'https://orbits.observer'),
      null,
    );
  }
  assert.equal(isExportableLunarEclipse(valid), true);
});
