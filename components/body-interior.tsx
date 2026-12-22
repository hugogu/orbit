'use client';

import { Box, X, RotateCcw } from 'lucide-react';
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
  panel,
  compact,
  onChange,
  onExit,
}: {
  name: string;
  layers: readonly InteriorLayer[];
  view: InteriorView;
  panel: RefObject<HTMLElement | null>;
  compact: boolean;
  onChange: (view: InteriorView) => void;
  onExit: () => void;
}) {
  const { t } = useI18n();
  const layer = layers[view.selected];
  const setAmount = (amount: number) => onChange({ ...view, amount });
  const description = (
    <div className="interior-description" aria-live="polite" aria-atomic="true">
      <h3 style={{ color: layer.color }}>{t(layer.name)}</h3>
      <p>{t(layer.description)}</p>
      <p>{t(layer.detail)}</p>
      <small>{t('分层和颜色为示意，厚度不按比例。')}</small>
    </div>
  );
  return (
    <section
      ref={panel}
      className={`interior-guide glass ${compact ? 'interior-compact' : 'info-panel'}`}
      aria-label={t('3D 内部结构')}
    >
      <header>
        <h2>{t('{{name}} · 内部结构', { name: t(name) })}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label={t('重置视角')}
          title={t('重置视角')}
          onClick={() => onChange({ ...view, reset: view.reset + 1 })}
        >
          <RotateCcw size={16} />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label={t('退出')}
          title={t('退出')}
          onClick={onExit}
        >
          <X size={18} />
        </button>
      </header>
      <div className="interior-controls">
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
      <p className="interior-hint">{t('拖动旋转，点选各层')}</p>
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
      {compact ? (
        <details>
          <summary>{t(layer.name)}</summary>
          {description}
        </details>
      ) : (
        description
      )}
    </section>
  );
}
