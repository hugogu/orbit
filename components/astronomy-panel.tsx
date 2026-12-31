'use client';
import PanelTitle from './panel-title';
import { useI18n } from '../lib/i18n/provider';
import { useEffect, useRef, useState } from 'react';
import SkyEventRow, { eventIcons } from './sky-event-row';
import LunarEclipseContacts from './lunar-eclipse-contacts';
import PlanetTransitCircumstances from './planet-transit-circumstances';
import SolarEclipsePhase from './solar-eclipse-phase';
import { Dialog, DialogContent, DialogDescription } from './ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import {
  mergeEvents,
  type EclipseList,
  type EclipseQuery,
  type SkyEvent,
  type SkyLocation,
} from '../lib/sky-events';
import {
  type OppositionEvent,
  type PlanetEventList,
  type PlannerTab,
  type TransitEvent,
} from '../lib/planet-events';
import { utcOffsetLabel } from '../lib/observer-time';
import { catalogEntry, eventDetailsPath } from '../lib/seo';
import { occurrenceForPlanetEvent } from '../lib/event-occurrences';
import type { PlanetEventView } from '../lib/planet-event-view';
import type { SeasonEvent } from '../lib/season-events';
import type { SaturnRingCrossing } from '../lib/saturn-ring-crossings';
import type { EarthApsis } from '../lib/earth-apsides';
import {
  calendarEntry,
  calendarLabels,
  isCalendarDate,
} from '../lib/event-calendar';
import {
  CalendarBatch,
  CalendarBatchTarget,
  CalendarMenu,
} from './event-calendar';
// Vite generates the default constructor; it is not an export of the worker source.
// oxlint-disable-next-line import/default
import AstronomyWorker from '../workers/astronomy.worker?worker';

type Kind = 'solar' | 'lunar';
type PlannerList = EclipseList & PlanetEventList & {
  seasons: SeasonEvent[];
  apsides: EarthApsis[];
  ringCrossings: SaturnRingCrossing[];
};
type Loaded = PlanetEventList & {
  /** The moment and place these events answer. */
  query: EclipseQuery;
  solar: SkyEvent[];
  lunar: SkyEvent[];
  seasons: SeasonEvent[];
  apsides: EarthApsis[];
  ringCrossings: SaturnRingCrossing[];
  next: Record<Kind, number | null>;
};
const samePlace = (a: SkyLocation, b: SkyLocation) =>
  a.latitude === b.latitude &&
  a.longitude === b.longitude &&
  a.height === b.height &&
  a.utcOffset === b.utcOffset;
// What is on screen still answers a later moment as long as the clock has not
// reached the first event listed: the next eclipse is months away, so reopening
// the panel after a few simulated days would only recompute the same answer,
// and would throw away however far the reader had paged.
function stillAnswers(
  loaded: Loaded | null,
  start: number,
  place: SkyLocation,
) {
  if (!loaded || !samePlace(loaded.query, place)) return false;
  const first = Math.min(
    loaded.solar[0]?.peak ?? Infinity,
    loaded.lunar[0]?.peak ?? Infinity,
    loaded.opposition[0]?.peak ?? Infinity,
    loaded.transit[0]?.peak ?? Infinity,
    loaded.elongation[0]?.peak ?? Infinity,
    loaded.seasons[0]?.peak ?? Infinity,
    loaded.apsides[0]?.peak ?? Infinity,
    loaded.ringCrossings[0]?.peak ?? Infinity,
  );
  return start >= loaded.query.start && start <= first;
}

