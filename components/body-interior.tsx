'use client';

import { Box, ChevronLeft, RotateCcw } from 'lucide-react';
import type { RefObject } from 'react';
import type { InteriorLayer } from '../lib/body-interiors';
import { useI18n } from '../lib/i18n/provider';

export function InteriorButton({ onOpen }: { onOpen: () => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="secondary-action interior-open"
      onClick={onOpen}
    >
      <Box size={16} aria-hidden="true" />
      {t('3D 内部结构')}
    </button>
  );
}

export type InteriorView = { selected: number; amount: number; reset: number };

export default function BodyInterior({
  name,
  layers,
  view,
  space,
  onChange,
  onExit,
}: {
  name: string;
  layers: readonly InteriorLayer[];
  view: InteriorView;
  space: RefObject<HTMLDivElement | null>;
  onChange: (view: InteriorView) => void;
  onExit: () => void;
}) {
  const { t } = useI18n();
  const layer = layers[view.selected];
  const setAmount = (amount: number) => onChange({ ...view, amount });
  return (
    <section className="interior-mode" aria-label={t('3D 内部结构')}>
      <header>
        <button type="button" className="glass" onClick={onExit}>
          <ChevronLeft size={16} />
          {t('退出')}
        </button>
        <h2>{t('{{name}} · 内部结构', { name: t(name) })}</h2>
        <button
          type="button"
          className="glass"
          aria-label={t('重置视角')}
          title={t('重置视角')}
          onClick={() => onChange({ ...view, reset: view.reset + 1 })}
        >
          <RotateCcw size={16} />
        </button>
      </header>
      <div ref={space} className="interior-space" />
      <div className="interior-tools">
        <p>{t('拖动旋转，点选各层')}</p>
        <div className="interior-controls glass">
          <button type="button" onClick={() => setAmount(0)}>
            {t('剖面')}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            aria-label={t('分层间距')}
            value={view.amount}
            onChange={(event) => setAmount(event.target.valueAsNumber)}
          />
          <button type="button" onClick={() => setAmount(100)}>
            {t('拆解')}
          </button>
        </div>
      </div>
      <aside className="interior-guide glass">
        <div className="interior-layers">
          {layers.map(({ name, color }, index) => (
            <button
              key={name}
              type="button"
              aria-pressed={view.selected === index}
              onClick={() => onChange({ ...view, selected: index })}
            >
              <i style={{ backgroundColor: color }} />
              {t(name)}
            </button>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <h3 style={{ color: layer.color }}>{t(layer.name)}</h3>
          <p>{t(layer.description)}</p>
          <p>{t(layer.detail)}</p>
        </div>
        <small>{t('分层和颜色为示意，厚度不按比例。')}</small>
      </aside>
    </section>
  );
}
