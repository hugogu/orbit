import {
  Body,
  HelioVector,
  PlanetOrbitalPeriod,
  RotationAxis,
} from 'astronomy-engine';
import { Vector3 } from 'three';
import { bodyOrientation, sceneVector } from './ephemeris';
import { DAY_MS, J2000_MS, validTime } from './simulation-time';

const period = PlanetOrbitalPeriod(Body.Mercury);
const tau = 2 * Math.PI;

function orbitAt(time: number) {
  const days = (time - J2000_MS) / DAY_MS;
  const position = new Vector3(...sceneVector(HelioVector(Body.Mercury, days)));
  return {
    days,
    position,
    longitude: Math.atan2(-position.z, position.x) / tau,
  };
}

export function mercuryTwoOrbitTime(start: number) {
  const end = Math.round(start + 2 * period * DAY_MS);
  return validTime(start) && validTime(end) ? end : null;
}

/** Signed turns since the chosen start, independent of playback history. */
export function mercurySolarDayAt(start: number, time: number) {
  if (!validTime(start) || !validTime(time)) return null;
  const initial = orbitAt(start);
  const current = orbitAt(time);
  const days = current.days - initial.days;
  const wrapped = current.longitude - initial.longitude;
  // Use the mean period only to choose the whole-turn branch. Mercury's
  // eccentricity never moves its true longitude half a turn from the mean.
  const orbits = wrapped + Math.round(days / period - wrapped);
  const spins =
    (RotationAxis(Body.Mercury, current.days).spin -
      RotationAxis(Body.Mercury, initial.days).spin) /
    360;

  const orientation = bodyOrientation('mercury', current.days);
  const north = new Vector3(0, 1, 0).applyQuaternion(orientation);
  // Project the fixed J2000 equinox direction into Mercury's equator.
  const reference = new Vector3(1, 0, 0).projectOnPlane(north).normalize();
  const east = north.clone().cross(reference);
  const degrees = (v: Vector3) =>
    (Math.atan2(v.dot(east), v.dot(reference)) * 360) / tau;
  const meridian = degrees(new Vector3(1, 0, 0).applyQuaternion(orientation));
  const sun = degrees(current.position.negate());
  const solarLongitude = ((sun - meridian + 540) % 360) - 180;

  return { days, spins, orbits, meridian, sun, solarLongitude };
}
