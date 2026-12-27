import { isCalendarDate } from '../lib/event-calendar';
import { useI18n } from '../lib/i18n/provider';
import { utcOffsetLabel } from '../lib/observer-time';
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
      {event.altitude !== undefined && (
        <p>
          {t('全球食甚时当地月心视高度为 {{altitude}}°。', {
            altitude: event.altitude.toFixed(1),
          })}
        </p>
      )}
      {event.moonAboveHorizon && (
        <div className="sky-event-local">
          <p>
            {t('半影食期间月亮在当地地平线上方的时段（{{offset}}）', {
              offset: utcOffsetLabel(utcOffset),
            })}
          </p>
          {event.moonAboveHorizon.length ? (
            <ul className="space-y-0.5">
              {event.moonAboveHorizon.map(({ start, end }) => (
                <li key={start}>
                  <time dateTime={new Date(start).toISOString()}>
                    {format(start)}
                  </time>
                  {' – '}
                  <time dateTime={new Date(end).toISOString()}>
                    {format(end)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t('整个半影食期间，月亮都在当地地平线下方。')}</p>
          )}
          <p className="little-note">
            {t(
              '以标准大气折射下月亮上缘越过理想地平线为准。实际可见性还受天空亮度、天气和遮挡影响，半影变暗可能难以察觉。',
            )}
          </p>
        </div>
      )}
    </>
  );
}
