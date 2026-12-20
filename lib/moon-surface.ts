import { Matrix4, Quaternion, Vector3 } from 'three';
import { bodyOrientation, sceneDirection } from './ephemeris';
import type { OrbitingMoon } from './moon-orbits';
import { datedMoonOffset } from './satellite-elements';

// Mars moon diameters in km, long/intermediate/short (Murchie et al.,
// Phobos and Deimos, Asteroids IV, table reproduced in NASA/NASEM 2019).
// Nereid uses an illustrative ellipsoid and K2's double-peaked period.
// https://doi.org/10.1093/mnras/stw081
const axes: Record<string, [number, number, number]> = {
  Phobos: [26.06, 22.8, 18.28],
  Deimos: [15, 12.1, 10.4],
  Nereid: [1.12, 1, 0.88],
};

export function moonShape(name: string) {
  const [a, b, c] = axes[name] ?? [1, 1, 1];
  return new Vector3(a, c, b).divideScalar(Math.cbrt(a * b * c));
}

/** The lunar globe uses its ephemeris. Other poles are schematic, fixed to
 * the epoch orbit plane so a world-up singularity cannot roll the map. */
export function createMoonOrientation(moon: OrbitingMoon) {
  if (moon.en === 'Phoebe') {
    // NAIF pck00011, body 609. This distant moon is not tidally locked.
    const rad = Math.PI / 180;
    const ra = 356.9 * rad;
    const dec = 77.8 * rad;
    const pole = new Vector3(
      ...sceneDirection(
        Math.cos(dec) * Math.cos(ra),
        Math.cos(dec) * Math.sin(ra),
        Math.sin(dec),
      ),
    );
    const node = new Vector3(...sceneDirection(-Math.sin(ra), Math.cos(ra), 0));
    const basis = new Matrix4().makeBasis(node, pole, node.clone().cross(pole));
    const initial = new Quaternion().setFromRotationMatrix(basis);
    const up = new Vector3(0, 1, 0);
    return (days: number, _offset: Vector3, rotation: Quaternion) =>
      rotation
        .setFromAxisAngle(up, ((178.58 + 931.639 * days) % 360) * rad)
        .premultiply(initial);
  }

  if (moon.en === 'Moon')
    return (days: number, _offset: Vector3, rotation: Quaternion) =>
      rotation.copy(bodyOrientation(moon.id, days));

  const pole = new Vector3(...datedMoonOffset(moon, 0, 'illustrated'))
    .cross(
      new Vector3(...datedMoonOffset(moon, moon.period / 4, 'illustrated')),
    )
    .normalize();
  // North-up maps of retrograde systems use the opposite orbital pole.
  if (moon.parentId === 'uranus' || moon.en === 'Triton') pole.negate();
  if (moon.en === 'Nereid') {
    const up = new Vector3(0, 1, 0);
    const tilt = new Quaternion().setFromUnitVectors(up, pole);
    const period = 11.594 / 24;
    return (days: number, _offset: Vector3, rotation: Quaternion) =>
      rotation
        .setFromAxisAngle(up, 2 * Math.PI * ((days % period) / period))
        .premultiply(tilt);
  }

  const x = new Vector3(),
    y = new Vector3(),
    z = new Vector3();
  const basis = new Matrix4();
  return (_days: number, offset: Vector3, rotation: Quaternion) => {
    // SphereGeometry centres the map (longitude zero) on +X. Keep that
    // meridian facing the parent, with +Y perpendicular to the current radius.
    x.copy(offset).normalize().negate();
    z.crossVectors(x, pole).normalize();
    y.crossVectors(z, x);
    return rotation.setFromRotationMatrix(basis.makeBasis(x, y, z));
  };
}
