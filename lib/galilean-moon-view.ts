import {
  AstroTime,
  BaryState,
  Body,
  CorrectLightTravel,
  JupiterMoons,
  KM_PER_AU,
  RAD2DEG,
  Vector,
} from 'astronomy-engine';
import { moonRadii } from './eclipse-shadows';
import { validTime } from './simulation-time';
import { bodies } from './solar';

const ARCSEC_PER_RADIAN = RAD2DEG * 3600;
const jupiterRadiusKm = bodies.find(({ id }) => id === 'jupiter')!.radius;
const moons = [
  ['io', 'Io', '木卫一'],
  ['europa', 'Europa', '木卫二'],
  ['ganymede', 'Ganymede', '木卫三'],
  ['callisto', 'Callisto', '木卫四'],
] as const;

export function galileanMoonView(time: number) {
  if (!validTime(time)) return null;

  // Keep Earth at reception and backdate each target independently in EQJ.
  // Barycentric positions account for the Sun's motion during light travel.
  const reception = new AstroTime(new Date(time));
  const earth = BaryState(Body.Earth, reception);
  const jupiterAt = (t: AstroTime) => BaryState(Body.Jupiter, t);
  const jupiter = CorrectLightTravel((t) => {
    const { x, y, z } = jupiterAt(t);
    return new Vector(x - earth.x, y - earth.y, z - earth.z, t);
  }, reception);

  const distance = jupiter.Length();
  const equatorial = Math.hypot(jupiter.x, jupiter.y);
  const cosRa = jupiter.x / equatorial;
  const sinRa = jupiter.y / equatorial;
  const sinDec = jupiter.z / distance;
  const cosDec = equatorial / distance;
  // Circular approximation using Jupiter's mean radius.
  const radius = Math.asin(jupiterRadiusKm / (KM_PER_AU * distance));

  return {
    radius: radius * ARCSEC_PER_RADIAN,
    moons: moons.map(([key, name, label]) => {
      const moon = CorrectLightTravel((t) => {
        const { x, y, z } = jupiterAt(t);
        const offset = JupiterMoons(t)[key];
        return new Vector(
          x - earth.x + offset.x,
          y - earth.y + offset.y,
          z - earth.z + offset.z,
          t,
        );
      }, reception);
      const eastward = -sinRa * moon.x + cosRa * moon.y;
      const radialInEquator = cosRa * moon.x + sinRa * moon.y;
      const northward = cosDec * moon.z - sinDec * radialInEquator;
      const forward = cosDec * radialInEquator + sinDec * moon.z;
      const separation = Math.atan2(Math.hypot(eastward, northward), forward);
      const moonDistance = moon.Length();
      const moonRadius = Math.asin(
        moonRadii[name] / (KM_PER_AU * moonDistance),
      );
      const behind = moonDistance > distance;
      const overlap =
        separation >= radius + moonRadius
          ? 'clear'
          : !behind
            ? 'in-front'
            : separation <= radius - moonRadius
              ? 'hidden'
              : 'partly-hidden';
      return {
        key,
        label,
        east: Math.atan2(eastward, forward) * ARCSEC_PER_RADIAN,
        north: Math.atan2(northward, forward) * ARCSEC_PER_RADIAN,
        separation: separation * ARCSEC_PER_RADIAN,
        overlap,
      } as const;
    }),
  };
}
