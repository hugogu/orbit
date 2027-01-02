import { MathUtils, Vector3 } from 'three';
import { bodyOrientation } from './ephemeris';
import { orbitingMoons } from './moon-orbits';
import { moonSemimajorKm, moonVectorKm } from './satellite-elements';
import { DAY_MS, J2000_MS, validTime } from './simulation-time';
import { bodies } from './solar';

const mars = bodies.find(({ id }) => id === 'mars')!;
const phobos = orbitingMoons.find(({ id }) => id === 'moon-phobos')!;
const deimos = orbitingMoons.find(({ id }) => id === 'moon-deimos')!;
const reference = new Vector3(1, 0, 0).applyQuaternion(
  bodyOrientation('mars', 0),
);

export const marsRadiusKm = mars.radius;
export const phobosOrbitSemimajorKm = moonSemimajorKm(phobos);

function primeMeridian(days: number) {
  return new Vector3(1, 0, 0).applyQuaternion(bodyOrientation('mars', days));
}

/** Inertial longitude rate about the same pole for both the ground and the moon. */
function rate(before: Vector3, after: Vector3, north: Vector3) {
  before.projectOnPlane(north);
  after.projectOnPlane(north);
  const radians = Math.atan2(
    north.dot(before.clone().cross(after)),
    before.dot(after),
  );
  return MathUtils.radToDeg(radians) * 30; // Two minutes, expressed in degrees per Earth hour.
}

/** Geometric alt-az components for a spherical Mars observer on the prime meridian at 0° latitude. */
export function marsMoonHorizon(
  time: number,
  moonName: 'Phobos' | 'Deimos' = 'Phobos',
) {
  if (!validTime(time)) return null;
  const moon = moonName === 'Phobos' ? phobos : deimos;
  const days = (time - J2000_MS) / DAY_MS;
  const rotation = bodyOrientation('mars', days);
  const zenith = new Vector3(1, 0, 0).applyQuaternion(rotation);
  const north = new Vector3(0, 1, 0).applyQuaternion(rotation);
  const east = north.clone().cross(zenith);

  const observer = zenith.clone().multiplyScalar(marsRadiusKm);
  const position = moonVectorKm(moon, days);
  const lineOfSight = position.clone().sub(observer);
  const eastKm = lineOfSight.dot(east);
  const upKm = lineOfSight.dot(zenith);
  const altitude = MathUtils.radToDeg(
    Math.atan2(upKm, Math.hypot(eastKm, lineOfSight.dot(north))),
  );

  // Hold the view above the north pole with a fixed inertial heading. The
  // observer moves with the planet while the local horizon rotates with it.
  const viewX = reference.clone().projectOnPlane(north).normalize();
  const viewY = viewX.clone().cross(north);
  const project = (v: Vector3) => ({ x: v.dot(viewX), y: v.dot(viewY) });

  const minute = 1 / 1440;
  const spinRate = rate(
    primeMeridian(days - minute),
    primeMeridian(days + minute),
    north,
  );
  const orbitRate = rate(
    moonVectorKm(moon, days - minute),
    moonVectorKm(moon, days + minute),
    north,
  );

  return {
    observer: project(observer),
    moon: project(position),
    altitude,
    eastKm,
    spinRate,
    orbitRate,
  };
}
