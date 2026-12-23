import { isCalendarDate } from '../lib/event-calendar';
import { useI18n } from '../lib/i18n/provider';
import type { SkyEvent } from '../lib/sky-events';

export default function LunarEclipseContacts({
  event,
  format,
  utcOffset,
}: {
  event: SkyEvent;
  format: (ms: number) => string;
  utcOffset: number;
}) {
  const { t } = useI18n();
  const contacts = [
    ['半影食始', event.begin, 'P1'],
    ['月偏食开始', event.umbral?.begin, 'U1'],
    ['月全食开始', event.totality?.begin, 'U2'],
    ['食甚时间', event.peak],
    ['月全食结束', event.totality?.end, 'U3'],
    ['月偏食结束', event.umbral?.end, 'U4'],
    ['半影食终', event.end, 'P4'],
  ] as const;
  return (
    <>
      <p>
        {t('全球月食各阶段的预计时刻（UTC{{offset}}）。', {
          offset: `${utcOffset >= 0 ? '+' : ''}${utcOffset}`,
        })}
      </p>
      <ul className="mb-2 space-y-0.5">
        {contacts.map(([label, instant, contact]) =>
          instant !== undefined && isCalendarDate(instant) ? (
            <li key={label}>
              {t(label)}
              {contact && ` (${contact})`}{' '}
              <time dateTime={new Date(instant).toISOString()}>
                {format(instant)}
              </time>
            </li>
          ) : null,
        )}
      </ul>
    </>
  );
}
