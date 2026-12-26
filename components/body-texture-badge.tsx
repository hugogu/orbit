'use client';
import { useI18n } from '../lib/i18n/provider';
import { textureResolutionLabel } from '../lib/texture-quality';

export default function BodyTextureBadge({ width }: { width?: number }) {
  const { t } = useI18n();
  if (!width) return null;
  return (
    <output className="type-chip body-texture-badge">
      {t('贴图 {{resolution}}', { resolution: textureResolutionLabel(width) })}
    </output>
  );
}
