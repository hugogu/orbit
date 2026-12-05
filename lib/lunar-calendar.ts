import type { SkyEvent } from './sky-events';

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

export type ExportableLunarEvent = SkyEvent & { begin: number; end: number };

export function isCalendarDate(value: number) {
  if (!Number.isFinite(value)) return false;
  const date = new Date(value);
  return (
    Number.isFinite(date.getTime()) &&
    date.getUTCFullYear() >= 0 &&
    date.getUTCFullYear() <= 9999
  );
}

export function isExportableLunarEclipse(
  event: SkyEvent,
): event is ExportableLunarEvent {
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

/** A global lunar event, without observer coordinates or a guessed local visibility window. */
export function lunarCalendar(
  event: SkyEvent,
  title: string,
  description: string,
  guideUrl: string,
) {
  return lunarCalendars([{ event, title, description }], guideUrl);
}

export function lunarCalendars(
  entries: { event: SkyEvent; title: string; description: string }[],
  guideUrl: string,
) {
  const valid = entries.filter(({ event }) => isExportableLunarEclipse(event));
  if (!valid.length) return null;
  const unique = [
    ...new Map(valid.map((entry) => [entry.event.peak, entry])).values(),
  ];
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Orbits Observer//Lunar Eclipse//EN',
    'CALSCALE:GREGORIAN',
    ...unique.flatMap(({ event, title, description }) => [
      'BEGIN:VEVENT',
      `UID:lunar-${event.peak}@orbits.observer`,
      `DTSTAMP:${utc(Date.now())}`,
      `DTSTART:${utc(event.begin!)}`,
      `DTEND:${utc(event.end!)}`,
      `SUMMARY:${escapeText(title)}`,
      `DESCRIPTION:${escapeText(description)}`,
      `URL:${guideUrl}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function googleCalendarUrl(
  event: SkyEvent,
  title: string,
  description: string,
  guideUrl: string,
) {
  if (!isExportableLunarEclipse(event)) return null;
  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', title);
  url.searchParams.set('dates', `${utc(event.begin)}/${utc(event.end)}`);
  url.searchParams.set('details', `${description}\n${guideUrl}`);
  return url.href;
}
