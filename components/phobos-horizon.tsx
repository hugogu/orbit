'use client';

import { useState } from 'react';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { useI18n } from '../lib/i18n/provider';
import {
  marsMoonHorizon,
  marsRadiusKm,
  phobosOrbitSemimajorKm,
} from '../lib/phobos-horizon';
import { MAX_TIME } from '../lib/simulation-time';

type HorizonProps = {
  time: number;
  onStep: (minutes: number) => void;
};

function HorizonReading({ time, onStep }: HorizonProps) {
  const { t, locale } = useI18n();
  const reading = marsMoonHorizon(time);
  if (!reading) return null;
  const { observer, moon, altitude, eastKm, spinRate, orbitRate } = reading;
  const scale = 99 / phobosOrbitSemimajorKm;
  const place = ({ x, y }: { x: number; y: number }) =>
    `translate(${x * scale} ${y * scale}) rotate(${(Math.atan2(y, x) * 180) / Math.PI})`;
  const above = altitude >= 0;
  const side =
    Math.abs(eastKm) < 0.01
      ? '当地子午圈'
      : eastKm < 0
        ? '天空西侧'
        : '天空东侧';
  const number = (value: number, signed = false) =>
    value.toLocaleString(locale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
      signDisplay: signed ? 'exceptZero' : 'auto',
    });

  return (
    <>
      <p className="description">
        {t(
          '两者相对恒星都向东运动。火卫一绕得更快，超过随火星自转的观测点，因此在当地天空西升东落。',
        )}
      </p>
      <svg
        className="phobos-diagram"
        viewBox="-128 -128 256 256"
        aria-hidden="true"
      >
        <circle r="99" fill="none" stroke="#718094" strokeDasharray="2 4" />
        <circle r={marsRadiusKm * scale} fill="#57362e" stroke="#bf826b" />
        <line
          x1={observer.x * scale}
          y1={observer.y * scale}
          x2={moon.x * scale}
          y2={moon.y * scale}
          stroke="#cad4e3"
          strokeOpacity={above ? 0.8 : 0.45}
          strokeDasharray={above ? undefined : '3 4'}
        />
        <g transform={place(observer)}>
          <path d="M 0 -107 V 107" stroke="#91a2bc" strokeDasharray="6 4" />
          <path d="M 0 -5 L 5 0 L 0 5 L -5 0 Z" fill="#ffd195" />
          <path
            d="M 11 12 V -12 l -4 5 m 4 -5 4 5"
            fill="none"
            stroke="#ffd195"
            strokeWidth="1.5"
          />
        </g>
        <g transform={place(moon)} opacity={above ? 1 : 0.65}>
          <circle r="5" fill="#b9ddff" />
          <path
            d="M 10 14 V -14 l -4 5 m 4 -5 4 5"
            fill="none"
            stroke="#b9ddff"
            strokeWidth="1.5"
          />
        </g>
      </svg>
      <ul className="phobos-diagram-key">
        <li>
          <span aria-hidden="true">◆</span> {t('火星赤道观测点')}
        </li>
        <li>
          <span aria-hidden="true">●</span> {t('火卫一')}
        </li>
        <li>
          <span aria-hidden="true">╌</span> {t('地平线')}
        </li>
      </ul>
      <button
        type="button"
        className="secondary-action"
        disabled={time >= MAX_TIME}
        onClick={() => onStep(30)}
      >
        {t('暂停并前进 30 分钟')}
      </button>
      <dl className="phobos-readings">
        <div>
          <dt>{t('高度角')}</dt>
          <dd>
            {number(altitude, true)}° · {t(above ? '地平线上方' : '地平线下方')}{' '}
            · {t(side)}
          </dd>
        </div>
        <div>
          <dt>{t('火星恒星自转')}</dt>
          <dd>{t('{{rate}}°／地球小时', { rate: number(spinRate) })}</dd>
        </div>
        <div>
          <dt>{t('火卫一绕行')}</dt>
          <dd>{t('{{rate}}°／地球小时', { rate: number(orbitRate) })}</dd>
        </div>
        <div>
          <dt>{t('相对地面向东')}</dt>
          <dd>
            {t('{{rate}}°／地球小时', { rate: number(orbitRate - spinRate) })}
          </dd>
        </div>
      </dl>
      <p className="description">
        {t(
          '从火星北极上空俯视，箭头表示相对恒星的转动方向。圆点虚线表示平均轨道距离，直虚线是赤道观测点的理想地平线。角速度以火星北极为轴，地面速率取绕行与自转的差。',
        )}
      </p>
      <p className="description">
        {t(
          '本示例使用平均轨道要素和球形火星。恒星自转日与太阳日不同。火卫一在高纬地区可能一直低于地平线；这些数值仅供演示。',
        )}
      </p>
      <a
        className="source"
        href="https://science.nasa.gov/photojournal/two-moons-and-the-pleiades-from-mars/"
        target="_blank"
        rel="noreferrer"
      >
        {t('NASA：从火星看两颗卫星')}
        <ArrowUpRight className="external-arrow" aria-hidden="true" />
      </a>
    </>
  );
}

export default function PhobosHorizon({ time, onStep }: HorizonProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <details
      className="phobos-horizon"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        <ChevronRight size={16} aria-hidden="true" />
        {t('火卫一为何从西方升起？')}
      </summary>
      {open && <HorizonReading time={time} onStep={onStep} />}
    </details>
  );
}
