'use client';
import { useI18n } from '../lib/i18n/provider';
import { venusPhaseAt, venusPhasePath } from '../lib/venus-phase';

export default function VenusPhase({ time }: { time: number }) {
  const { t, locale } = useI18n();
  const phase = venusPhaseAt(time);
  if (!phase) return null;
  const percent = (phase.fraction * 100).toLocaleString(locale, {
    maximumFractionDigits: 1,
  });
  const angle = phase.angle.toLocaleString(locale, {
    maximumFractionDigits: 1,
  });
  return (
    <section className="venus-phase" aria-label={t('从地球看金星盈亏')}>
      <h3>{t('从地球看金星盈亏')}</h3>
      <div className="venus-phase-reading">
        <svg viewBox="0 0 100 100" width="64" height="64" aria-hidden="true">
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="#352422"
            stroke="#b89b8c"
            strokeWidth="1"
          />
          <path d={venusPhasePath(phase.fraction)} fill="#f2d5a5" />
        </svg>
        <div className="facts">
          <div>
            <span>{t('地心受照比例')}</span>
            <strong>{percent}%</strong>
          </div>
          <div>
            <span>{t('金星处相位角')}</span>
            <strong>{angle}°</strong>
          </div>
        </div>
      </div>
      <p className="description">
        {t(
          '金星盘面为方向示意。数值为地心模型结果；当地可见性取决于地平线和太阳位置。切勿用未正确防护的光学设备朝向太阳。',
        )}
      </p>
    </section>
  );
}
