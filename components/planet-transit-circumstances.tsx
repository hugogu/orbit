import { useI18n } from '../lib/i18n/provider';
import { utcOffsetLabel } from '../lib/observer-time';
import type { TransitEvent } from '../lib/planet-events';

export default function PlanetTransitCircumstances({
  event,
  format,
  utcOffset,
}: {
  event: TransitEvent;
  format: (ms: number) => string;
  utcOffset: number;
}) {
  const { t } = useI18n();
  const stamp = (time: number) => (
    <time dateTime={new Date(time).toISOString()}>{format(time)}</time>
  );

  return (
    <>
      <p>
        {t('地心凌始')} {stamp(event.begin)}
        <br />
        {t('地心凌终')} {stamp(event.end)}
      </p>
      <p>
        {t('此地凌日中点时太阳中心高度 {{altitude}}°。', {
          altitude: event.altitude.toFixed(1),
        })}
      </p>
      <div className="sky-event-local">
        {event.horizonWindows.length ? (
          <>
            <p>
              {t('当地理想地平线参考时段（{{offset}}）', {
                offset: utcOffsetLabel(utcOffset),
              })}
            </p>
            <ul className="space-y-0.5">
              {event.horizonWindows.map(({ start, end }) => (
                <li key={start}>{stamp(start)} – {stamp(end)}</li>
              ))}
            </ul>
          </>
        ) : (
          <p>{t('凌日期间太阳始终在此地理想地平线下。')}</p>
        )}
      </div>
    </>
  );
}
