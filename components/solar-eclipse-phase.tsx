import { useI18n } from '../lib/i18n/provider';
import type { LocalCircumstances } from '../lib/sky-events';

export default function SolarEclipsePhase({
  phase,
  utcOffset,
}: {
  phase: LocalCircumstances['centralPhase'];
  utcOffset: number;
}) {
  const { t, locale } = useI18n();
  if (!phase) return null;

  const timeFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'medium',
    hourCycle: 'h23',
    timeZone: 'UTC',
  });
  const contacts = [
    [phase.kind === 'total' ? '日全食阶段开始' : '日环食阶段开始', phase.begin],
    [phase.kind === 'total' ? '日全食阶段结束' : '日环食阶段结束', phase.end],
  ] as const;
  const seconds = Math.round((phase.end.time - phase.begin.time) / 1000);
  const minutesLabel = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'minute',
  });
  const secondsLabel = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'second',
  });
  const duration =
    seconds >= 60
      ? `${minutesLabel.format(Math.floor(seconds / 60))} ${secondsLabel.format(seconds % 60)}`
      : secondsLabel.format(seconds);
  return (
    <>
      <ul className="mb-2 space-y-0.5">
        {contacts.map(([label, contact]) => (
          <li key={label}>
            {t(label)}{' '}
            <time dateTime={new Date(contact.time).toISOString()}>
              {timeFormat.format(contact.time + utcOffset * 3600000)}
            </time>{' '}
            (
            {t('太阳中心高度 {{altitude}}°', {
              altitude: new Intl.NumberFormat(locale, {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              }).format(contact.altitude),
            })}
            {contact.altitude < 0 && ` · ${t('地平线下方')}`})
          </li>
        ))}
      </ul>
      <p>{t('预计阶段持续 {{duration}}', { duration })}</p>
      <p className="little-note">
        {t(
          '时刻和时长为模型估计，地形和大气条件会影响实际可见情况。切勿仅凭这些时刻决定何时摘下太阳观测护目镜。',
        )}
      </p>
    </>
  );
}
