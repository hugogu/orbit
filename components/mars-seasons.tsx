'use client';
import { useI18n } from '../lib/i18n/provider';
import { marsSeasonsAt } from '../lib/mars-seasons';

const seasonKeys = {
  spring: '春季',
  summer: '夏季',
  autumn: '秋季',
  winter: '冬季',
} as const;

export default function MarsSeasons({ time }: { time: number }) {
  const { t, locale } = useI18n();
  const reading = marsSeasonsAt(time);
  if (!reading) return null;

  // Keep the displayed angle inside its season, including just before 360°.
  const longitude = (Math.floor(reading.longitude * 10) / 10).toLocaleString(
    locale,
    { minimumFractionDigits: 1, maximumFractionDigits: 1 },
  );
  return (
    <section className="mars-seasons" aria-label={t('火星季节')}>
      <h3>{t('火星季节')}</h3>
      <div className="facts">
        <div>
          <span>{t('北半球')}</span>
          <strong>{t(seasonKeys[reading.north])}</strong>
        </div>
        <div>
          <span>{t('南半球')}</span>
          <strong>{t(seasonKeys[reading.south])}</strong>
        </div>
        <div>
          <span>{t('太阳经度 Ls（约）')}</span>
          <strong>{longitude}°</strong>
        </div>
      </div>
      <p className="description">
        {t(
          '从火星看，太阳经度 Ls 为 0°、90°、180°、270° 时，北半球依次进入春、夏、秋、冬，南半球季节相反。',
        )}
      </p>
      <p className="description">
        {t(
          '火星年约为 687 个地球日。火星在椭圆轨道上运行的速度会变化，因此四季长短不一。这是天文季节参考，无法预报气温、尘暴或极冠变化。',
        )}
      </p>
    </section>
  );
}
