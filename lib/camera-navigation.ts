import type { ScaleMode } from './solar';

type CameraNavigation = {
  selected: string | null;
  reset: number;
  view: number;
  top: boolean;
  scale: ScaleMode;
  realSizes: boolean;
  systemView: boolean;
};

/** Comet nuclei keep a fixed display size even when other bodies are to scale.
 * A kilometre-sized near plane there collapses foreground and sky depth. */
export function cameraLimits(
  {
    selected,
    realSizes,
    cometId,
    sandbox,
  }: Pick<CameraNavigation, 'selected' | 'realSizes'> & {
    cometId: string | null;
    sandbox?: object | null;
  },
  radius: number,
  asteroid: boolean,
) {
  // A tenth of the Moon's radius leaves room for its exaggerated relief.
  const lunarCloseUp = selected === 'moon-moon' && !sandbox;
  return selected &&
    selected !== cometId &&
    (lunarCloseUp || realSizes || asteroid)
    ? {
        minDistance: radius * (lunarCloseUp ? 1.1 : 1.2),
        near: Math.max(1e-10, radius * 0.01),
      }
    : { minDistance: 1, near: 0.05 };
}

/** Only navigation requests start a flight; viewport changes keep the pose. */
export function cameraNavigationChanged(
  previous: CameraNavigation | null,
  current: CameraNavigation,
): boolean {
  return (
    !previous ||
    current.selected !== previous.selected ||
    current.reset !== previous.reset ||
    current.view !== previous.view ||
    current.top !== previous.top ||
    current.scale !== previous.scale ||
    current.realSizes !== previous.realSizes ||
    current.systemView !== previous.systemView
  );
}
