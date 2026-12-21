'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FlaskConical, LogOut, Plus, RotateCcw, X } from 'lucide-react';
import type { Translate } from '../lib/i18n';
import { useI18n } from '../lib/i18n/provider';
import type { SandboxEvent, SandboxRun } from '../lib/sandbox/run';
import {
  fieldSpec,
  centralBody,
  nextAddition,
  typedDistance,
  type NewBody,
} from '../lib/sandbox/edits';
import {
  elapsedLabel,
  formatReading,
  MOON_SPEED_LIMIT,
} from '../lib/sandbox/view';
import { sandboxMoons } from '../lib/sandbox/moons';
import { speedLabel } from '../lib/solar';
import { Switch } from './ui/switch';

/** Starting points for a body the viewer creates, in kilograms and kilometres. */
const templates: { label: string; mass: number; radius: number }[] = [
  { label: '小天体', mass: 1e21, radius: 500 },
  { label: '类地行星', mass: 6e24, radius: 6400 },
  { label: '巨行星', mass: 1.9e27, radius: 70000 },
  { label: '褐矮星', mass: 4e28, radius: 80000 },
];
const palette = ['#7fd4ff', '#ffb37f', '#b6ff9c', '#ff9cc7', '#d4b6ff'];
/**
 * Vertical travel that counts as a swipe rather than a tap. Below it the
 * gesture falls through to the button's own click, which is what keeps the
 * handle working from a keyboard as well as a finger.
 */
const SWIPE_PX = 24;
/** The most entries the event log holds; a wild run can produce far more. */
const MAX_LOGGED_EVENTS = 100;
/** How near the foot of the log still counts as following it. */
const FOLLOW_SLACK_PX = 8;

/**
 * The colour for the next body the viewer adds: the palette entry at its
 * placement index, so colour, id and position follow one number. Counting only
 * the bodies the run had already added gave a body added after a rewind, or to
 * a run opened from a link, the colour of one still queued.
 */
export function nextColor(run: SandboxRun) {
  return palette[nextAddition(run).index % palette.length];
}

function bodyName(run: SandboxRun, id: string, t: Translate) {
  const spec = run.facts.find((body) => body.id === id);
  return spec ? t(spec.name) : id;
}

export function additionDistanceLabel(run: SandboxRun, t: Translate) {
  const centre = centralBody(run.variant);
  return t('距{{name}}距离', {
    name: centre ? bodyName(run, centre.id, t) : t('太阳'),
  });
}

function eventLabel(
  event: SandboxEvent,
  name: (id: string) => string,
  t: Translate,
) {
  switch (event.kind) {
    case 'escape':
      return event.parent
        ? t('{{name}} 脱离{{parent}}', {
            name: name(event.id),
            parent: name(event.parent),
          })
        : t('{{name}} 已脱离系统', { name: name(event.id) });
    case 'capture':
      return event.parent
        ? t('{{name}} 重新被{{parent}}俘获', {
            name: name(event.id),
            parent: name(event.parent),
          })
        : t('{{name}} 重新被系统俘获', { name: name(event.id) });
    case 'collision':
      return t('{{absorbed}} 并入 {{into}}', {
        absorbed: name(event.absorbed),
        into: name(event.into),
      });
    case 'add':
      return t('{{name}} 加入系统', { name: name(event.id) });
    case 'remove':
      return t('{{name}} 已移除', { name: name(event.id) });
    case 'set':
      return t('{{name}} {{field}}已调整', {
        name: name(event.id),
        field: t(fieldSpec(event.field, !!event.parent).label),
      });
  }
}

/**
 * What the folded sheet still says: the body being edited, or else the latest
 * thing that happened. The elapsed time is not repeated here, since the
 * timeline right below the sheet already shows it.
 */
