'use client';
import PanelTitle, { usePanelFocus } from './panel-title';
import { useEffect, useRef, useState } from 'react';
import { LocateFixed, SlidersHorizontal } from 'lucide-react';
import { useI18n } from '../lib/i18n/provider';
import { Dialog, DialogContent, DialogDescription } from './ui/dialog';
import ConceptHint from './concept-hint';
import { currentLocation } from '../lib/geolocation';
import { locateTimeZone, utcOffsetLabel } from '../lib/observer-time';
import { parseObserverLocationDrafts } from '../lib/observer-location-draft';
import type {
  ChosenLocationSource,
  ObserverLocationSource,
  SkyLocation,
} from '../lib/sky-events';

// One observation point serves Sun times, eclipse visibility and ground sky.
export default function ObserverLocation({
  time,
  location,
  source,
  onChange,
}: {
  /** The simulated moment, which decides the device zone's offset. */
  time: number;
  location: SkyLocation;
  source: ObserverLocationSource;
  onChange: (location: SkyLocation, source: ChosenLocationSource) => void;
}) {
  const { t } = useI18n();
  const panelFocus = usePanelFocus();
  const [open, setOpen] = useState(false),
    [locating, setLocating] = useState(false),
    [message, setMessage] = useState(''),
    [values, setValues] = useState<Record<string, string | number>>({}),
    [drafts, setDrafts] = useState<
      Record<keyof Omit<SkyLocation, 'timeZone'>, string>
    >(() => ({
      latitude: String(location.latitude),
      longitude: String(location.longitude),
      height: String(location.height),
      utcOffset: String(location.utcOffset),
    }));
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  async function locate() {
    if (locating) {
      request.current++;
      setLocating(false);
      return;
    }
    setMessage('');
    setLocating(true);
    const pending = ++request.current;
    try {
      const fix = await currentLocation(
        navigator.geolocation,
        window.isSecureContext,
      );
      if (pending !== request.current) return;
      const next = locateTimeZone({ ...location, ...fix }, time);
      onChange(next, 'device');
      setMessage(
        '已定位，精度约 ±{{accuracy}} 米。当地时区：{{zone}}；海拔保留手动值。',
      );
      setValues({ accuracy: Math.ceil(fix.accuracy), zone: next.timeZone! });
    } catch (error) {
      if (pending === request.current)
        setMessage(
          error instanceof Error
            ? error.message
            : '定位失败，请手动填写经纬度。',
        );
    } finally {
      if (pending === request.current) setLocating(false);
    }
  }
  const field = (label: string, key: keyof Omit<SkyLocation, 'timeZone'>) => (
    <label>
      {t(label)}
      <input
        type="text"
        inputMode="decimal"
        value={drafts[key]}
        onChange={(e) => {
          setMessage('');
          setDrafts((current) => ({ ...current, [key]: e.target.value }));
        }}
      />
    </label>
  );
  function applyDraft() {
    const parsed = parseObserverLocationDrafts(drafts);
    if (!parsed) {
      setMessage('请检查经纬度、海拔和 UTC 时差。');
      return;
    }
    const coordinatesChanged =
      parsed.latitude !== location.latitude ||
      parsed.longitude !== location.longitude;
    const next = { ...location, ...parsed };
    if (coordinatesChanged) onChange(locateTimeZone(next, time), 'manual');
    else {
      if (parsed.utcOffset !== location.utcOffset) delete next.timeZone;
      onChange(next, 'manual');
    }
    setMessage('');
    setOpen(false);
  }
  const offset = utcOffsetLabel(location.utcOffset).slice(3);
  const latitude = Math.abs(location.latitude).toFixed(4);
  const longitude = Math.abs(location.longitude).toFixed(4);
  const northSouth = location.latitude < 0 ? 'S' : 'N';
  const eastWest = location.longitude < 0 ? 'W' : 'E';
  return (
    <div className="observer-location">
      <p className="little-note observer-line">
        <span className="observer-readout">
          <span className="concept-heading">
            {t('观测地点')}
            <ConceptHint
              label={t(
                source === 'fallback'
                  ? '当前使用北京参考坐标，可用右侧按钮定位或手动调整。'
                  : '用于地表星空、日出日落与日月食的当地可见性判断。',
              )}
            />
          </span>
          <span className="sr-only">
            {t(
              '观测点：纬度 {{latitude}}° {{northSouth}} · 经度 {{longitude}}° {{eastWest}} · UTC{{offset}}',
              { latitude, longitude, northSouth, eastWest, offset },
            )}
          </span>
          <span className="observer-coordinates" aria-hidden="true">
            <bdi>
              {latitude}° {northSouth}
            </bdi>
            <bdi>
              {longitude}° {eastWest}
            </bdi>
            <bdi>UTC{offset}</bdi>
          </span>
        </span>
        <span className="observer-actions">
          <button
            className="icon-button"
            aria-label={locating ? t('正在定位… 点击取消') : t('使用当前位置')}
            title={locating ? t('正在定位… 点击取消') : t('使用当前位置')}
            aria-busy={locating}
            onClick={locate}
          >
            <LocateFixed size={15} />
          </button>
          <button
            className="icon-button"
            aria-label={t('调整观测地点')}
            title={t('调整观测地点')}
            onClick={() => {
              setMessage('');
              setDrafts({
                latitude: String(location.latitude),
                longitude: String(location.longitude),
                height: String(location.height),
                utcOffset: String(location.utcOffset),
              });
              setOpen(true);
            }}
          >
            <SlidersHorizontal size={15} />
          </button>
        </span>
      </p>
      {message && !open && (
        <output className="little-note">{t(message, values)}</output>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          {...panelFocus}
          closeLabel={t('Close')}
          className="orbit-dialog observer-dialog"
        >
          <PanelTitle onDismiss={() => setOpen(false)}>
            {t('观测地点')}
          </PanelTitle>
          <DialogDescription>
            {t('用于地表星空的方位、日出日落，以及日月食在此地的可见性。')}
          </DialogDescription>
          <div className="astro-form">
            {message && (
              <output className="wide little-note">{t(message, values)}</output>
            )}
            {field('纬度（北正南负）', 'latitude')}
            {field('经度（东正西负）', 'longitude')}
            {field('海拔（米）', 'height')}
            {field('UTC 时差（小时）', 'utcOffset')}
            <p className="wide little-note">
              {t(
                '经纬度采用 WGS84（不是国内地图的偏移坐标），只在本页计算使用。时区按坐标估算，边界附近请核对；手动时差需包含当日夏令时。当地可见性不考虑地形、建筑和实际天气。',
              )}
            </p>
          </div>
          <div className="observer-dialog-actions">
            <button
              type="button"
              className="secondary-action"
              onClick={() => setOpen(false)}
            >
              {t('取消')}
            </button>
            <button
              type="button"
              className="primary-action"
              onClick={applyDraft}
            >
              {t('应用')}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
