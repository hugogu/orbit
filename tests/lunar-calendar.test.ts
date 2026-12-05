import test from 'node:test';
import assert from 'node:assert/strict';
import { lunarCalendar } from '../lib/lunar-calendar';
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
