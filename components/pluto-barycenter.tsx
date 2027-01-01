'use client';

import { Fragment, useId, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '../lib/i18n/provider';
import {
  plutoCharonAt,
  plutoCharonChart,
  plutoCharonGm,
} from '../lib/pluto-barycenter';
import { CHARON_MEAN_PERIOD_DAYS } from '../lib/satellite-elements';
import { DAY_MS, J2000_MS } from '../lib/simulation-time';

const diameterKm =
  2.2 * (plutoCharonChart.charon.orbitKm + plutoCharonChart.charon.radiusKm);
const percent = (km: number) => `${(km / diameterKm) * 100}%`;

export function PlutoBarycenter({ time }: { time: number }) {
  const { t, locale } = useI18n();
  const distanceLabelId = useId();
  const [open, setOpen] = useState(false);
  const title = t('冥王星与冥卫一的共同质心');
  const names = { pluto: t('冥王星'), charon: t('冥卫一') };
  const ids = ['pluto', 'charon'] as const;
  const positions = open ? plutoCharonAt((time - J2000_MS) / DAY_MS) : null;

  return (
    <details
      className="pluto-barycenter"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="detail-toggle">{title}</summary>
      {positions && (
        <>
          <div className="barycenter-diagram" aria-hidden="true">
            {ids.map((id) => (
              <Fragment key={id}>
                <span
                  className="barycenter-orbit"
                  style={{ width: percent(2 * plutoCharonChart[id].orbitKm) }}
                />
                <span
                  className={`barycenter-body ${id}`}
                  style={{
                    left: percent(diameterKm / 2 + positions[id].x),
                    top: percent(diameterKm / 2 - positions[id].y),
                    width: percent(2 * plutoCharonChart[id].radiusKm),
                  }}
                />
              </Fragment>
            ))}
            <span className="barycenter-mark">+</span>
          </div>
          <p id={distanceLabelId} className="barycenter-distance">
            {t('距共同质心的距离')}
          </p>
          <dl className="barycenter-legend" aria-labelledby={distanceLabelId}>
            {ids.map((id) => (
              <div key={id}>
                <dt>
                  <span
                    className={`barycenter-swatch ${id}`}
                    aria-hidden="true"
                  />
                  {names[id]}
                </dt>
                <dd>
                  {Math.round(plutoCharonChart[id].orbitKm).toLocaleString(
                    locale,
                  )}{' '}
                  km
                </dd>
              </div>
            ))}
          </dl>
          <p>
            {t(
              '十字标出共同质心，也就是两者的质量中心。冥卫一的质量约为冥王星的 {{mass}}。两者始终位于质心两侧，约每 {{period}} 天绕行一圈。质心位于冥王星表面之外。',
              {
                mass: (
                  plutoCharonGm.charon / plutoCharonGm.pluto
                ).toLocaleString(locale, {
                  style: 'percent',
                  maximumFractionDigits: 1,
                }),
                period: CHARON_MEAN_PERIOD_DAYS.toLocaleString(locale, {
                  maximumFractionDigits: 3,
                }),
              },
            )}
          </p>
          <p>
            {t(
              '沿轨道极轴俯视，圆盘和轨道使用同一比例尺，独立于 3D 场景的大小和距离设置。位置随模拟时钟变化，采用固定平均轨道近似。',
            )}
          </p>
          <a
            className="source"
            href="https://ssd.jpl.nasa.gov/sats/phys_par/sep.html"
            target="_blank"
            rel="noreferrer"
          >
            {t('JPL 卫星物理参数')}
            <ArrowUpRight className="external-arrow" aria-hidden="true" />
          </a>
        </>
      )}
    </details>
  );
}