export default function AstronomyPanel({
  open,
  onOpenChange,
  tab,
  onTabChange,
  time,
  onEclipse,
  onPlanetEvent,
  onGuide,
  onEarthEvent,
  location,
  referenceSite,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tab: PlannerTab;
  onTabChange: (kind: PlannerTab) => void;
  time: number;
  onEclipse: (ms: number, kind: Kind) => void;
  onPlanetEvent: (
    ms: number,
    body: string,
    kind?: PlanetEventView['kind'],
  ) => void;
  onGuide: () => void;
  onEarthEvent: (ms: number) => void;
  location: SkyLocation;
  referenceSite?: string;
}) {
  const { t, locale } = useI18n();
  const [loaded, setLoaded] = useState<Loaded | null>(null),
    [showPastTransits, setShowPastTransits] = useState(false),
    [busy, setBusy] = useState<'first' | Kind | null>(null),
    [error, setError] = useState('');
  const live = useRef(true),
    // Only the newest request may land: reopening the panel on a new moment
    // must not be overwritten by the answer to the moment before it.
    request = useRef(0);
  useEffect(() => {
    // Set on the way in as well as cleared on the way out. A development
    // double-invoke runs the cleanup between two mounts, and a flag that is
    // only ever cleared would discard every reply from then on.
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  // One question, one answer: each request gets its own worker and releases it
  // as soon as it replies, rather than idling with the ephemeris loaded.
  function ask(query: EclipseQuery, onDone: (list: PlannerList) => void) {
    const ticket = ++request.current;
    const stale = () => !live.current || ticket !== request.current;
    let task: Worker;
    try {
      task = new AstronomyWorker();
    } catch {
      setBusy(null);
      setError('计算模块无法启动，请刷新后重试。');
      return;
    }
    task.onmessage = (
      event: MessageEvent<{ result?: PlannerList; error?: string }>,
    ) => {
      task.terminate();
      if (stale()) return;
      setBusy(null);
      setError(event.data.error ?? '');
      if (event.data.result) onDone(event.data.result);
    };
    task.onerror = () => {
      task.terminate();
      if (stale()) return;
      setBusy(null);
      setError('计算模块加载失败，请刷新后重试。');
    };
    task.postMessage(query);
  }
  useEffect(() => {
    if (!open) return;
    const query: EclipseQuery = { start: time, ...location };
    // The decision is taken here rather than inside a state updater: an updater
    // must stay pure, and React may replay or discard one.
    if (stillAnswers(loaded, query.start, location)) return;
    // Deferred so opening the panel does not cascade a render in this effect.
    queueMicrotask(() => {
      if (!live.current) return;
      setLoaded(null);
      setError('');
      setBusy('first');
      ask(query, (list) =>
        setLoaded({
          query,
          solar: list.solar.events,
          lunar: list.lunar.events,
          opposition: list.opposition,
          transit: list.transit,
          pastTransit: list.pastTransit,
          elongation: list.elongation,
          seasons: list.seasons,
          apsides: list.apsides,
          ringCrossings: list.ringCrossings,
          next: { solar: list.solar.next, lunar: list.lunar.next },
        }),
      );
    });
    // The opening moment and place are a snapshot; see the note above.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  function loadMore(kind: Kind) {
    const start = loaded?.next[kind];
    if (!loaded || start == null || busy) return;
    setBusy(kind);
    setError('');
    ask({ ...loaded.query, start, page: true }, (list) =>
      setLoaded((current) =>
        current === null
          ? current
          : {
              ...current,
              [kind]: mergeEvents(current[kind], list[kind].events),
              next: { ...current.next, [kind]: list[kind].next },
            },
      ),
    );
  }
  // Every time and the observation point under them describe the same query:
  // the place the list was computed for, not whatever the app holds now. They
  // rejoin when the panel is reopened, where a changed place recalculates.
  const answered: SkyLocation = loaded?.query ?? location;
  const format = (ms: number, offset = answered.utcOffset) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      hourCycle: 'h23',
      timeZone: 'UTC',
    }).format(ms + offset * 3600000);
  const labels = calendarLabels(t);
  const observationPoint = (
    <p className="little-note">
      {t('观测点：{{latitude}}°，{{longitude}}° · UTC{{offset}}', {
        latitude: answered.latitude.toFixed(4),
        longitude: answered.longitude.toFixed(4),
        offset: `${answered.utcOffset >= 0 ? '+' : ''}${answered.utcOffset}`,
      })}
      {!referenceSite && t('，可在地球的天体信息中调整。')}
    </p>
  );
  const viewPlanetEvent = (
    peak: number,
    body: string,
    kind?: PlanetEventView['kind'],
  ) => {
    onPlanetEvent(peak, body, kind);
    onOpenChange(false);
  };
  const eventCard = (
    {
      event,
      entry,
    }: { event: SkyEvent; entry: ReturnType<typeof calendarEntry> },
    kind: Kind,
  ) => (
    <SkyEventRow
      key={event.peak}
      kind={kind}
      variant={event.kind}
      title={t(event.kind)}
      peak={event.peak}
      timeLabel={format(event.peak)}
      visibleLabel={event.local ? t('本地可见') : undefined}
      viewLabel={t('查看{{event}}，{{time}}', {
        event: t(event.kind),
        time: format(event.peak),
      })}
      onView={() => {
        onEclipse(event.peak, kind);
        onOpenChange(false);
      }}
      actions={entry && <CalendarMenu entry={entry} labels={labels} />}
    >
      {kind === 'solar' ? (
        <p>{t('全球食甚')}</p>
      ) : (
        <LunarEclipseContacts
          event={event}
          format={format}
          utcOffset={answered.utcOffset}
        />
      )}
      {!!event.obscuration && (
        <p>
          {t('食甚遮掩月面约 {{percent}}%', {
            percent: (event.obscuration * 100).toFixed(1),
          })}
        </p>
      )}
      {event.local && (
        <div className="sky-event-local">
          <p>
            {t(
              event.local.altitude > 0
                ? '此地为{{kind}}，食甚 {{peak}}（太阳中心高度 {{altitude}}°）'
                : event.local.horizonPhase === 'afterSunrise'
                  ? '此地为{{kind}}，食甚 {{peak}} 时太阳中心在地平线下（{{altitude}}°）；日出后仍有部分阶段可见。'
                  : event.local.horizonPhase === 'beforeSunset'
                    ? '此地为{{kind}}，食甚 {{peak}} 时太阳中心在地平线下（{{altitude}}°）；只有日落前的阶段可见。'
                    : '此地为{{kind}}，食甚 {{peak}} 时太阳中心在地平线下（{{altitude}}°）；请按各接触时刻核对当地可见阶段。',
              {
                kind: t(event.local.kind),
                peak: format(event.local.peak),
                altitude: event.local.altitude.toFixed(1),
              },
            )}
          </p>
          <p>
            {t('初亏')} {format(event.local.begin)} (
            {t('太阳中心高度 {{altitude}}°', {
              altitude: event.local.beginAltitude.toFixed(1),
            })}
            {event.local.beginAltitude <= 0 && ` · ${t('地平线下方')}`}
            )
            <br />
            {t('复圆')} {format(event.local.end)} (
            {t('太阳中心高度 {{altitude}}°', {
              altitude: event.local.endAltitude.toFixed(1),
            })}
            {event.local.endAltitude <= 0 && ` · ${t('地平线下方')}`})
          </p>
          <SolarEclipsePhase
            phase={event.local.centralPhase}
            utcOffset={answered.utcOffset}
          />
          <p>
            {t(
              event.local.altitude > 0
                ? '食甚遮掩太阳面积约 {{percent}}%'
                : '当地食甚遮掩太阳面积约 {{percent}}%（食甚可能位于地平线下）',
              {
                percent: (event.local.obscuration * 100).toFixed(1),
              },
            )}
          </p>
          {event.local.altitude > 0 && (
            <button
              className="secondary-action sky-event-local-view"
              onClick={() => {
                onEclipse(event.local!.peak, kind);
                onOpenChange(false);
              }}
            >
              {t('在当地食甚时查看')}
            </button>
          )}
        </div>
      )}
    </SkyEventRow>
  );
  // Both notes belong under either list, so they ride inside the scrolling
  // panel rather than taking permanent height from a phone's viewport.
  const notes = (
    <>
      <p className="little-note">
        {t('观测点：{{latitude}}°，{{longitude}}° · UTC{{offset}}', {
          latitude: answered.latitude.toFixed(4),
          longitude: answered.longitude.toFixed(4),
          offset: `${answered.utcOffset >= 0 ? '+' : ''}${answered.utcOffset}`,
        })}
        {!referenceSite && t('，可在地球的天体信息中调整。')}
      </p>
      <p className="little-note">
        {t('天象由')}{' '}
        <a
          href="https://github.com/cosinekitty/astronomy"
          target="_blank"
          rel="noreferrer"
        >
          Astronomy Engine
        </a>{' '}
        {t(
          '独立计算。“查看”会聚焦地球或月球，暂停于食甚；点击播放可按 1 分钟/秒观察影区移动。表面食影按物理尺度计算，三维天体间距仍有放大，不能用画面重叠判断日月食。未来与历史 UTC 受地球自转预测误差影响。',
        )}
      </p>
    </>
  );
  const list = (kind: Kind) => {
    if (error)
      return (
        <p role="alert" className="astro-error">
          {t(error)}
        </p>
      );
    if (!loaded) return <p className="little-note">{t('正在计算未来天象…')}</p>;
    const events = loaded[kind].filter((event) => isCalendarDate(event.peak));
    const rows = events.map((event) => ({
      event,
      entry: calendarEntry(kind, event, t(event.kind), locale, t),
    }));
    if (events.length === 0)
      return (
        <p className="little-note">{t('在支持的日期范围内未找到下一次。')}</p>
      );
    return (
      <>
        <CalendarBatch
          entries={rows.map((row) => row.entry)}
          filename={`${kind}-eclipses-loaded.ics`}
        />
        <div className="sky-results">
          {rows.map((row) => eventCard(row, kind))}
        </div>
        {loaded.next[kind] === null ? (
          <p className="little-note">
            {t('已列出支持范围内（至 2200 年）的全部{{kind}}。', {
              kind: t(kind === 'solar' ? '日食' : '月食'),
            })}
          </p>
        ) : (
          <button
            className="secondary-action load-more"
            onClick={() => loadMore(kind)}
            disabled={busy !== null}
          >
            {busy === kind ? t('正在计算未来天象…') : t('继续加载更多')}
          </button>
        )}
      </>
    );
  };
  const planetList = (kind: 'opposition' | 'transit') => {
    if (error)
      return (
        <p role="alert" className="astro-error">
          {t(error)}
        </p>
      );
    if (!loaded) return <p className="little-note">{t('正在计算未来天象…')}</p>;
    const planetRows = (items: (OppositionEvent | TransitEvent)[]) =>
      items
        .filter((event) => isCalendarDate(event.peak))
        .map((event) => {
          const edition = occurrenceForPlanetEvent(
            kind,
            event.body,
            event.peak,
          );
          const title = t(
            kind === 'opposition' ? '{{name}}冲日' : '{{name}}凌日',
            { name: t(catalogEntry(event.body)!.data.name) },
          );
          return {
            event,
            edition,
            title,
            entry: calendarEntry(kind, event, title, locale, t),
          };
        });
    const events = planetRows(loaded[kind]);
    const past =
      kind === 'transit' && showPastTransits
        ? planetRows(loaded.pastTransit)
        : [];
    const renderEvents = (items: typeof events) =>
      items.map(({ event, edition, title, entry }) => {
        const observing = 'observing' in event ? event.observing : undefined;
        return (
          <SkyEventRow
            key={`${event.body}-${event.peak}`}
            kind={kind}
            variant={event.body}
            actions={entry && <CalendarMenu entry={entry} labels={labels} />}
            title={title}
            peak={event.peak}
            timeLabel={format(event.peak)}
            viewLabel={t('查看{{event}}，{{time}}', {
              event: title,
              time: format(event.peak),
            })}
            onView={() => viewPlanetEvent(event.peak, event.body, kind)}
          >
            <p>
              {t(kind === 'opposition' ? '冲日时刻' : '凌日中心角距最小时刻')}
            </p>
            {'horizonWindows' in event ? (
              <PlanetTransitCircumstances
                event={event}
                format={format}
                utcOffset={answered.utcOffset}
              />
            ) : (
              <>
                <p>
                  {t('地心距离 {{distance}} AU · 视星等 {{magnitude}}', {
                    distance: event.distance.toFixed(3),
                    magnitude: event.magnitude.toFixed(1),
                  })}
                </p>
                <p>
                  {t('此地冲日时行星高度 {{altitude}}°。', {
                    altitude: event.altitude.toFixed(1),
                  })}
                </p>
                {observing && (
                  <div className="sky-event-local">
                    {typeof observing === 'string' ? (
                      <p>
                        {t(
                          {
                            noNight: '附近的搜索时段内太阳未落下。',
                            belowHorizon:
                              '附近的上中天均在此地理想地平线下或与其齐平。',
                            noCulmination:
                              '附近夜晚未找到地平线以上的上中天时刻。',
                          }[observing],
                        )}
                      </p>
                    ) : (
                      <>
                        <p>
                          {t('当地夜间上中天（{{offset}}）', {
                            offset: utcOffsetLabel(answered.utcOffset),
                          })}
                          <br />
                          <time
                            dateTime={new Date(observing.time).toISOString()}
                          >
                            {format(observing.time)}
                          </time>
                          {' · '}
                          {t('天体高度 {{altitude}}°', {
                            altitude: observing.altitude.toFixed(1),
                          })}
                        </p>
                        <button
                          type="button"
                          className="secondary-action sky-event-local-view"
                          aria-label={`${t('查看上中天时刻')} · ${title} · ${format(observing.time)}`}
                          onClick={() =>
                            viewPlanetEvent(observing.time, event.body)
                          }
                        >
                          {t('查看上中天时刻')}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
            {edition && (
              <a
                className="sky-event-guide-link"
                onClick={onGuide}
                href={eventDetailsPath(locale, edition.id)}
              >
                {t('本次事件介绍')}
              </a>
            )}
          </SkyEventRow>
        );
      });
    return (
      <>
        {events.length === 0 && (
          <p className="little-note">{t('在支持的日期范围内未找到下一次。')}</p>
        )}
        <CalendarBatch
          entries={[...past, ...events].map((row) => row.entry)}
          filename={`${kind}-loaded.ics`}
        />
        {kind === 'opposition' && events.length > 0 && (
          <p className="little-note">
            {t(
              '在冲日所在的本地正午至次日正午及相邻两个时段内，选取最接近冲日的夜间上中天。参考时刻须在日落后、日出前且行星在理想地平线上方。上中天指行星通过当地子午圈的较高位置。实际观测还受地形、天气、月光和设备影响。',
            )}
          </p>
        )}
        <div className="sky-results">{renderEvents(events)}</div>
        {kind === 'transit' && (
          <>
            <button
              type="button"
              className="secondary-action load-more"
              aria-expanded={showPastTransits}
              onClick={() => setShowPastTransits((value) => !value)}
            >
              {t('最近一次已发生的凌日')}
            </button>
            {showPastTransits &&
              (past.length ? (
                <div
                  className="sky-results"
                  aria-label={t('最近一次已发生的凌日')}
                >
                  {renderEvents(past)}
                </div>
              ) : (
                <p className="little-note">
                  {t('在支持的日期范围内没有更早的凌日。')}
                </p>
              ))}
          </>
        )}
        <p className="little-note">
          {t(
            kind === 'opposition'
              ? '列出火星、木星、土星、天王星和海王星各自接下来的三次冲日。水星和金星没有冲日。'
              : '从地球只能看到水星和金星凌日，列出各自接下来的两次；外行星不会凌日。',
          )}
        </p>
        <p className="little-note">
          {t(
            kind === 'opposition'
              ? '冲日按地心视黄经与太阳相差 180° 计算；并不保证恰在距离最近的时刻。日期由 Astronomy Engine 计算，仅列出至 2200 年的事件。'
              : '凌日接触时刻为地心计算，观测地点的接触时刻会有视差。必须在光学设备物镜前端牢固安装专用太阳滤镜，绝不可通过未加防护的设备看太阳。日期由 Astronomy Engine 计算，仅列出至 2200 年的事件。',
          )}
        </p>
        {kind === 'transit' && (
          <p className="little-note">
            {t('参考时段按太阳上缘及标准大气折射计算，未计入地形和天气。')}
          </p>
        )}
        <p className="little-note">
          {t('三维观测台的大小与距离可以放大，请勿用画面重叠判断冲日或凌日。')}
        </p>
        {observationPoint}
      </>
    );
  };
  const elongationList = () => {
    if (error)
      return (
        <p role="alert" className="astro-error">
          {t(error)}
        </p>
      );
    if (!loaded) return <p className="little-note">{t('正在计算未来天象…')}</p>;
    const degrees = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    const rows = loaded.elongation.map((event) => {
      const { body, peak, side } = event;
      const title = t(side === 'east' ? '{{name}}东大距' : '{{name}}西大距', {
        name: t(catalogEntry(body)!.data.name),
      });
      const hint = t(side === 'east' ? '日落后朝西方' : '日出前朝东方');
      return {
        body,
        peak,
        title,
        context: `${degrees.format(event.angle)}° · ${hint}`,
        entry: calendarEntry('elongation', event, title, locale, t),
      };
    });
    return (
      <>
        {rows.length ? (
          <>
            <CalendarBatch
              entries={rows.map(({ entry }) => entry)}
              filename="elongation-loaded.ics"
            />
            <div className="sky-results">
              {rows.map(({ body, peak, title, context, entry }) => (
                <SkyEventRow
                  key={`${body}-${peak}`}
                  kind="elongation"
                  title={title}
                  peak={peak}
                  timeLabel={format(peak)}
                  context={context}
                  viewLabel={t('查看{{event}}，{{time}}', {
                    event: title,
                    time: format(peak),
                  })}
                  onView={() => viewPlanetEvent(peak, body, 'elongation')}
                  actions={
                    entry && <CalendarMenu entry={entry} labels={labels} />
                  }
                >
                  <a
                    className="sky-event-guide-link"
                    onClick={onGuide}
                    href={eventDetailsPath(locale, 'elongation')}
                  >
                    {t('天象指南')}
                  </a>
                </SkyEventRow>
              ))}
            </div>
          </>
        ) : (
          <p className="little-note">{t('在支持的日期范围内未找到下一次。')}</p>
        )}
        <p className="little-note">
          {t(
            '角度是从地心看行星与太阳之间的最大三维角距，由 Astronomy Engine 计算。三维观测台可放大距离和大小，不能用画面测量角距。',
          )}
        </p>
        <p className="little-note">
          {t(
            '大距时刻不一定是当地最佳观测时间。实际可见性取决于行星高度、亮度、暮光、地形遮挡和天气。',
          )}{' '}
          {t('太阳仍在地平线上时，绝不要用光学设备搜寻。')}
        </p>
        {observationPoint}
      </>
    );
  };
  const ringCrossingList = () => {
    if (error)
      return (
        <p role="alert" className="astro-error">
          {t(error)}
        </p>
      );
    if (!loaded) return <p className="little-note">{t('正在计算未来天象…')}</p>;
    const degrees = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    const title = t('地球穿越土星环面');
    return (
      <>
        <p className="little-note">
          {t('穿越时，从地心看土星环近乎侧立。太阳穿越环面则改变哪一面被照亮。日期是计入光行时的模型估计。')}
        </p>
        <p className="little-note">
          {t('太阳角距不能判断当地可见性。绝不要用光学设备朝太阳方向搜寻土星。')}
        </p>
        {loaded.ringCrossings.length ? (
          <div className="sky-results">
            {loaded.ringCrossings.map(({ peak, elongation }) => {
              const local = `${format(peak)} ${utcOffsetLabel(answered.utcOffset)}`;
              return (
                <SkyEventRow
                  key={peak}
                  kind="ring-crossing"
                  title={title}
                  peak={peak}
                  timeLabel={local}
                  visibleLabel={elongation < 30 ? t('接近太阳') : undefined}
                  viewLabel={t('查看{{event}}，{{time}}', {
                    event: title,
                    time: local,
                  })}
                  onView={() => viewPlanetEvent(peak, 'saturn', 'ring-crossing')}
                >
                  <p>{format(peak, 0)} UTC</p>
                  <p>{t('太阳角距 {{angle}}°', { angle: degrees.format(elongation) })}</p>
                </SkyEventRow>
              );
            })}
          </div>
        ) : (
          <p className="little-note">{t('在支持的日期范围内未找到下一次。')}</p>
        )}
      </>
    );
  };
  const [batchTarget, setBatchTarget] = useState<HTMLDivElement | null>(null);
  const seasonList = () => {
    if (error)
      return (
        <p role="alert" className="astro-error">
          {t(error)}
        </p>
      );
    if (!loaded) return <p className="little-note">{t('正在计算未来天象…')}</p>;
    const rows = loaded.seasons
      .filter((event) => isCalendarDate(event.peak))
      .map((event) => {
        const title = t(
          {
            march: '三月分点',
            june: '六月至点',
            september: '九月分点',
            december: '十二月至点',
          }[event.kind],
        );
        return {
          event,
          title,
          entry: calendarEntry('seasons', event, title, locale, t),
        };
      });
    const apsides = loaded.apsides.map((event) => {
      const title = t(
        event.kind === 'perihelion' ? '地球近日点' : '地球远日点',
      );
      return {
        event,
        title,
        entry: calendarEntry('apsis', event, title, locale, t),
      };
    });
    return (
      <>
        {rows.length === 0 && (
          <p className="little-note">{t('在支持的日期范围内未找到下一次。')}</p>
        )}
        <CalendarBatch
          entries={[...rows, ...apsides].map((row) => row.entry)}
          filename="seasons-loaded.ics"
        />
        <div className="sky-results">
          {rows.map(({ event, title, entry }) => {
            return (
              <SkyEventRow
                key={event.peak}
                kind="seasons"
                actions={
                  entry && <CalendarMenu entry={entry} labels={labels} />
                }
                title={title}
                peak={event.peak}
                timeLabel={`${format(event.peak)} · UTC${answered.utcOffset >= 0 ? '+' : ''}${answered.utcOffset}`}
                viewLabel={t('查看{{event}}，{{time}}', {
                  event: title,
                  time: format(event.peak),
                })}
                onView={() => {
                  onEarthEvent(event.peak);
                  onOpenChange(false);
                }}
              >
                <p>
                  {t('全球事件时刻')} ·{' '}
                  {new Date(event.peak)
                    .toISOString()
                    .slice(0, 16)
                    .replace('T', ' ')}{' '}
                  UTC
                </p>
                <a
                  className="sky-event-guide-link"
                  onClick={onGuide}
                  href={eventDetailsPath(locale, 'equinox-solstice')}
                >
                  {t('阅读二分二至指南')}
                </a>
              </SkyEventRow>
            );
          })}
        </div>
        <h3>{t('地球轨道近日点与远日点')}</h3>
        <div className="sky-results">
          {apsides.map(({ event, title, entry }) => {
            return (
              <SkyEventRow
                key={event.peak}
                kind="seasons"
                actions={
                  entry && <CalendarMenu entry={entry} labels={labels} />
                }
                title={title}
                peak={event.peak}
                timeLabel={`${format(event.peak)} · UTC${answered.utcOffset >= 0 ? '+' : ''}${answered.utcOffset}`}
                viewLabel={t('查看{{event}}，{{time}}', {
                  event: title,
                  time: format(event.peak),
                })}
                onView={() => {
                  onEarthEvent(event.peak);
                  onOpenChange(false);
                }}
              >
                <p>
                  {t('地心到日心距离：{{distance}} 公里', {
                    distance: Math.round(event.distanceKm).toLocaleString(
                      locale,
                    ),
                  })}
                </p>
                <p>
                  {new Date(event.peak)
                    .toISOString()
                    .slice(0, 16)
                    .replace('T', ' ')}{' '}
                  UTC
                </p>
                <a
                  className="sky-event-guide-link"
                  onClick={onGuide}
                  href={eventDetailsPath(locale, 'perihelion-aphelion')}
                >
                  {t('阅读近日点与远日点指南')}
                </a>
              </SkyEventRow>
            );
          })}
        </div>
        <p className="little-note">
          {t(
            '距离为地心到日心的模型近似值，不是地表距离；日期不预测当地可见性或气温。',
          )}
        </p>
        <p className="little-note">
          {t(
            '二分二至是全球同一瞬间，并非当地可见性预测。时刻由 Astronomy Engine 计算，远期历表与地球自转模型有近似误差；仅列出 1700—2200 年内的事件。当地时间使用固定 UTC 偏移，不自动应用历史时区或夏令时。',
          )}
        </p>
        <p className="little-note">
          {t('观测点：{{latitude}}°，{{longitude}}° · UTC{{offset}}', {
            latitude: answered.latitude.toFixed(4),
            longitude: answered.longitude.toFixed(4),
            offset: `${answered.utcOffset >= 0 ? '+' : ''}${answered.utcOffset}`,
          })}
        </p>
      </>
    );
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={t('Close')}
        className="orbit-dialog astronomy-dialog sky-events-dialog"
      >
        <PanelTitle onDismiss={() => onOpenChange(false)}>
          {t('近期天象')}
        </PanelTitle>
        <div className="sky-events-heading">
          <DialogDescription>
            {referenceSite && (
              <>{t('参考地点：{{site}}', { site: t(referenceSite) })} </>
            )}
            {loaded
              ? t('从 {{date}} 起的天象，均为观测地点的当地时间。', {
                  date: format(loaded.query.start),
                })
              : t('正在从当前模拟时间查找接下来的天象。')}
          </DialogDescription>
          <div ref={setBatchTarget} className="sky-events-batch-target" />
        </div>
        <CalendarBatchTarget.Provider value={batchTarget}>
          <Tabs
            orientation="vertical"
            value={tab}
            onValueChange={(value) => onTabChange(String(value) as PlannerTab)}
            className="settings-tabs"
          >
            <TabsList
              variant="line"
              className="settings-tabs-list"
              aria-label={t('天象分类')}
            >
              {(
                [
                  ['solar', '日食'],
                  ['lunar', '月食'],
                  ['opposition', '行星冲日'],
                  ['transit', '行星凌日'],
                  ['elongation', '大距'],
                  ['seasons', '二分二至'],
                  ['ring-crossing', '土星环面'],
                ] as const
              ).map(([kind, label]) => {
                const Icon = eventIcons[kind];
                return (
                  <TabsTrigger key={kind} value={kind} title={t(label)}>
                    <Icon size={18} aria-hidden="true" />
                    <span>{t(label)}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
            <TabsContent value="solar" className="settings-tab-panel">
              {list('solar')}
              {notes}
            </TabsContent>
            <TabsContent value="lunar" className="settings-tab-panel">
              {list('lunar')}
              {notes}
            </TabsContent>
            <TabsContent value="opposition" className="settings-tab-panel">
              {planetList('opposition')}
            </TabsContent>
            <TabsContent value="transit" className="settings-tab-panel">
              {planetList('transit')}
            </TabsContent>
            <TabsContent value="elongation" className="settings-tab-panel">
              {elongationList()}
            </TabsContent>
            <TabsContent value="seasons" className="settings-tab-panel">
              {seasonList()}
            </TabsContent>
            <TabsContent value="ring-crossing" className="settings-tab-panel">
              {ringCrossingList()}
            </TabsContent>
          </Tabs>
        </CalendarBatchTarget.Provider>
      </DialogContent>
    </Dialog>
  );
}
