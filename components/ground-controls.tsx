'use client';
import { useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, Moon } from 'lucide-react';
import { useI18n } from '../lib/i18n/provider';
import ObserverLocation from './observer-location';
import type {
  SkyLocation,
  ObserverLocationSource,
  ChosenLocationSource,
} from '../lib/sky-events';
import type { DeviceAttitudeController } from './use-device-attitude';
import {
  groundBodies,
  groundBodyVector,
  groundVectorDirection,
  horizonFrame,
  solarTwilight,
} from '../lib/ground-sky';
import { DAY_MS, J2000_MS } from '../lib/simulation-time';
import {
  polarisGuideStars,
  polarisStarStates,
  type PolarisGuideStatus,
} from '../lib/polaris-guide';

export default function GroundControls({
  time,
  location,
  source,
  onChange,
  sensor,
  direction,
  onPointAt,
  live,
  sandbox = false,
  nightVision,
  onNightVisionChange,
  polarisGuide,
  polarisStatus,
  onPolarisGuideChange,
  onCenterPolarisGuide,
}: {
  time: number;
  location: SkyLocation;
  source: ObserverLocationSource;
  onChange: (location: SkyLocation, source: ChosenLocationSource) => void;
  sensor: DeviceAttitudeController;
  direction: { azimuth: number; altitude: number };
  onPointAt: (id: string) => void;
  live: boolean;
  sandbox?: boolean;
  nightVision: boolean;
  onNightVisionChange: (value: boolean) => void;
  polarisGuide: boolean;
  polarisStatus: PolarisGuideStatus;
  onPolarisGuideChange: (value: boolean) => void;
  onCenterPolarisGuide: () => void;
}) {
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(false);
  const collapseButton = useRef<HTMLButtonElement>(null);
  const [targetId, setTargetId] = useState('');
  const panelId = useId();
  const targetIdInput = useId();
  const polarisPanelId = useId();
  const days = (time - J2000_MS) / DAY_MS;
  const twilight = sandbox ? null : solarTwilight(days, location);
  const target = sandbox
    ? undefined
    : groundBodies.find((body) => body.id === targetId);
  const heading = target
    ? groundVectorDirection(
        groundBodyVector(target.id, days, location),
        horizonFrame(days, location),
      )
    : null;
  return (
    <section
      className="ground-controls glass"
      data-collapsed={collapsed}
      aria-label={t('地表观星')}
    >
      <button
        ref={collapseButton}
        className="ground-controls-toggle icon-button"
        aria-controls={panelId}
        aria-expanded={!collapsed}
        aria-label={t(collapsed ? '展开观星面板' : '收起观星面板')}
        title={t(collapsed ? '展开观星面板' : '收起观星面板')}
        onClick={() => setCollapsed(!collapsed)}
      >
        {collapsed ? <Compass size={19} /> : <ChevronLeft size={17} />}
        {collapsed && <ChevronRight size={12} />}
      </button>
      <div id={panelId} hidden={collapsed}>
        <div className="ground-controls-heading">
          <strong>{t('地表观星')}</strong>
          <span>
            {t(sandbox ? '沙盘天空' : live ? '实时天空' : '模拟天空')}
          </span>
          <button
            className={`icon-button ${nightVision ? 'active' : ''}`}
            aria-label={t('低亮红色模式')}
            title={t('低亮红色模式')}
            aria-pressed={nightVision}
            onClick={() => onNightVisionChange(!nightVision)}
          >
            <Moon size={18} />
          </button>
          <button
            className={`icon-button ${sensor.enabled ? 'active' : ''}`}
            aria-label={t(sensor.enabled ? '关闭朝向感应' : '开启朝向感应')}
            title={t(sensor.enabled ? '关闭朝向感应' : '开启朝向感应')}
            aria-pressed={sensor.enabled}
            onClick={() =>
              sensor.enabled ? sensor.stop() : void sensor.start()
            }
          >
            <Compass size={18} />
          </button>
        </div>
        {nightVision && (
          <p className="little-note">
            {t(
              '请自行调低设备亮度。此模式仅改变 Orbit 显示，无法控制系统或其他应用，也不能保证暗适应。',
            )}
          </p>
        )}
        <output className="little-note ground-sensor-status">
          {t(sensor.status)}
        </output>
        <output
          className="little-note ground-direction-status"
          aria-label={t('视线中心方向')}
        >
          {t('方位角')} {Math.round(direction.azimuth) % 360}° · {t('高度角')}{' '}
          {Math.round(direction.altitude)}°
        </output>
        {!sandbox && (
          <section className="polaris-guide">
            <button
              type="button"
              className="detail-toggle"
              aria-expanded={polarisGuide}
              aria-controls={polarisPanelId}
              onClick={() => onPolarisGuideChange(!polarisGuide)}
            >
              {t('从北斗寻找北极星')}
            </button>
            <div id={polarisPanelId} hidden={!polarisGuide}>
              <p className="little-note">
                {t(
                  '从北斗斗口的天璇指向天枢，沿虚线再延伸约五倍间距，就到小熊座尾端的北极星附近。',
                )}
              </p>
              {Array.isArray(polarisStatus) ? (
                <>
                  <ol className="little-note polaris-guide-steps">
                    {polarisGuideStars.map((star, index) => (
                      <li key={star.id}>
                        <strong>{t(star.name)}</strong>
                        {' · '}
                        {t(polarisStarStates[polarisStatus[index]])}
                      </li>
                    ))}
                  </ol>
                  <button
                    type="button"
                    className="jump-button"
                    disabled={polarisStatus.every(
                      (state) => state === 'belowHorizon',
                    )}
                    onClick={() => {
                      if (sensor.enabled) sensor.stop();
                      onCenterPolarisGuide();
                      if (
                        window.matchMedia(
                          '(max-width: 600px), (max-height: 600px)',
                        ).matches
                      ) {
                        setCollapsed(true);
                        collapseButton.current?.focus({ preventScroll: true });
                      }
                    }}
                  >
                    {t('转向指引星区')}
                  </button>
                </>
              ) : (
                <output className="little-note">
                  {t(
                    polarisStatus === 'loading'
                      ? '正在加载指极星数据…'
                      : '指极星数据暂不可用。',
                  )}
                </output>
              )}
              {location.latitude < 0 && (
                <p className="little-note">
                  {t(
                    '这条路线适用于北方天空。南半球大多数地点的北极星在地平线下。',
                  )}
                </p>
              )}
              <p className="little-note">
                {t(
                  '北极星在当前时代接近北天极。星位采用 J2000 亮星表及自行；虚线只指向大致方向。地平线与画幅状态供模拟参考。',
                )}
              </p>
            </div>
          </section>
        )}
        {!sandbox && (
          <div className="ground-target">
            <label htmlFor={targetIdInput}>{t('查找天体')}</label>
            <select
              id={targetIdInput}
              value={targetId}
              onChange={(event) => setTargetId(event.target.value)}
            >
              <option value="" disabled>
                {t('选择天体')}
              </option>
              {groundBodies.map((body) => (
                <option key={body.id} value={body.id}>
                  {t(body.name)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="jump-button"
              disabled={!target}
              onClick={() => {
                if (!target) return;
                if (sensor.enabled) sensor.stop();
                onPointAt(target.id);
              }}
            >
              {t('将视野对准目标')}
            </button>
            {heading && (
              <p className="little-note ground-target-direction">
                {t('方位角')} {Math.round(heading.azimuth) % 360}° ·{' '}
                {t('高度角')} {Math.round(heading.altitude)}°
                {heading.belowHorizon && <> · {t('当前位于地平线以下')}</>}
              </p>
            )}
          </div>
        )}
        <section className="ground-guide-legend" aria-label={t('天空参考线')}>
          <span>
            <i className="ground-guide-swatch horizon" aria-hidden="true" />
            {t('本地地平线')}
          </span>
          <span>
            <i className="ground-guide-swatch ecliptic" aria-hidden="true" />
            {t('黄道参考线')}
          </span>
        </section>
        <p className="little-note ground-guide-note">
          {t(
            '黄道线采用固定 J2000 黄道参考平面，仅供识别天空方向，并非太阳的精密视运动轨迹。',
          )}
        </p>
        {twilight ? (
          <output className="little-note ground-twilight-status">
            {t('太阳中心高度')} {twilight.altitude.toFixed(1)}° ·{' '}
            {t(twilight.stage)}
          </output>
        ) : (
          <p className="little-note">{t('沙盘不提供真实太阳暮光阶段。')}</p>
        )}
        {sandbox && (
          <p className="little-note">
            {t('显示沙盘中的天体；返回总览可继续调整参数。')}
          </p>
        )}
        <details>
          <summary className="detail-toggle">
            {t(
              source === 'fallback'
                ? '参考位置 · 定位与朝向'
                : '观测位置与朝向',
            )}
          </summary>
          <ObserverLocation
            time={time}
            location={location}
            source={source}
            onChange={onChange}
          />
          {twilight && (
            <p className="little-note">
              {t(
                '太阳中心的未折射几何高度；0°不同于考虑太阳上缘与折射的日出日落。星空保留教学显示；月光、天气、光污染和地形会影响现场可见性。',
              )}
            </p>
          )}
          {source === 'fallback' && (
            <p className="little-note">
              {t('当前为北京参考位置，请定位或设置实际观测地点。')}
            </p>
          )}
          {sensor.enabled && (
            <label className="ground-correction">
              {t('方位校正（度）')}
              <input
                type="number"
                min={-180}
                max={180}
                step={0.5}
                value={sensor.correction}
                onChange={(event) => {
                  const n = Number(event.target.value);
                  if (Number.isFinite(n) && Math.abs(n) <= 180)
                    sensor.setCorrection(n);
                }}
              />
            </label>
          )}
          {sandbox && (
            <p className="little-note">
              {t(
                '天空随模拟地球的位置、自转和轴倾角变化，不对应真实星空。自转按模拟时间计算，高流速下可能快于屏幕刷新。',
              )}
            </p>
          )}
          {!sandbox && (
            <p className="little-note">
              <strong>{t('手机操作')}</strong> ·{' '}
              {t(
                '手机背面朝向要看的天空。可用已知星体微调方位；指南针精度受设备和周围磁场影响。拖动转向，双指或滚轮缩放。',
              )}
            </p>
          )}
          <p className="little-note">
            <strong>{t('桌面操作')}</strong> · {t('拖动转向')} · {t('滚轮缩放')}{' '}
            · {t('方向键转向')}
          </p>
          <p className="little-note">
            {t(
              '画面使用理想几何地平线，不考虑当地地形和建筑遮挡；地平线上方也不保证现场可见。星空保留教学显示，不模拟天气、光污染和大气折射。',
            )}
          </p>
        </details>
      </div>
    </section>
  );
}
