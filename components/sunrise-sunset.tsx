'use client';
import { useMemo } from 'react';
import { useI18n } from '../lib/i18n/provider';
import {
  calculateDailySunEvents,
  calculateTwilight,
  localDayForTime,
  type ChosenLocationSource,
  type ObserverLocationSource,
  type SkyLocation,
} from '../lib/sky-events';
import ConceptHint from './concept-hint';
import { DetailToggle } from './detail-toggle';
import ObserverLocation from './observer-location';
import { compassPoints } from '../lib/lunar-phase';

export default function SunriseSunset({
  time,
  location,
  locationSource,
  onLocationChange,
}: {
  time: number;
  location: SkyLocation;
  locationSource: ObserverLocationSource;
  onLocationChange: (
    location: SkyLocation,
    source: ChosenLocationSource,
  ) => void;
}) {
  const { t, locale } = useI18n();
  const day = localDayForTime(time, location.utcOffset);
  const result = useMemo(
    () =>
      locationSource === 'pending'
        ? null
        : calculateDailySunEvents({ ...location, day }),
    [day, location, locationSource],
  );
  const twilight = useMemo(
    () =>
      locationSource === 'pending'
        ? null
        : calculateTwilight({ ...location, day }),
    [day, location, locationSource],
  );
  const format = (ms: number | null) =>
    ms == null
      ? t('当天无此事件')
      : new Intl.DateTimeFormat(locale, {
          timeStyle: 'short',
          hourCycle: 'h23',
          timeZone: 'UTC',
        }).format(ms + location.utcOffset * 3600000);
  const bearing = (azimuth: number | null) =>
    azimuth === null
      ? null
      : `${t(compassPoints[Math.round(azimuth / 45) % 8])} · ${Math.round(azimuth) % 360}°`;
  return (
    <section className="daily-sun" aria-label={t('当日日出日落')}>
      <div className="daily-sun-heading">
        <span className="concept-heading">
          {t('日出 / 日落')}
          <ConceptHint
            label={[
              t('按太阳上缘和标准大气折射计算'),
              t(
                '方位角从真北顺时针计；按理想地平线估算。地形、建筑、天气和大气会影响实际观测。不要直视太阳或用无防护光学设备指向太阳。',
              ),
            ].join(' · ')}
          />
        </span>
        <small>
          {day} · {t('当地时间')}
        </small>
      </div>
      {result ? (
        <>
          <div className="facts daily-sun-facts">
            <div>
              <span>{t('日出')}</span>
              <strong>{format(result.rise)}</strong>
              {bearing(result.riseAzimuth) && (
                <small>{bearing(result.riseAzimuth)}</small>
              )}
            </div>
            <div>
              <span>{t('日落')}</span>
              <strong>{format(result.set)}</strong>
              {bearing(result.setAzimuth) && (
                <small>{bearing(result.setAzimuth)}</small>
              )}
            </div>
          </div>
          {result.daylight !== '按太阳上缘和标准大气折射计算' && (
            <p className="little-note">{t(result.daylight)}。</p>
          )}
          {twilight && (
            <details className="daily-twilight">
              <DetailToggle
                label={t('今晚的暮光')}
                hint={t(
                  '太阳中心几何高度；当地固定 UTC 时差。日期随时刻显示。地形、天气与月光未计入。',
                )}
              />
              {twilight.status === 'normal' ? (
                <>
                  <div className="facts daily-sun-facts">
                    {twilight.phases.map((phase) => (
                      <div key={phase.altitude}>
                        <span>
                          {t(
                            phase.altitude === -6
                              ? '民用暮光'
                              : phase.altitude === -12
                                ? '航海暮光'
                                : '天文暮光',
                          )}{' '}
                          (−{Math.abs(phase.altitude)}°)
                        </span>
                        <strong>
                          {t('晚暮结束')}：
                          {phase.dusk === null
                            ? t('未达到此高度')
                            : `${localDayForTime(phase.dusk, location.utcOffset)} ${format(phase.dusk)}`}
                        </strong>
                        <strong>
                          {t('晨曙开始')}：
                          {phase.dawn === null
                            ? t('未达到此高度')
                            : `${localDayForTime(phase.dawn, location.utcOffset)} ${format(phase.dawn)}`}
                        </strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="little-note">
                  {t(
                    twilight.status === 'polarDay'
                      ? '极昼：今晚没有日落'
                      : twilight.status === 'polarNight'
                        ? '极夜：当天太阳不升'
                        : '该夜没有完整的日落至日出时段',
                  )}
                </p>
              )}
            </details>
          )}
        </>
      ) : (
        <p className="little-note">{t('正在加载观测点…')}</p>
      )}
      <ObserverLocation
        time={time}
        location={location}
        source={locationSource}
        onChange={onLocationChange}
      />
    </section>
  );
}
