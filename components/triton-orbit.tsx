'use client';

import { useState } from 'react';
import { ArrowRight, ArrowUpRight, CircleDot, CircleX } from 'lucide-react';
import { useI18n } from '../lib/i18n/provider';
import { tritonOrbitAt } from '../lib/triton-orbit';

const moonOrbitRadius = 35;
const spinRadius = 16;

export default function TritonOrbit({ time }: { time: number }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [south, setSouth] = useState(false);
  const view = open ? tritonOrbitAt(time, south) : null;
  const Pole = south ? CircleX : CircleDot;

  return (
    <details
      className="triton-orbit"
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
        if (!event.currentTarget.open) setSouth(false);
      }}
    >
      <summary className="detail-toggle">{t('海卫一为何逆行？')}</summary>
      {view && (
        <>
          <div className="triton-diagram" aria-hidden="true">
            <span
              className="triton-orbit-line"
              style={{
                width: `${2 * moonOrbitRadius}%`,
                height: `${2 * moonOrbitRadius * view.orbitAspect}%`,
                transform: `translate(-50%, -50%) rotate(${view.orbitAngle}rad)`,
              }}
            />
            <span
              className="triton-spin-line"
              style={{ width: `${2 * spinRadius}%` }}
            >
              <Pole />
            </span>
            {(
              [
                ['spin', view.spin, spinRadius],
                ['moon', view.moon, moonOrbitRadius],
              ] as const
            ).map(([name, marker, radius]) => (
              <span
                key={name}
                className={`triton-marker triton-marker-${name}`}
                style={{
                  left: `${50 + marker.x * radius}%`,
                  top: `${50 + marker.y * radius}%`,
                }}
              >
                <ArrowRight
                  style={{
                    transform: `rotate(${marker.angle}rad) translateX(10px)`,
                  }}
                />
              </span>
            ))}
          </div>
          <div className="triton-orbit-controls">
            <p>
              <Pole aria-hidden="true" />
              {south
                ? t('从南极俯视，正自转轴指向图内。')
                : t('从北极俯视，正自转轴指向你。')}
            </p>
            <button
              type="button"
              className="secondary-action"
              aria-pressed={south}
              onClick={() => setSouth(!south)}
            >
              {t('从另一极俯视')}
            </button>
          </div>
          <dl className="triton-orbit-legend">
            <div>
              <dt>{t('内侧箭头：海王星自转')}</dt>
              <dd>{south ? t('顺时针') : t('逆时针')}</dd>
            </div>
            <div>
              <dt>{t('外侧箭头：海卫一绕行')}</dt>
              <dd>{south === view.retrograde ? t('逆时针') : t('顺时针')}</dd>
            </div>
          </dl>
          <p>
            {t(
              '海卫一的轨道极与海王星的正自转轴夹角约为 {{angle}}°。大于 90° 表示两者的运动方向相反，因此海卫一是逆行卫星。从另一极看，两支箭头的顺逆时针方向都会反转。',
              { angle: Math.round(view.inclination).toLocaleString(locale) },
            )}
          </p>
          <p>
            {t(
              '箭头随模拟时钟变化。海卫一采用固定平均轨道近似，图中大小和距离仅作示意。',
            )}
          </p>
          <a
            className="source"
            href="https://science.nasa.gov/neptune/moons/triton/"
            target="_blank"
            rel="noreferrer"
          >
            {t('NASA：海卫一')}
            <ArrowUpRight className="external-arrow" aria-hidden="true" />
          </a>
        </>
      )}
    </details>
  );
}
