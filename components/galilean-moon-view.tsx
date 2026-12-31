'use client';

import { useState } from 'react';
import { useI18n } from '../lib/i18n/provider';
import { galileanMoonView } from '../lib/galilean-moon-view';
import { utcLabel } from '../lib/simulation-time';

const markers = {
  io: ['●', '#ffc86d'],
  europa: ['◆', '#86dbed'],
  ganymede: ['▲', '#c4b4ff'],
  callisto: ['■', '#f4a7c7'],
} as const;

const overlapLabels = {
  'in-front': '投影在木星盘面前',
  hidden: '被木星完全遮挡',
  'partly-hidden': '被木星部分遮挡',
} as const;

export default function GalileanMoonView({ time }: { time: number }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [flipHorizontal, setFlipHorizontal] = useState(false);
  const [flipVertical, setFlipVertical] = useState(false);
  const reading = open ? galileanMoonView(time) : null;
  const scale = reading
    ? Math.min(
        5 / reading.radius,
        117 / Math.max(...reading.moons.map(({ east }) => Math.abs(east))),
        42 / Math.max(...reading.moons.map(({ north }) => Math.abs(north))),
      )
    : 1;
  return (
    <details
      className="galilean-moon-view"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{t('从地球看伽利略卫星')}</summary>
      {reading && (
        <div className="galilean-moon-content">
          <time dateTime={new Date(time).toISOString()}>
            {utcLabel(time)} UTC
          </time>
          <svg
            className="galilean-moon-chart"
            viewBox="0 0 320 126"
            aria-hidden="true"
          >
            <path d="M 35 63 H 285 M 160 18 V 108" />
            <circle cx="160" cy="63" r={reading.radius * scale} />
            <text x="20" y="63">
              {t(flipHorizontal ? '西' : '东')}
            </text>
            <text x="300" y="63">
              {t(flipHorizontal ? '东' : '西')}
            </text>
            <text x="160" y="9">
              {t(flipVertical ? '南' : '北')}
            </text>
            <text x="160" y="117">
              {t(flipVertical ? '北' : '南')}
            </text>
            {reading.moons.map(({ key, east, north, overlap }) =>
              overlap === 'hidden' ? null : (
                <text
                  key={key}
                  className="galilean-moon-marker"
                  data-moon={key}
                  x={160 + east * scale * (flipHorizontal ? 1 : -1)}
                  y={63 + north * scale * (flipVertical ? 1 : -1)}
                  fill={markers[key][1]}
                >
                  {markers[key][0]}
                </text>
              ),
            )}
          </svg>
          <div className="galilean-moon-controls">
            <button
              type="button"
              aria-pressed={flipHorizontal}
              onClick={() => setFlipHorizontal(!flipHorizontal)}
            >
              {t('左右翻转')}
            </button>
            <button
              type="button"
              aria-pressed={flipVertical}
              onClick={() => setFlipVertical(!flipVertical)}
            >
              {t('上下翻转')}
            </button>
          </div>
          <p>{t('角距以角秒（″）表示，角距与方向以木星中心为准。')}</p>
          <ul className="galilean-moon-list">
            {reading.moons.map(
              ({ key, label, east, north, separation, overlap }) => (
                <li key={key}>
                  <span aria-hidden="true" style={{ color: markers[key][1] }}>
                    {markers[key][0]}
                  </span>
                  <span>
                    <strong>{t(label)}</strong>
                    {overlap !== 'clear' && (
                      <small>{t(overlapLabels[overlap])}</small>
                    )}
                  </span>
                  <span className="galilean-moon-distance">
                    {separation.toLocaleString(locale, {
                      maximumFractionDigits: 1,
                    })}
                    ″{' · '}
                    {t(east >= 0 ? '东' : '西')}
                    {' / '}
                    {t(north >= 0 ? '北' : '南')}
                  </span>
                </li>
              ),
            )}
          </ul>
          <p>
            {t(
              '这是含光行时的近似地心示意。木星盘面按圆形处理，卫星符号放大。未计算木星阴影、当地能见度或精确事件时刻。不同仪器的成像方向可能不同。',
            )}
          </p>
        </div>
      )}
    </details>
  );
}
