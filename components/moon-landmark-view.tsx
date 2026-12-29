'use client';
import { useState, type ReactNode } from 'react';
import { useI18n } from '../lib/i18n/provider';
import { projectDiscPoint } from '../lib/moon-disc';
import { moonLandmarks } from '../lib/moon-landmarks';
import MoonPhaseDisc from './moon-phase-disc';

export default function MoonLandmarkView({
  elongation,
  phaseAngle,
  flip,
  children,
}: {
  elongation: number;
  phaseAngle: number;
  flip: boolean;
  children?: ReactNode;
}) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<(typeof moonLandmarks)[number]>(
    moonLandmarks[0],
  );
  return (
    <div className="moon-landmark-view">
      <div className="moon-phase-hero">
        <div
          className="moon-landmark-disc"
          style={{ transform: flip ? 'rotate(180deg)' : undefined }}
          aria-hidden="true"
        >
          <MoonPhaseDisc
            elongation={elongation}
            phaseAngle={phaseAngle}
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
            '标记对应标准地心月盘，不含天平动或相对当地地平线的倾斜。地貌可能落在暗面，实际能否辨认还取决于地平线、天气及观测设备。',
          )}
        </p>
      </details>
    </div>
  );
}
