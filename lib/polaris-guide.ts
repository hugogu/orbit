import { Vector3 } from 'three';
import { namedStar } from './named-stars';
import { matchCatalogStars, type StarCatalog } from './star-catalog';

// SIMBAD J2000 coordinates identify the published BSC V/50 records by HR
// number. Resolve their positions and proper motion from the rendered catalog.
const { id, name, hr, ra, dec } = namedStar('polaris')!;
export const polarisGuideStars = [
  { id: 'merak', name: '天璇', hr: 4295, ra: 165.460319, dec: 56.382426 },
  { id: 'dubhe', name: '天枢', hr: 4301, ra: 165.931965, dec: 61.751035 },
  { id, name, hr, ra, dec },
];

export const polarisStarStates = {
  inFrame: '位于当前画面内',
  outOfFrame: '位于当前画面外',
  belowHorizon: '当前位于地平线以下',
  covered: '被画面中的天体遮挡',
} as const;

export type PolarisStarState = keyof typeof polarisStarStates;
export type PolarisGuideStatus = 'loading' | 'unavailable' | PolarisStarState[];

export function matchPolarisGuide(catalog: StarCatalog) {
  const matches = matchCatalogStars(catalog, polarisGuideStars);
  return matches.length === polarisGuideStars.length ? matches : [];
}

export function polarisStarState(
  direction: Vector3,
  up: Vector3,
  projected: Vector3,
  isOccluded: (direction: Vector3) => boolean,
): PolarisStarState {
  if (direction.dot(up) < 0) return 'belowHorizon';
  if (
    Math.abs(projected.z) >= 1 ||
    Math.abs(projected.x) >= 0.97 ||
    Math.abs(projected.y) >= 0.94
  )
    return 'outOfFrame';
  return isOccluded(direction) ? 'covered' : 'inFrame';
}

/** The extension follows the great circle through the two pointer stars. */
export function polarisPointerArc(
  merak: Vector3,
  dubhe: Vector3,
  polaris: Vector3,
) {
  return {
    axis: new Vector3().crossVectors(merak, dubhe).normalize(),
    separation: merak.angleTo(dubhe),
    extension: dubhe.angleTo(polaris),
  };
}
