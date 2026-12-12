/** PDS centre radii and representative widths in km. */
export const EPSILON_RING = {
  radiusKm: 51149,
  widthKm: 58.1,
  illustratedWidth: 0.019,
  source: 'https://pds-rings.seti.org/uranus/uranus_rings_table.html',
} as const;

// The last two columns control the illustration. Keep the gaps between groups
// and the contrast between the faint inner rings and the dense epsilon ring.
export const uranusRings = [
  // name, radius (km), width (km), illustrated width (planet radii), opacity
  ['zeta', 39600, 3500, null, 0.045],
  ['six', 41838, 1.53, 0.005, 0.28],
  ['five', 42234, 2.28, 0.006, 0.38],
  ['four', 42571, 2.33, 0.005, 0.31],
  ['alpha', 44718, 8.46, 0.01, 0.62],
  ['beta', 45661, 9.49, 0.011, 0.54],
  ['eta', 47176, 1.6, 0.005, 0.28],
  ['gamma', 47627, 2.15, 0.006, 0.38],
  ['delta', 48300, 4.6, 0.008, 0.5],
  ['lambda', 50024, 2.3, 0.007, 0.19],
  [
    'epsilon',
    EPSILON_RING.radiusKm,
    EPSILON_RING.widthKm,
    EPSILON_RING.illustratedWidth,
    0.86,
  ],
] as const;

/** The outermost modelled ring sets the extent of the annulus. */
export function epsilonRingRadii(
  bodySize: number,
  bodyRadiusKm: number,
  realSizes: boolean,
) {
  const centre = (EPSILON_RING.radiusKm / bodyRadiusKm) * bodySize;
  const width = realSizes
    ? EPSILON_RING.widthKm / bodyRadiusKm
    : EPSILON_RING.illustratedWidth;
  const halfWidth = (width * bodySize) / 2;
  return { inner: centre - halfWidth, outer: centre + halfWidth };
}
