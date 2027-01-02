'use client';

import { useId } from 'react';
import { useI18n } from '@/lib/i18n/provider';
import {
  galileanExampleTime,
  galileanResonanceAt,
  ganymedeExampleDays,
} from '@/lib/galilean-resonance';
import { DAY_MS, utcMinuteLabel } from '@/lib/simulation-time';

export function GalileanResonanceReading({
  start,
  time,
  onSeek,
}: {
  start: number;
  time: number;
  onSeek: (time: number) => void;
}) {
  const { t, locale } = useI18n();
  const moons = galileanResonanceAt(start, time);
  if (!moons) return null;
  const example = galileanExampleTime(start);
  const signed = (value: number) =>
    value.toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      signDisplay: 'exceptZero',
    });

  return (
    <>
      <p>
        {t(
          '周期约为 1∶2∶4。木卫三绕木星一圈时，木卫二约转两圈，木卫一约转四圈。',
        )}
      </p>
      <div className="galilean-diagram" aria-hidden="true">
        <i className="galilean-jupiter" />
        {moons.map(({ id, angle }, index) => {
          const radius = 19 + 10 * index;
          return (
            <div key={id}>
              <i
                className="galilean-orbit"
                style={{ inset: `${50 - radius}%` }}
              />
              <span
                className="galilean-marker"
                style={{
                  left: `${50 + radius * Math.cos(angle)}%`,
                  top: `${50 - radius * Math.sin(angle)}%`,
                }}
              >
                {index + 1}
              </span>
            </div>
          );
        })}
      </div>
      <p>
        {t(
          '从木星北极上方看。右侧虚线是固定方向，序号由内向外。圆环的大小为示意，点的位置角来自历表。',
        )}
      </p>
      <p>
        {t('起点 {{start}} · 相隔 {{days}} 地球日', {
          start: utcMinuteLabel(start),
          days: signed((time - start) / DAY_MS),
        })}
      </p>
      <ol className="galilean-turns" aria-label={t('从起点累计的近似公转圈数')}>
        {moons.map(({ id, name, turns }) => (
          <li key={id}>
            <span>{t(name)}</span>
            <strong>{signed(turns)}</strong>
          </li>
        ))}
      </ol>
      <div className="galilean-actions">
        <button
          type="button"
          className="secondary-action"
          onClick={() => onSeek(start)}
        >
          {t('返回比较起点')}
        </button>
        <button
          type="button"
          className="secondary-action"
          onClick={() => onSeek(example)}
        >
          {t('从起点跳转 {{days}} 地球日', {
            days: (
              Math.sign(example - start) * ganymedeExampleDays
            ).toLocaleString(locale, {
              signDisplay: 'always',
            }),
          })}
        </button>
      </div>
      <p>
        {t(
          '拉普拉斯共振取决于三颗卫星的平均经度关系。图中展开的位置角只用来数圈，三颗卫星无需同时排成一线。',
        )}
      </p>
      <p>
        {t(
          '邻近卫星的引力帮助维持木卫一轨道的偏心率，木星变化的潮汐力使它内部发热。此图使用 Astronomy Engine 历表，未模拟形变或产热。',
        )}
      </p>
      <a
        className="source"
        href="https://science.nasa.gov/jupiter/moons/io/"
        target="_blank"
        rel="noreferrer"
      >
        {t('在 NASA 继续探索')}
      </a>
    </>
  );
}

export default function GalileanResonance({
  start,
  time,
  onToggle,
  onSeek,
}: {
  start: number | null;
  time: number;
  onToggle: () => void;
  onSeek: (time: number) => void;
}) {
  const { t } = useI18n();
  const readingId = useId();
  return (
    <div className="galilean-resonance">
      <button
        type="button"
        className="secondary-action"
        aria-expanded={start !== null}
        aria-controls={readingId}
        onClick={onToggle}
      >
        {t('探索三颗卫星的周期关系')}
      </button>
      <div id={readingId} hidden={start === null}>
        {start !== null && (
          <GalileanResonanceReading start={start} time={time} onSeek={onSeek} />
        )}
      </div>
    </div>
  );
}
