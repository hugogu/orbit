import type { SkyEvent } from './sky-events';

const utc = (ms: number) =>
  new Date(ms)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
const escapeText = (value: string) =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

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
  if (
    event.begin === undefined ||
    event.end === undefined ||
    !Number.isFinite(event.begin) ||
    !Number.isFinite(event.end) ||
    !Number.isFinite(event.peak) ||
    event.begin >= event.end ||
    event.peak < event.begin ||
    event.peak > event.end
  )
    return null;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Orbits Observer//Lunar Eclipse//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:lunar-${event.peak}@orbits.observer`,
    `DTSTAMP:${utc(Date.now())}`,
    `DTSTART:${utc(event.begin)}`,
    `DTEND:${utc(event.end)}`,
    `SUMMARY:${escapeText(title)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `URL:${guideUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}