export function foldedLabel(
  run: SandboxRun,
  editing: string | null,
  t: Translate,
) {
  if (editing) return bodyName(run, editing, t);
  const latest = run.events.at(-1);
  return latest
    ? eventLabel(latest, (id) => bodyName(run, id, t), t)
    : t('暂未发生变化');
}

/**
 * The before and after of a changed value, read the way the editor showed it
 * then: a moon's distance is kilometres from its planet only while the planet
 * held it.
 */
function changeDetail(
  event: Extract<SandboxEvent, { kind: 'set' }>,
  t: Translate,
  locale: string,
) {
  const spec = fieldSpec(event.field, !!event.parent);
  const reading = (value: number) =>
    formatReading(value * (spec.scale ?? 1), spec.precision, locale);
  // Held to its number, so a narrow panel never strands the unit on its own.
  return `${reading(event.from)} → ${reading(event.to)}\u00a0${t(spec.unit)}`;
}

export default function SandboxPanel({
  run,
  selected,
  baseline,
  trails,
  onEnter,
  onLeave,
  onRestart,
  onSelect,
  onRemove,
  onAdd,
  onBaselineChange,
  onTrailsChange,
  moons,
  onMoonsChange,
  editor,
}: {
  run: SandboxRun | null;
  selected: string | null;
  baseline: boolean;
  trails: boolean;
  onEnter: () => void;
  onLeave: () => void;
  /** Starts a new run from the same fork, with none of the changes. */
  onRestart: () => void;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: (body: NewBody) => void;
  onBaselineChange: (value: boolean) => void;
  onTrailsChange: (value: boolean) => void;
  /** Whether the planets carry their moons. */
  moons: boolean;
  onMoonsChange: (value: boolean) => void;
  /**
   * The selected body's editor. A phone has no column for it, so it takes the
   * sheet over while a body is picked; a wide screen shows it beside the
   * scene instead and leaves this hidden.
   */
  editor?: ReactNode;
}) {
  const { t, locale } = useI18n();
  const [adding, setAdding] = useState(false);
  const [template, setTemplate] = useState(1);
  const [distance, setDistance] = useState('3');
  const [name, setName] = useState('');
  // On a phone the panel covers the sky it exists to explain, so it folds
  // down to its handle. The state lives here because only that layout uses
  // it; a wide screen has room for the whole panel and ignores it.
  const [collapsed, setCollapsed] = useState(false);
  const swipe = useRef({ from: 0, handled: false });
  // The event list reads like any log: oldest first, each new entry at the
  // foot. Listing newest first slid every row down by one whenever something
  // happened, so nothing stayed still long enough to read. Now a row never
  // moves once written, and the view follows the newest entry only while the
  // viewer is already at the bottom — scrolling back to read an older one is
  // not undone by the next event.
  const log = useRef<HTMLUListElement>(null);
  const following = useRef(true);
  const eventCount = run?.events.length ?? 0;
  // A new run starts a new log, followed from its first entry however far
  // back the viewer had scrolled in the last one.
  useEffect(() => {
    following.current = true;
  }, [run]);
  useEffect(() => {
    const list = log.current;
    if (list && following.current) list.scrollTop = list.scrollHeight;
  }, [eventCount]);

  const handle = (
    <button
      className="sandbox-handle"
      aria-expanded={!collapsed}
      aria-label={t(collapsed ? '展开沙盘面板' : '收起沙盘面板')}
      title={t(collapsed ? '展开沙盘面板' : '收起沙盘面板')}
      onPointerDown={(event) => {
        swipe.current = { from: event.clientY, handled: false };
      }}
      onPointerUp={(event) => {
        const travelled = event.clientY - swipe.current.from;
        if (Math.abs(travelled) < SWIPE_PX) return;
        // A swipe says which way to go; a tap only toggles.
        swipe.current.handled = true;
        setCollapsed(travelled > 0);
      }}
      onClick={() => {
        if (swipe.current.handled) {
          swipe.current.handled = false;
          return;
        }
        setCollapsed((value) => !value);
      }}
    >
      <span className="sandbox-grip" aria-hidden="true" />
      {collapsed && run && (
        <em>{foldedLabel(run, editor ? selected : null, t)}</em>
      )}
    </button>
  );

  if (!run)
    return (
      <div className="sandbox-panel" data-collapsed={collapsed}>
        {handle}
        <p className="sandbox-intro">
          {t(
            '从当前模拟时刻分叉，用牛顿万有引力逐步积分。质量与速度真正参与受力计算，天体可以被抛出、被俘获或相撞。',
          )}
        </p>
        <button className="primary-action" onClick={onEnter}>
          {t('进入沙盘')}
          <FlaskConical size={17} />
        </button>
      </div>
    );

  const label = (id: string) => bodyName(run, id, t);
  const history = run.events.slice(-MAX_LOGGED_EVENTS);
  // Where the shown part of the log starts within the whole: the log only
  // ever grows, so an entry's place in it is a key that never changes hands.
  const firstShown = run.events.length - history.length;
  // A body the run has absorbed is gone from the simulation but still listed
  // in the scenario it started from, so the list marks it rather than
  // silently dropping a row the viewer put there.
  const alive = new Set(run.variant.map((body) => body.id));

  return (
    <div
      className="sandbox-panel"
      data-collapsed={collapsed}
      data-editing={!!editor}
    >
      {handle}
      {editor && <div className="sandbox-panel-editor">{editor}</div>}
      <dl className="sandbox-readout">
        <div>
          <dt>{t('已运行')}</dt>
          <dd>{elapsedLabel(run.shownDays, t)}</dd>
        </div>
        <div>
          <dt>{t('积分步长')}</dt>
          <dd>{t('{{value}} 天', { value: run.step.toFixed(3) })}</dd>
        </div>
        <div>
          <dt>{t('能量漂移')}</dt>
          <dd aria-describedby="sandbox-energy-drift-help">
            {(run.energyDrift * 100).toExponential(1)}%
          </dd>
        </div>
      </dl>
      <p id="sandbox-energy-drift-help" className="sandbox-note">
        {t('总能量相对当前基准的百分比偏差；每次编辑后重设基准。这是积分误差，不表示与真实星历的偏差。')}
      </p>
      {run.throttled && (
        <p className="sandbox-note">
          {t('设备跟不上所选流速，演算正在放慢。步长不变，精度不受影响。')}
        </p>
      )}

      <div className="sandbox-toggles">
        <div className="setting-row">
          <label htmlFor="sandbox-baseline">{t('显示原始')}</label>
          <Switch
            id="sandbox-baseline"
            checked={baseline}
            onCheckedChange={onBaselineChange}
          />
        </div>
        <div className="setting-row">
          <label htmlFor="sandbox-trails">{t('显示轨迹')}</label>
          <Switch
            id="sandbox-trails"
            checked={trails}
            onCheckedChange={onTrailsChange}
          />
        </div>
        <div className="setting-row">
          <label
            htmlFor="sandbox-moons"
            title={t('切换后从分叉时刻重新演算，已做的改动保留')}
          >
            {t('卫星体系')}
          </label>
          <Switch
            id="sandbox-moons"
            checked={moons}
            onCheckedChange={onMoonsChange}
          />
        </div>
      </div>
      {moons && (
        <p className="sandbox-note">
          {t(
            '已加入 {{count}} 颗大卫星。为让设备跟上更精细的步长，时间流速最高 {{rate}}。',
            {
              count: sandboxMoons.length,
              rate: speedLabel(MOON_SPEED_LIMIT, t),
            },
          )}{' '}
          {t(
            '示意大小会在画面中展开卫星间距；引力和轨道仍按真实位置计算。开启真实大小可查看同一物理尺度。',
          )}
        </p>
      )}

      <div className="sandbox-bodies">
        <h3>{t('天体列表')}</h3>
        <ul>
          {run.facts.map((body) => (
            <li
              key={body.id}
              data-gone={!alive.has(body.id)}
              data-moon={!!body.parentId}
            >
              <button
                className={`sandbox-body${body.id === selected ? ' active' : ''}`}
                onClick={() => onSelect(body.id)}
              >
                <i style={{ background: body.color }} aria-hidden="true" />
                <span>{t(body.name)}</span>
              </button>
              <button
                className="sandbox-remove"
                aria-label={t('移除{{name}}', { name: t(body.name) })}
                title={t('移除{{name}}', { name: t(body.name) })}
                onClick={() => onRemove(body.id)}
              >
                <X size={13} />
              </button>
            </li>
          ))}
        </ul>
        {adding ? (
          // A real form, so Enter adds the body. The panel keeps its own
          // limits, so the browser's validation bubbles stay out of it.
          <form
            className="sandbox-add"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              const chosen = templates[template];
              onAdd({
                name: name.trim() || t('新天体'),
                mass: chosen.mass,
                radius: chosen.radius,
                distance: typedDistance(distance),
                color: nextColor(run),
              });
              setAdding(false);
              setName('');
            }}
          >
            <label>
              {t('名称')}
              <input
                value={name}
                placeholder={t('新天体')}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <fieldset className="sandbox-add-field">
              <legend>{t('类型')}</legend>
              <div className="sandbox-templates">
                {templates.map((item, index) => (
                  <button
                    type="button"
                    key={item.label}
                    className={index === template ? 'active' : ''}
                    aria-pressed={index === template}
                    onClick={() => setTemplate(index)}
                  >
                    {t(item.label)}
                  </button>
                ))}
              </div>
            </fieldset>
            <label>
              {additionDistanceLabel(run, t)}
              <span className="sandbox-unit">
                <input
                  type="number"
                  inputMode="decimal"
                  min={fieldSpec('distance').min}
                  max={fieldSpec('distance').max}
                  step="0.1"
                  value={distance}
                  onChange={(event) => setDistance(event.target.value)}
                />
                <em>{t('AU')}</em>
              </span>
            </label>
            <p className="sandbox-quiet">
              {t('新天体从当前中心天体周围的黄道面圆轨道起步，初始速度自动计算；这是简化的初始条件。')}
            </p>
            <div className="sandbox-actions">
              <button type="submit" className="primary-action">
                {t('添加')}
              </button>
              <button
                type="button"
                className="ghost-action"
                onClick={() => setAdding(false)}
              >
                {t('取消')}
              </button>
            </div>
          </form>
        ) : (
          <button className="ghost-action" onClick={() => setAdding(true)}>
            <Plus size={15} />
            {t('添加天体')}
          </button>
        )}
      </div>

      <div className="sandbox-events">
        <h3>{t('最近事件')}</h3>
        {history.length === 0 ? (
          <p className="sandbox-quiet">{t('暂未发生变化')}</p>
        ) : (
          <ul
            ref={log}
            onScroll={(event) => {
              const list = event.currentTarget;
              following.current =
                list.scrollHeight - list.scrollTop - list.clientHeight <
                FOLLOW_SLACK_PX;
            }}
          >
            {history.map((event, index) => (
              <li key={firstShown + index} data-kind={event.kind}>
                <span>{eventLabel(event, label, t)}</span>
                <small>{elapsedLabel(event.day, t)}</small>
                {event.kind === 'set' && (
                  <em>{changeDetail(event, t, locale)}</em>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="sandbox-actions">
        <button
          className="ghost-action"
          aria-label={t('清除所有改动，重新开始模拟')}
          title={t('清除所有改动，重新开始模拟')}
          onClick={onRestart}
        >
          <RotateCcw size={15} />
          {t('重置')}
        </button>
        <button className="ghost-action" onClick={onLeave}>
          <LogOut size={15} />
          {t('退出')}
        </button>
      </div>
    </div>
  );
}
