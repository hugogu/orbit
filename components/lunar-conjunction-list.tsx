import { useI18n } from '../lib/i18n/provider';
import type { LunarConjunction } from '../lib/lunar-conjunctions';
import { catalogEntry, eventDetailsPath } from '../lib/seo';
import SkyEventRow from './sky-event-row';

export default function LunarConjunctionList({
  events,
  format,
  onView,
  onGuide,
}: {
  events: LunarConjunction[];
  format: (ms: number) => string;
  onView: (ms: number, body: LunarConjunction['body']) => void;
  onGuide: () => void;
}) {
  const { t, locale } = useI18n();
  const degrees = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return (
    <>
      <p className="little-note">
        {t(
          '列出月球与火星、木星、土星各自接下来的两次合相，最晚至 2200 年底。',
        )}
      </p>
      {events.length ? (
        <div className="sky-results">
          {events.map(({ body, peak, separation }) => {
            const title = t('月球与{{name}}合相', {
              name: t(catalogEntry(body)!.data.name),
            });
            const time = format(peak);
            const angle =
              separation > 0 && separation < 0.01
                ? `<${degrees.format(0.01)}`
                : degrees.format(separation);
            return (
              <SkyEventRow
                key={`${body}-${peak}`}
                kind="conjunction"
                title={title}
                peak={peak}
                timeLabel={time}
                context={t('地心角距 {{angle}}°', { angle })}
                viewLabel={t('查看{{event}}，{{time}}', { event: title, time })}
                onView={() => onView(peak, body)}
              >
                <a
                  className="sky-event-guide-link"
                  onClick={onGuide}
                  href={eventDetailsPath(locale, 'conjunction')}
                >
                  {t('天象指南')}
                </a>
              </SkyEventRow>
            );
          })}
        </div>
      ) : (
        <p className="little-note">{t('在支持的日期范围内未找到下一次。')}</p>
      )}
      <p className="little-note">
        {t(
          'Astronomy Engine 按日期真黄道上的地心视黄经相等计算合相。所列角距是该时刻从地心看到的夹角；最小角距和掩星需分别计算。',
        )}
      </p>
      <p className="little-note">
        {t(
          '当地视角会因月球视差而异，实际可见性取决于高度、天光、地形和天气。三维观测台可放大距离和大小，角距请以数值为准。',
        )}{' '}
        {t('太阳仍在地平线上时，绝不要用光学设备搜寻。')}
      </p>
    </>
  );
}
