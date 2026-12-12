'use client';

import { Scaling, MoveHorizontal, TextCursorInput } from 'lucide-react';
import SettingRow from './setting-row';
import { useI18n } from '../lib/i18n/provider';
import type { ScaleMode } from '../lib/solar';
import { Switch } from './ui/switch';

export default function LayoutSettings({
  realSizes,
  ground = false,
  scale,
  distanceLocked,
  actionLabels,
  onRealSizesChange,
  onScaleChange,
  onActionLabelsChange,
}: {
  realSizes: boolean;
  ground?: boolean;
  scale: ScaleMode;
  distanceLocked: boolean;
  actionLabels: boolean;
  onRealSizesChange: (value: boolean) => void;
  onScaleChange: (value: ScaleMode) => void;
  onActionLabelsChange: (value: boolean) => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <SettingRow icon={Scaling}>
        <label htmlFor="real-sizes">{t('天体按真实大小比例')}</label>
        <Switch
          id="real-sizes"
          checked={realSizes}
          onCheckedChange={onRealSizesChange}
        />
      </SettingRow>
      <SettingRow icon={MoveHorizontal}>
        <label htmlFor="scale">{t('距离按真实比例')}</label>
        <Switch
          id="scale"
          checked={scale === 'distance'}
          disabled={distanceLocked}
          onCheckedChange={(value) =>
            onScaleChange(value ? 'distance' : 'illustrated')
          }
        />
      </SettingRow>
      <p className="model-note layout-note">
        {t(
          ground
            ? '地表模式中，真实大小显示实际视角大小；演示大小放大天体。真实距离保留观测者到天体的距离比例，关闭则压缩深度；两者都保持准确方位和所选视角大小。'
            : '大小与距离可分别设置；同时开启真实大小和真实距离时，太阳、行星、卫星与小行星会使用同一物理尺度。彗核形状使用公开模型或观测约束的明确近似；彗核表面、彗尾和光晕仍为示意。',
        )}
      </p>
      {!ground && (
        <p className="model-note layout-note">
          {t(
            '天王星的环带按实测半径绘制。演示大小会加宽 ε 环等窄环，真实大小采用各环的代表性宽度。亮度仅供示意。',
          )}
        </p>
      )}
      {distanceLocked && (
        <p className="model-note layout-note">
          {t('当前专题使用固定距离模式；返回自由探索后恢复你的偏好。')}
        </p>
      )}
      <SettingRow icon={TextCursorInput}>
        <label htmlFor="action-labels">{t('操作按钮显示文字')}</label>
        <Switch
          id="action-labels"
          checked={actionLabels}
          onCheckedChange={onActionLabelsChange}
        />
      </SettingRow>
      <p className="model-note layout-note">
        {t(
          '关闭后，近期天象、天象百科与天体信息按钮只保留图标，为场景让出空间；按钮名称仍保留在悬停提示与读屏软件中。',
        )}
      </p>
    </>
  );
}
