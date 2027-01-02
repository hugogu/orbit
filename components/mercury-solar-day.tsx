'use client';

import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useI18n } from '../lib/i18n/provider';
import {
  mercurySolarDayAt,
  mercuryTwoOrbitTime,
} from '../lib/mercury-solar-day';
import { utcMinuteLabel } from '../lib/simulation-time';

export const mercurySolarDayTitle = '水星自转与太阳日';

export default function MercurySolarDay({
  start,
  time,
  compact,
  onSeek,
  onExit,
}: {
  start: number;
  time: number;
  compact: boolean;
  onSeek: (time: number) => void;
  onExit: () => void;
}) {
  const { t, locale } = useI18n();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // Let the mobile information sheet restore its focus before moving it.
    const frame = requestAnimationFrame(() =>
      heading.current?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  const reading = mercurySolarDayAt(start, time);
  if (!reading) return null;
  const end = mercuryTwoOrbitTime(start);
  const number = (value: number, digits = 2) =>
    (Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value).toLocaleString(locale, {
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
    });
  const guides = [
    { kind: 'reference', angle: 0, label: t('固定恒星参考方向') },
    { kind: 'meridian', angle: reading.meridian, label: t('水星本初子午线') },
    { kind: 'sun', angle: reading.sun, label: t('朝向太阳') },
  ];
  return (
    <section
      className={`mercury-solar-day glass ${compact ? 'mercury-solar-day-compact' : 'info-panel'}`}
      aria-label={t(mercurySolarDayTitle)}
    >
      <header>
        <h2 tabIndex={-1} ref={heading}>
          {t(mercurySolarDayTitle)}
        </h2>
        <button
          type="button"
          className="icon-button"
          aria-label={t('退出')}
          onClick={onExit}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="mercury-solar-day-reading">
        <div className="mercury-solar-day-diagram" aria-hidden="true">
          {guides.map(({ kind, angle }) => (
            <span
              key={kind}
              className={`mercury-ray mercury-ray-${kind}`}
              style={{ rotate: `${-angle}deg` }}
            />
          ))}
        </div>
        <div>
          <ul className="mercury-solar-day-legend">
            {guides.map(({ kind, label }) => (
              <li key={kind}>
                <i className={`mercury-ray-${kind}`} aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
          <p>
            {t('太阳相对经线：{{angle}}°（向东为正）', {
              angle: number(reading.solarLongitude, 1),
            })}
          </p>
        </div>
      </div>
      <dl className="mercury-solar-day-counts">
        <div>
          <dt>{t('经过的地球日')}</dt>
          <dd>{number(reading.days)}</dd>
        </div>
        <div>
          <dt>{t('恒星自转圈数')}</dt>
          <dd>{number(reading.spins)}</dd>
        </div>
        <div>
          <dt>{t('绕日公转圈数')}</dt>
          <dd>{number(reading.orbits)}</dd>
        </div>
      </dl>
      <p>{t('起点 {{time}}', { time: utcMinuteLabel(start) })}</p>
      <div className="mercury-solar-day-actions">
        <button
          type="button"
          className="secondary-action"
          onClick={() => onSeek(start)}
        >
          {t('回到演示起点')}
        </button>
        {end !== null && (
          <button
            type="button"
            className="secondary-action"
            onClick={() => onSeek(end)}
          >
            {t('跳到约两圈公转后')}
          </button>
        )}
      </div>
      {end === null && <p>{t('从此起点向后约两圈公转会超出模拟时间范围。')}</p>}
      <details>
        <summary>{t('为什么一个太阳日这么长？')}</summary>
        <p>
          {t(
            '从水星北极上方看。子午线随水星自转，恒星参考保持固定；太阳方向投影到水星赤道。圈数从打开时刻起算，早于起点时为负。',
          )}
        </p>
        <p>
          {t(
            '水星绕太阳两圈时，相对恒星自转约三圈，太阳便相对同一经线转过约一圈。这就是约 176 个地球日的平均太阳日。偏心轨道会让太阳的视运动快慢变化，甚至短暂反向。此图仅为模拟，切勿用未正确防护的光学设备朝向太阳。',
          )}
        </p>
        <a
          className="source"
          href="https://science.nasa.gov/mercury/facts/"
          target="_blank"
          rel="noreferrer"
        >
          {t('在 NASA 继续探索')}
        </a>
      </details>
    </section>
  );
}
