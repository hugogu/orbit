'use client';
import { useCompactLayout } from '@/hooks/use-compact-layout';
import PanelTitle from './panel-title';
import { ChevronDown, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n/provider';
import {
  QUARTER_LIST_SIZE,
  compassPoint,
  earthViewFromMoon,
  lunarApsisComparison,
  lunarMonth,
  monthForTime,
  moonDaylightWindows,
  moonMomentAt,
  moonObservingWindow,
  moonQuarters,
  moonSkyOrientation,
  nearPrincipalPhase,
  rightAscensionLabel,
  shiftMonth,
  type LunarDay,
  type LunarMonth,
  type MoonMoment,
  type MoonQuarterEvent,
  type ObservingWindow,
} from '../lib/lunar-phase';
import type { TimeInterval } from '../lib/horizon-intervals';
import { localDayForTime, type SkyLocation } from '../lib/sky-events';
import { observerOffset, utcOffsetLabel } from '../lib/observer-time';
import { calendarEntry, calendarLabels } from '../lib/event-calendar';
import { CalendarBatch, CalendarMenu } from './event-calendar';
import ConceptHint from './concept-hint';
import { Dialog, DialogContent, DialogDescription } from './ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import MoonPhaseDisc, { PhaseDisc } from './moon-phase-disc';
import MoonLandmarkView from './moon-landmark-view';

type Tab = 'now' | 'quarters' | 'calendar';
/** The moment and place the open panel answers; the clock keeps running behind it. */
type Anchor = { time: number; place: SkyLocation; month: string };

/**
 * The Moon's phase, its principal phase times and a month of daily readings,
 * opened from the observatory's own controls rather than from the Moon's
 * information panel: the figures are about the sky tonight, not about the body,
 * and one body's panel growing three times taller than every other body's is
 * not where a reader looks for them.
 */
export default function LunarPanel({
  open,
  onOpenChange,
  time,
  location,
  onSeek,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  time: number;
  location: SkyLocation;
  onSeek: (time: number) => void;
}) {
  const { t, locale } = useI18n();
  const compact = useCompactLayout();
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [count, setCount] = useState(QUARTER_LIST_SIZE);
  const [tab, setTab] = useState<Tab>('now');
  // The list is a snapshot of the moment the panel opened: recalculating it
  // against the running clock would rewrite the answer under the reader. It is
  // deferred through a microtask, which is what the compiler lint rule asks of
  // an effect that seeds state.
  useEffect(() => {
    if (!open) return;
    // The flag belongs to this run of the effect rather than to a ref shared
    // across runs: a development double-invoke puts the cleanup between two
    // mounts, and a shared flag that is only ever cleared would discard the
    // second seeding too.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const start = monthForTime(time, observerOffset(time, location));
      setAnchor({ time, place: location, month: start });
      setMonth(start);
      setCount(QUARTER_LIST_SIZE);
    });
    return () => {
      cancelled = true;
    };
    // The opening moment and place are deliberately a snapshot; see above.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const quarters = useMemo<MoonQuarterEvent[]>(() => {
    if (!anchor) return [];
    try {
      return moonQuarters(anchor.time, count);
    } catch {
      return [];
    }
  }, [anchor, count]);
  // The moment's own readout is a few milliseconds of Astronomy Engine, and it
  // answers the anchored moment rather than the running clock, like both lists.
  const moment = useMemo<{
    phase: MoonMoment;
    skyOrientation: ReturnType<typeof moonSkyOrientation>;
    daytime: ReturnType<typeof moonDaylightWindows>;
    earth: ReturnType<typeof earthViewFromMoon>;
    window: ObservingWindow;
  } | null>(() => {
    if (!anchor) return null;
    try {
      const phase = moonMomentAt(anchor.time, anchor.place);
      return {
        daytime: moonDaylightWindows(anchor.time, anchor.place),
        earth: earthViewFromMoon(anchor.time),
        phase,
        skyOrientation: moonSkyOrientation(
          anchor.time,
          anchor.place,
          phase.phaseAngle,
        ),
        window: moonObservingWindow(anchor.time, anchor.place),
      };
    } catch {
      return null;
    }
  }, [anchor]);
  const apsides = useMemo(() => {
    if (!anchor) return null;
    try {
      return lunarApsisComparison(anchor.time);
    } catch {
      return null;
    }
  }, [anchor]);
  const calendar = useMemo<LunarMonth | null>(() => {
    if (!anchor || !month) return null;
    try {
      return lunarMonth({ ...anchor.place, month });
    } catch {
      return null;
    }
  }, [anchor, month]);
  const place = anchor?.place ?? location;
  const offset = place.utcOffset * 3600000;
  const format = (ms: number, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, {
      ...options,
      hourCycle: 'h23',
      timeZone: 'UTC',
    }).format(ms);
  // Every local reading is printed by shifting the instant into the fixed
  // offset and formatting it as UTC. Only the UTC column skips that shift: a
  // bare `format` of local noon is already on another date wherever the offset
  // passes twelve hours, which the observation point is allowed to do.
  const local = (ms: number, options: Intl.DateTimeFormatOptions) =>
    format(ms + offset, options);
  const localStamp = (ms: number) =>
    local(ms, { dateStyle: 'medium', timeStyle: 'short' });
  const utcStamp = (ms: number) =>
    format(ms, { dateStyle: 'medium', timeStyle: 'short' });
  const clock = (ms: number | null) =>
    ms === null ? '—' : local(ms, { timeStyle: 'short' });
  const number = (value: number, digits = 1) =>
    value.toLocaleString(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  const offsetLabel = `${place.utcOffset >= 0 ? '+' : ''}${place.utcOffset}`;
  const today = anchor
    ? localDayForTime(anchor.time, observerOffset(anchor.time, place))
    : '';
  const calendarLocal = (ms: number, options: Intl.DateTimeFormatOptions) =>
    format(ms + observerOffset(ms, place) * 3600000, options);
  const calendarTime = (
    ms: number | null,
    options: Intl.DateTimeFormatOptions = { timeStyle: 'short' },
  ) =>
    ms === null ? (
      '—'
    ) : (
      <time
        dateTime={new Date(ms).toISOString()}
        title={utcOffsetLabel(observerOffset(ms, place))}
      >
        {calendarLocal(ms, options)}
      </time>
    );
  const fact = (label: string, value: string, unit?: string) => (
    <div key={label}>
      <span>{t(label)}</span>
      <strong>
        {value} {unit && <small>{unit}</small>}
      </strong>
    </div>
  );
  const span = (from: number, to: number) =>
    `${clock(from)} \u2013 ${clock(to)}`;
  const datedWindows = (intervals: TimeInterval[]) => (
    <ul>
      {intervals.map(({ start, end }) => (
        <li key={start}>
          <time dateTime={new Date(start).toISOString()}>
            {localStamp(start)}
          </time>
          {' – '}
          <time dateTime={new Date(end).toISOString()}>{localStamp(end)}</time>
          {' ('}
          {utcOffsetLabel(place.utcOffset)}
          {')'}
        </li>
      ))}
    </ul>
  );
  const nowTab = moment && (
    <>
      <div className="lunar-overview">
        <div>
          <MoonLandmarkView
            elongation={moment.phase.elongation}
            phaseAngle={moment.phase.phaseAngle}
            flip={place.latitude < 0}
            skyOrientation={moment.skyOrientation}
          >
            <div className="moon-phase-summary">
              <span>{t('从地球看月球')}</span>
              <strong>{t(moment.phase.phase)}</strong>
              {nearPrincipalPhase(moment.phase.elongation) && (
                <p className="little-note">
                  {t(
                    '主相名称表示精确时刻附近的月相类别；精确时刻见「{{tab}}」。',
                    { tab: t('四相时刻') },
                  )}
                </p>
              )}
              <p>
                {t('照明 {{percent}}% · 月龄 {{age}} 天', {
                  percent: number(moment.phase.illumination * 100),
                  age: number(moment.phase.age),
                })}
              </p>
              <p className="little-note">
                {t('本轮朔望月 {{length}} 天', {
                  length: number(moment.phase.lunation, 2),
                })}
              </p>
            </div>
          </MoonLandmarkView>
          <div className="moon-window">
            <span className="concept-heading">
              {t('今晚观月窗口')}
              <ConceptHint
                label={t(
                  '取当前所在或即将到来的一夜，从日落到次日日出之间月亮位于地平线以上的时段；天文暗夜指太阳低于地平线 18\u00b0 的时间。不考虑地形、建筑和天气。',
                )}
              />
            </span>
            {moment.window.start !== null && moment.window.end !== null ? (
              <>
                <strong>{span(moment.window.start, moment.window.end)}</strong>
                {moment.window.best && (
                  <p>
                    {t(
                      '最高在 {{time}}，高度 {{altitude}}\u00b0（{{direction}}）',
                      {
                        time: clock(moment.window.best.time),
                        altitude: number(moment.window.best.altitude),
                        direction: t(compassPoint(moment.window.best.azimuth)),
                      },
                    )}
                  </p>
                )}
                {moment.window.darkness.map(({ start, end }) => (
                  <p key={start}>
                    {t('天文暗夜 {{span}}', { span: span(start, end) })}
                  </p>
                ))}
              </>
            ) : (
              <strong>{t('今夜无观月窗口')}</strong>
            )}
            {moment.window.note && (
              <p className="little-note">{t(moment.window.note)}</p>
            )}
            <section
              className="lunar-horizon-window"
              aria-labelledby="moonless-window-heading"
            >
              <h3 id="moonless-window-heading" className="concept-heading">
                {t('无月天文暗夜')}
              </h3>
              {moment.window.moonlessDarkness.length ? (
                datedWindows(moment.window.moonlessDarkness)
              ) : (
                <p>
                  {t(
                    moment.window.darkness.length
                      ? '天文暗夜期间，月球始终在地平线上方。'
                      : '这一夜没有天文暗夜。',
                  )}
                </p>
              )}
              <p className="little-note">
                {t(
                  '太阳中心低于 −18°，且月球上缘位于理想地平线下（计入标准折射）。实际黑暗程度和目标可见性还受云层、光污染和地形影响。',
                )}
              </p>
            </section>
            <details className="lunar-horizon-window">
              <summary className="detail-toggle">
                {t('白天月球地平线时段')}
              </summary>
              {moment.daytime.intervals.length ? (
                datedWindows(moment.daytime.intervals)
              ) : (
                <>
                  <p>
                    {local(moment.daytime.start, { dateStyle: 'medium' })}
                    {' ('}
                    {utcOffsetLabel(place.utcOffset)}
                    {')'}
                  </p>
                  <p>
                    {t(
                      moment.daytime.hasDaylight
                        ? '当天白昼期间，月球未升到理想地平线上方。'
                        : '当天太阳始终在理想地平线下方。',
                    )}
                  </p>
                </>
              )}
              {moment.daytime.sunUpAllDay && (
                <p>{t('当天太阳始终在理想地平线上方。')}</p>
              )}
              <p className="little-note">
                {t(
                  '时段内太阳与月球的上缘都在理想地平线上方（计入标准折射）。月相、与太阳的角距、天气及地形都会影响能否看见月球。切勿直视太阳，也不要把双筒望远镜或其他光学仪器对准太阳。',
                )}
              </p>
            </details>
          </div>
        </div>
        <details className="moon-earthshine" open>
          <summary className="detail-toggle">{t('地照与地球相位')}</summary>
          <div className="earth-phase">
            <PhaseDisc
              size={88}
              light={moment.earth.light}
              earth={{ ...moment.earth, label: t('从月球看地球的示意相位') }}
            />
            <div>
              <span>{t('从月球看地球')}</span>
              <strong>
                {t('照明 {{percent}}%', {
                  percent: number(moment.earth.illumination * 100),
                })}
              </strong>
            </div>
          </div>
          <p>
            {t(
              '太阳光经地球反射到月球暗面，再到达观察者；细月牙附近，从月球看地球接近满相，满月附近则接近新相。',
            )}
          </p>
          <p className="little-note">
            {t(
              '示意采用月心与地心视角，忽略地表位置与日月食遮挡；暗面亮度不是实测或可见性预测。月球低于地平线或靠近太阳时，不保证能看到地照；不要用光学仪器直视太阳。',
            )}
          </p>
        </details>
      </div>
      <div className="facts moon-phase-facts">
        {/* Two different angles, each under its own name: the elongation is
            what the phase name and the drawn disc follow, while the phase
            angle is the one measured at the Moon. */}
        {fact('日月黄经差', `${number(moment.phase.elongation)}\u00b0`)}
        {fact('相位角', `${number(moment.phase.phaseAngle)}\u00b0`)}
        {fact(
          '地月距离',
          Math.round(moment.phase.distanceKm).toLocaleString(locale),
          'km',
        )}
        {fact('视直径', `${number(moment.phase.apparentDiameter, 2)}\u2032`)}
        {fact(
          '高度角',
          `${number(moment.phase.altitude)}\u00b0`,
          t(moment.phase.altitude > 0 ? '地平线上方' : '地平线下方'),
        )}
        {fact(
          '方位角',
          `${number(moment.phase.azimuth)}\u00b0`,
          t(compassPoint(moment.phase.azimuth)),
        )}
        {fact('赤经', rightAscensionLabel(moment.phase.ra))}
        {fact('赤纬', `${number(moment.phase.dec)}\u00b0`)}
      </div>
      <details className="moon-earthshine">
        <summary className="detail-toggle">{t('近远地点与满月')}</summary>
        {apsides ? (
          <div className="facts moon-phase-facts">
            {(
              [
                ['近地点', apsides.perigee],
                ['远地点', apsides.apogee],
                ['最近的满月', apsides.fullMoon],
              ] as const
            ).map(([label, event]) => (
              <div key={label}>
                <span>{t(label)}</span>
                <strong>
                  {localStamp(event.time)} (UTC{offsetLabel}) ·{' '}
                  {Math.round(event.distanceKm).toLocaleString(locale)} km
                </strong>
              </div>
            ))}
            <div>
              <span>{t('满月与近地点相隔')}</span>
              <strong>
                {t('相隔 {{days}} 天', {
                  days: number(apsides.separationDays, 2),
                })}
              </strong>
            </div>
          </div>
        ) : (
          <p>{t('在支持的日期范围内未找到下一次。')}</p>
        )}
        <p className="little-note">
          {t(
            '均为地心事件；近地点与满月发生在不同时刻。月相与距离由 Astronomy Engine 计算，不能用单一距离阈值判定超级月亮。',
          )}
        </p>
      </details>
    </>
  );

  const labels = calendarLabels(t);
  const phaseEntries = quarters.map((event) =>
    calendarEntry('phase', { peak: event.time }, t(event.name), locale, t),
  );
  const quarterTable = (
    <table className="sky-table quarter-table">
      <caption className="sr-only">
        {t('四大月相的精确时刻，当地时间与 UTC 并列。')}
      </caption>
      <thead>
        <tr>
          <th scope="col">{t('月相名称')}</th>
          <th scope="col">
            {t('当地时间')} (UTC{offsetLabel})
          </th>
          <th scope="col">UTC</th>
          <th scope="col">
            <span className="sr-only">{t('查看')}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {quarters.map((event, index) => (
          <tr key={event.time}>
            <th scope="row">
              <span className="quarter-name">
                <MoonPhaseDisc
                  elongation={event.quarter * 90}
                  flip={place.latitude < 0}
                  size={22}
                />
                {t(event.name)}
              </span>
            </th>
            <td>
              <span className="quarter-zone" aria-hidden="true">
                UTC{offsetLabel}
              </span>
              {localStamp(event.time)}
            </td>
            <td>
              <span className="quarter-zone" aria-hidden="true">
                UTC
              </span>
              {utcStamp(event.time)}
            </td>
            <td>
              <div className="quarter-actions">
                <CalendarMenu entry={phaseEntries[index]} labels={labels} />
                <button
                  type="button"
                  className="secondary-action quarter-view"
                  title={t('查看')}
                  aria-label={t('查看{{event}}，{{time}}', {
                    event: t(event.name),
                    time: localStamp(event.time),
                  })}
                  onClick={() => {
                    onSeek(event.time);
                    onOpenChange(false);
                  }}
                >
                  <Eye size={17} aria-hidden="true" />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const ageLabel = t('月龄（天）');
  // The phone disclosure and desktop table use the same labels and readings.
  const readings = [
    [t('月出'), (day: LunarDay) => calendarTime(day.rise)],
    [t('中天'), (day: LunarDay) => calendarTime(day.transit?.time ?? null)],
    [t('月落'), (day: LunarDay) => calendarTime(day.set)],
    [
      t('中天高度'),
      (day: LunarDay) =>
        day.transit
          ? `${number(day.transit.altitude)}° ${t(compassPoint(day.transit.azimuth))}`
          : '—',
    ],
    [
      `${t('地月距离')} (km)`,
      (day: LunarDay) => Math.round(day.distanceKm).toLocaleString(locale),
    ],
    [t('视直径'), (day: LunarDay) => `${number(day.apparentDiameter, 2)}′`],
    [
      t('赤经 / 赤纬'),
      (day: LunarDay) => `${rightAscensionLabel(day.ra)} / ${number(day.dec)}°`,
    ],
  ] as const;

  const dayRow = (day: LunarDay) => {
    const date = (
      <>
        <span className="calendar-day">
          <MoonPhaseDisc
            elongation={day.elongation}
            phaseAngle={day.phaseAngle}
            flip={place.latitude < 0}
            size={20}
          />
          {format(Date.parse(day.day + 'T12:00:00Z'), {
            day: 'numeric',
            weekday: 'short',
          })}
        </span>
        {day.quarter && (
          <span className="sky-event-tag">
            <time
              dateTime={new Date(day.quarter.time).toISOString()}
              title={utcOffsetLabel(observerOffset(day.quarter.time, place))}
            >
              {t('精确时刻 {{time}}', {
                time: calendarLocal(day.quarter.time, { timeStyle: 'short' }),
              })}
            </time>
          </span>
        )}
        {day.eclipse && (
          <span className="sky-event-tag eclipse-tag">
            {t(day.eclipse.kind)}
          </span>
        )}
      </>
    );
    const className = day.day === today ? 'is-today' : undefined;
    const age = number(day.age);
    const illumination = `${number(day.illumination * 100)}%`;
    if (compact) {
      return (
        <details key={day.day} className={className}>
          <summary>
            <span>{date}</span>
            <span>{t(day.phase)}</span>
            <span>
              <span className="sr-only">{t('照明')} </span>
              {illumination}
            </span>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <dl>
            <div>
              <dt>{ageLabel}</dt>
              <dd>{age}</dd>
            </div>
            {readings.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value(day)}</dd>
              </div>
            ))}
          </dl>
        </details>
      );
    }
    return (
      <tr key={day.day} className={className}>
        <th scope="row">{date}</th>
        <td>{t(day.phase)}</td>
        <td>{age}</td>
        <td>{illumination}</td>
        {readings.map(([label, value]) => (
          <td key={label}>{value(day)}</td>
        ))}
      </tr>
    );
  };

  const eclipses = calendar?.days.filter((day) => day.eclipse) ?? [];
  const calendarNav = calendar && (
    <div className="calendar-nav">
      <button
        className="icon-button"
        aria-label={t('上一个月')}
        title={t('上一个月')}
        disabled={!calendar.previous}
        onClick={() => setMonth(shiftMonth(calendar.month, -1))}
      >
        <ChevronLeft size={16} />
      </button>
      {/* The heading names the month key itself, not an instant, so it is
            read from the middle of the month and left unshifted. */}
      <strong>
        {format(Date.parse(`${calendar.month}-15T00:00:00Z`), {
          year: 'numeric',
          month: 'long',
        })}
      </strong>
      <button
        className="icon-button"
        aria-label={t('下一个月')}
        title={t('下一个月')}
        disabled={!calendar.next}
        onClick={() => setMonth(shiftMonth(calendar.month, 1))}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
  const calendarTable = calendar && (
    <>
      {compact ? (
        <section
          className="lunar-days"
          aria-label={t(
            '每日月相、月出月落与月球位置，均为观测地点的当地时间。',
          )}
        >
          {calendar.days.map(dayRow)}
        </section>
      ) : (
        <div className="sky-table-scroll">
          <table className="sky-table calendar-table">
            <caption className="sr-only">
              {t('每日月相、月出月落与月球位置，均为观测地点的当地时间。')}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t('日期')}</th>
                <th scope="col">{t('月相名称')}</th>
                <th scope="col">{ageLabel}</th>
                <th scope="col">{t('照明')}</th>
                {readings.map(([label]) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{calendar.days.map(dayRow)}</tbody>
          </table>
        </div>
      )}
      {eclipses.length > 0 && (
        <div className="sky-results calendar-eclipses">
          {eclipses.map((day) => (
            <article className="sky-event" key={day.day}>
              <div className="sky-event-heading">
                <h3>{t(day.eclipse!.kind)}</h3>
                <span className="sky-event-tag eclipse-tag">
                  {t('本月月食')}
                </span>
              </div>
              <CalendarMenu
                entry={calendarEntry(
                  'lunar',
                  day.eclipse!,
                  t(day.eclipse!.kind),
                  locale,
                  t,
                )}
                labels={labels}
              />
              <strong>
                {calendarTime(day.eclipse!.peak, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </strong>
              <p>{t('食甚时间')}</p>
              {!!day.eclipse!.obscuration && (
                <p>
                  {t('食甚遮掩月面约 {{percent}}%', {
                    percent: (day.eclipse!.obscuration * 100).toFixed(1),
                  })}
                </p>
              )}
              <p>
                {t(
                  '此地点食甚时月亮在{{horizon}}（{{altitude}}°）；其他阶段是否可见需另看月出月落。',
                  {
                    horizon: t(
                      day.eclipse!.altitude > 0 ? '地平线上方' : '地平线下方',
                    ),
                    altitude: day.eclipse!.altitude.toFixed(1),
                  },
                )}
              </p>
            </article>
          ))}
        </div>
      )}
    </>
  );

  const notes = (calendarZone?: string) => (
    <>
      <p className="little-note">
        {calendarZone
          ? t(
              '观测点：{{latitude}}°，{{longitude}}° · {{zone}}（时刻按当地时区规则显示）',
              {
                latitude: place.latitude.toFixed(4),
                longitude: place.longitude.toFixed(4),
                zone: calendarZone,
              },
            )
          : t('观测点：{{latitude}}°，{{longitude}}° · UTC{{offset}}', {
              latitude: place.latitude.toFixed(4),
              longitude: place.longitude.toFixed(4),
              offset: offsetLabel,
            })}
        {t('，可在地球的天体信息中调整。')}
      </p>
      <p className="little-note">
        {t('月相与位置由')}{' '}
        <a
          href="https://github.com/cosinekitty/astronomy"
          target="_blank"
          rel="noreferrer"
        >
          Astronomy Engine
        </a>{' '}
        {t(
          '独立计算。地月距离与视直径为地心值，赤经赤纬、高度角与中天高度为观测点的视位置，不考虑地形、建筑和天气。',
        )}
      </p>
    </>
  );
  // What is true of a table of days is not true of a single moment, so the
  // caveat about local noon and skipped events rides with the calendar alone.
  const calendarNote = (
    <p className="little-note">
      {t(
        '每行的月龄、照明、距离、视直径与赤经赤纬取当地正午的瞬时值；月出、中天与月落是当日事件，月亮每天晚升约 50 分钟，因此某些日期本就没有其中之一，表中留空。',
      )}
    </p>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={t('Close')}
        className="orbit-dialog astronomy-dialog lunar-dialog"
      >
        <PanelTitle onDismiss={() => onOpenChange(false)}>
          {t('月相与观月')}
        </PanelTitle>
        <DialogDescription>
          {anchor
            ? t('以 {{date}} 为准，均为观测地点的当地时间。', {
                date: localStamp(anchor.time),
              })
            : t('正在从当前模拟时间计算月相。')}
        </DialogDescription>
        <Tabs
          value={tab}
          onValueChange={(value) => setTab(String(value) as Tab)}
          className="settings-tabs"
        >
          <div className="lunar-navigation">
            <TabsList
              variant="line"
              className="settings-tabs-list"
              aria-label={t('月相分类')}
            >
              <TabsTrigger value="now">{t('当前月相')}</TabsTrigger>
              <TabsTrigger value="quarters">{t('四相时刻')}</TabsTrigger>
              <TabsTrigger value="calendar">{t('每日月历')}</TabsTrigger>
            </TabsList>
            {tab === 'quarters' && (
              <CalendarBatch
                entries={phaseEntries}
                filename="moon-phases-loaded.ics"
              />
            )}
            {tab === 'calendar' && calendarNav}
          </div>
          <TabsContent value="now" className="settings-tab-panel">
            {nowTab ?? (
              <p className="little-note">{t('正在从当前模拟时间计算月相。')}</p>
            )}
            <p className="little-note">
              {t(
                '月面使用真实月球纹理，按相位角计算球面光照；南半球视图整体旋转 180°。这是亮面左右排列的标准月相视图，未模拟天平动、地平视角的倾斜或月食，暗面地照仅为示意。日月黄经差从朔起算（0° 朔、90° 上弦、180° 望、270° 下弦），决定月相名称；相位角是在月球上看太阳与地球的夹角（望时接近 0°），决定光照。月龄从上一次朔起算，视直径为地心值。',
              )}
            </p>
            {notes()}
          </TabsContent>
          <TabsContent value="quarters" className="settings-tab-panel">
            {quarters.length === 0 ? (
              <p className="little-note">
                {t('在支持的日期范围内未找到下一次。')}
              </p>
            ) : (
              <>
                {quarterTable}
                {quarters.length === count ? (
                  <button
                    className="secondary-action load-more"
                    onClick={() => setCount(count + QUARTER_LIST_SIZE)}
                  >
                    {t('继续加载更多')}
                  </button>
                ) : (
                  <p className="little-note">
                    {t('已列出支持范围内（至 2200 年）的全部月相时刻。')}
                  </p>
                )}
              </>
            )}
            {notes()}
          </TabsContent>
          <TabsContent value="calendar" className="settings-tab-panel">
            {calendarTable ?? (
              <p className="little-note">{t('正在从当前模拟时间计算月相。')}</p>
            )}
            {calendarNote}
            {notes(place.timeZone)}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
