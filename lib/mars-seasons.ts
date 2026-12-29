import { Body, HelioState, RotationAxis } from 'astronomy-engine';
import { Vector3 } from 'three';
import { validTime } from './simulation-time';

const seasons = ['spring', 'summer', 'autumn', 'winter'] as const;

export function marsSeasonsAt(time: number) {
  if (!validTime(time)) return null;

  const date = new Date(time);
  const state = HelioState(Body.Mars, date);
  const north = RotationAxis(Body.Mars, state.t).north;
  const position = new Vector3(state.x, state.y, state.z);
  const velocity = new Vector3(state.vx, state.vy, state.vz);
  // All vectors are in EQJ. The first node is where the Sun moves north
  // across the Martian equator; the orbit normal sets the positive direction.
  const orbitNorth = new Vector3().crossVectors(position, velocity).normalize();
  const equinox = new Vector3(north.x, north.y, north.z)
    .cross(orbitNorth)
    .normalize();
  const solstice = new Vector3().crossVectors(orbitNorth, equinox);
  const sun = position.negate();
  const angle =
    Math.atan2(sun.dot(solstice), sun.dot(equinox)) * (180 / Math.PI);
  const longitude = (angle + 360) % 360;
  const quarter = Math.floor(longitude / 90);

  return {
    longitude,
    north: seasons[quarter],
    south: seasons[(quarter + 2) % seasons.length],
  };
}
