import type { Locale, Translate } from './i18n/languages';
import type { PlannerTab } from './planet-events';
import { absoluteSiteUrl, eventDetailsPath } from './seo';
import { occurrenceForPlanetEvent } from './event-occurrences';

type CalendarKind = Exclude<PlannerTab, 'conjunction'> | 'phase' | 'apsis';
type EventTime = {
  peak: number;
  begin?: number;
  end?: number;
  body?: string;
};
export type CalendarEntry = {
  uid: string;
  title: string;
  description: string;
  guideUrl: string;
  start: number;
  end?: number;
  filename: string;
};
const guides = {
  solar: 'solar-eclipse',
  lunar: 'lunar-eclipse',
  opposition: 'opposition',
  transit: 'transit',
  elongation: 'elongation',
  seasons: 'equinox-solstice',
  apsis: 'perihelion-aphelion',
  phase: 'moon-phases',
};

const utc = (ms: number) =>
  new Date(ms)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
const escapeText = (value: string) =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

export function isCalendarDate(value: number) {
  if (!Number.isFinite(value)) return false;
  const date = new Date(value);
  return (
    Number.isFinite(date.getTime()) &&
    date.getUTCFullYear() >= 0 &&
    date.getUTCFullYear() <= 9999
  );
}

function validSpan(
  event: EventTime,
): event is EventTime & { begin: number; end: number } {
  return (
    event.begin !== undefined &&
    event.end !== undefined &&
    isCalendarDate(event.begin) &&
    isCalendarDate(event.end) &&
    isCalendarDate(event.peak) &&
    event.begin < event.end &&
    event.peak >= event.begin &&
    event.peak <= event.end
  );
}

function fold(line: string) {
  const chunks: string[] = [];
  let chunk = '';
  for (const char of line) {
    if (
      new TextEncoder().encode(chunk + char).length > (chunks.length ? 74 : 75)
    ) {
      chunks.push(chunk);
      chunk = '';
    }
    chunk += char;
  }
  chunks.push(chunk);
  return chunks.join('\r\n ');
}

export function calendarLabels(t: Translate) {
  return {
    add: t('添加到日历'),
    google: t('在 Google 日历中添加'),
    share: t('分享或下载日历文件'),
    download: t('下载日历文件'),
  };
}

export type CalendarLabels = ReturnType<typeof calendarLabels>;

/** A local eclipse window describes a different observation. Only use
 * global contacts when the calculation provides both of them. */
export function calendarEntry(
  kind: CalendarKind,
  event: EventTime,
  title: string,
  locale: Locale,
  t: Translate,
): CalendarEntry | null {
  if (!isCalendarDate(event.peak)) return null;
  const peak = new Date(event.peak).toISOString();
  let start = event.peak;
  let end: number | undefined;
  let description: string;
  if (kind === 'lunar' || kind === 'transit') {
    if (!validSpan(event)) return null;
    start = event.begin;
    end = event.end;
    const from = new Date(start).toISOString();
    const to = new Date(end).toISOString();
    description =
      kind === 'lunar'
        ? `${t('全球半影阶段')} ${from} – ${to}\n${t('食甚时间')} ${peak}\n${t('实际可见性取决于当地月亮高度及天气。')}`
        : `${t('凌始')} ${from}\n${t('凌日中心角距最小时刻')} ${peak}\n${t('凌终')} ${to}`;
  } else {
    const label =
      kind === 'solar'
        ? t('全球食甚')
        : kind === 'opposition'
          ? t('冲日时刻')
          : t('全球事件时刻');
    description = `${label} ${peak}`;
  }
  const edition =
    event.body && occurrenceForPlanetEvent(kind, event.body, event.peak);
  const suffix = event.body ? `-${event.body}` : '';
  return {
    uid: `${kind}${suffix}-${event.peak}@orbits.observer`,
    title,
    description,
    guideUrl: absoluteSiteUrl(
      eventDetailsPath(locale, edition ? edition.id : guides[kind]),
    ),
    start,
    end,
    filename: `${guides[kind]}${suffix}-${peak.slice(0, 10)}.ics`,
  };
}

export function calendarFile(entries: CalendarEntry[]) {
  const unique = [
    ...new Map(entries.map((entry) => [entry.uid, entry])).values(),
  ];
  const stamp = utc(Date.now());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Orbits Observer//Sky Events//EN',
    'CALSCALE:GREGORIAN',
    ...unique.flatMap(({ uid, start, end, title, description, guideUrl }) => [
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${utc(start)}`,
      ...(end === undefined ? [] : [`DTEND:${utc(end)}`]),
      `SUMMARY:${escapeText(title)}`,
      `DESCRIPTION:${escapeText(description)}`,
      `URL:${guideUrl}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function googleCalendarUrl(entry: CalendarEntry) {
  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', entry.title);
  url.searchParams.set(
    'dates',
    `${utc(entry.start)}/${utc(entry.end ?? entry.start)}`,
  );
  url.searchParams.set('details', `${entry.description}\n${entry.guideUrl}`);
  return url.href;
}
