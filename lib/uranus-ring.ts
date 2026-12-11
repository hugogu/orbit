/** NASA/PDS epsilon ring: centre radius and representative radial width in km. */
export const EPSILON_RING = {
  radiusKm: 51149,
  widthKm: 58.1,
  source: 'https://pds-rings.seti.org/uranus/uranus_rings_table.html',
} as const;

/** Local geometry follows the planet's authored sphere, before root scaling. */
export function epsilonRingRadii(
  bodySize: number,
  bodyRadiusKm: number,
  realSizes: boolean,
) {
  const centre = (EPSILON_RING.radiusKm / bodyRadiusKm) * bodySize;
  // The actual ring is subpixel in ordinary views. Keep its radius physical,
  // but make its illustrative width legible when true sizes are switched off.
  const width =
    (realSizes ? EPSILON_RING.widthKm / bodyRadiusKm : 0.045) * bodySize;
  return { inner: centre - width / 2, outer: centre + width / 2 };
}
