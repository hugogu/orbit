'use client';
import { useState, type ReactNode } from 'react';
import { useI18n } from '../lib/i18n/provider';
import { projectDiscPoint } from '../lib/moon-disc';
import type { moonSkyOrientation } from '../lib/lunar-phase';
import { moonLandmarks } from '../lib/moon-landmarks';
import MoonPhaseDisc from './moon-phase-disc';

export default function MoonLandmarkView({
  elongation,
  phaseAngle,
  flip,
  skyOrientation,
  children,
}: {
  elongation: number;
  phaseAngle: number;
  flip: boolean;
  skyOrientation: ReturnType<typeof moonSkyOrientation>;
  children?: ReactNode;
}) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<(typeof moonLandmarks)[number]>(
    moonLandmarks[0],
  );
  const [localSky, setLocalSky] = useState(false);
  const localDisc = localSky ? skyOrientation.disc : null;
  const rotation = localDisc?.rotation ?? (flip ? 180 : 0);
  return (
    <div className="moon-landmark-view">
      <div className="moon-phase-hero">
        <div
          className="moon-landmark-disc"
          style={{ transform: `rotate(${rotation}deg)` }}
          aria-hidden="true"
        >
          <MoonPhaseDisc
            elongation={elongation}
            phaseAngle={phaseAngle}
            light={localDisc?.light}
            size={96}
          />
          {moonLandmarks.map((landmark) => {
            const point = projectDiscPoint(
              landmark.latitude,
              landmark.longitude,
            );
            return (
              point && (
                <span
                  key={landmark.featureId}
                  className="moon-landmark-marker"
                  data-selected={landmark === selected || undefined}
                  style={{
                    left: `${point.x * 100}%`,
                    top: `${point.y * 100}%`,
                  }}
                />
              )
            );
          })}
        </div>
        {children}
      </div>
      <button
        type="button"
        className="secondary-action moon-orientation-toggle"
        aria-pressed={localSky}
        onClick={() => setLocalSky(!localSky)}
      >
        {t('当地天空方向')}
      </button>
      <div aria-live="polite" aria-atomic="true">
        {localSky && (
          <>
            <p className="little-note">
              {localDisc
                ? t(
                    '顶部指向当地天顶。月面倾斜和亮边按当地天空计算；月相采用地心值，纹理采用固定近月面，未模拟天平动、大气折射或月食阴影。',
                  )
                : t(
                    '月亮接近天顶或天底时难以确定画面的上方，暂显示标准月相图。',
                  )}
            </p>
            {skyOrientation.belowHorizon && (
              <p className="little-note">{t('月亮中心位于几何地平线下。')}</p>
            )}
          </>
        )}
      </div>
      <details className="moon-landmarks">
        <summary className="detail-toggle">{t('月面地貌')}</summary>
        <fieldset className="moon-landmark-options">
          <legend className="sr-only">{t('月面地貌')}</legend>
          {moonLandmarks.map((landmark) => (
            <button
              key={landmark.featureId}
              type="button"
              className="secondary-action"
              aria-pressed={landmark === selected}
              onClick={() => setSelected(landmark)}
            >
              {t(landmark.name)}
            </button>
          ))}
        </fieldset>
        <output className="moon-landmark-description">
          <strong>
            {t(selected.name)} · {t(selected.type)}
          </strong>
          <br />
          {t(selected.description)}
        </output>
        <a
          className="moon-landmark-source"
          href={`https://planetarynames.wr.usgs.gov/Feature/${selected.featureId}`}
          target="_blank"
          rel="noreferrer"
        >
          {t('IAU / USGS 地名与坐标')}
        </a>
        <p className="little-note">
          {t(
            '标记基于固定近月面纹理。地貌可能落在暗面，实际能否辨认还取决于地平线、天气及观测设备。',
          )}
        </p>
      </details>
    </div>
  );
}
