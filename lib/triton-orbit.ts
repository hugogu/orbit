import { MathUtils, Vector3 } from 'three';
import { bodyOrientation } from './ephemeris';
import { orbitingMoons } from './moon-orbits';
import { moonSemimajorKm, moonStateKm } from './satellite-elements';
import { DAY_MS, J2000_MS, validTime } from './simulation-time';

const triton = orbitingMoons.find((moon) => moon.id === 'moon-triton')!;
const orbitRadiusKm = moonSemimajorKm(triton);

/** Signed cosine between the orbit pole and the planet's positive spin pole. */
export function orbitPoleCosine(
  position: Vector3,
  velocity: Vector3,
  spinPole: Vector3,
) {
  const orbitPole = position.clone().cross(velocity);
  const lengths = orbitPole.length() * spinPole.length();
  return lengths > 0
    ? MathUtils.clamp(orbitPole.dot(spinPole) / lengths, -1, 1)
    : null;
}

export function tritonOrbitAt(time: number, viewFromSouth: boolean) {
  if (!validTime(time)) return null;
  const days = (time - J2000_MS) / DAY_MS;
  const orientation = bodyOrientation('neptune', days);
  // For Neptune the IAU north pole is also the positive spin pole.
  const spinPole = new Vector3(0, 1, 0).applyQuaternion(orientation);
  const meridian = new Vector3(1, 0, 0).applyQuaternion(orientation);
  const { position, velocity } = moonStateKm(triton, days);
  const cosine = orbitPoleCosine(position, velocity, spinPole);
  if (cosine === null) return null;

  // Screen up is the J2000 ecliptic north projected onto Neptune's equator.
  // Keep it fixed when crossing to the other pole, so only screen X reverses.
  const right = new Vector3(0, 1, 0).cross(spinPole).normalize();
  const up = spinPole.clone().cross(right);
  if (viewFromSouth) right.negate();
  const project = (v: Vector3) => ({ x: right.dot(v), y: -up.dot(v) });
  const direction = (v: Vector3) => {
    const { x, y } = project(v);
    return Math.atan2(y, x);
  };
  const majorAxis = spinPole.clone().cross(position.clone().cross(velocity));
  return {
    inclination: MathUtils.radToDeg(Math.acos(cosine)),
    retrograde: cosine < 0,
    // Triton's fixed model is circular. In this pole-on projection the
    // circle's minor-to-major axis ratio is the absolute pole cosine.
    orbitAspect: Math.abs(cosine),
    orbitAngle: direction(majorAxis),
    spin: {
      ...project(meridian),
      angle: direction(spinPole.clone().cross(meridian)),
    },
    moon: {
      ...project(position.divideScalar(orbitRadiusKm)),
      angle: direction(velocity),
    },
  };
}
