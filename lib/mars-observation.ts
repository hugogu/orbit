import { Body, Illumination, KM_PER_AU } from 'astronomy-engine';
import { bodies } from './solar';

const radiusKm = bodies.find((body) => body.id === 'mars')!.radius;
const lightSpeedKmPerSecond = 299_792.458;

export function oneWayLightSeconds(distanceKm: number) {
  return distanceKm / lightSpeedKmPerSecond;
}

export function lightTimeMinutesSeconds(seconds: number) {
  const rounded = Math.round(seconds);
  return { minutes: Math.floor(rounded / 60), seconds: rounded % 60 };
}

/** Apparent spherical disc at Earth's centre, using light-time corrected ephemeris. */
export function marsObservation(time: number) {
  const distanceAu = Illumination(Body.Mars, new Date(time)).geo_dist;
  const distanceKm = distanceAu * KM_PER_AU;
  const diameterArcsec =
    2 * Math.atan(radiusKm / distanceKm) * (180 / Math.PI) * 3600;
  return { distanceAu, distanceKm, diameterArcsec, lightSeconds: oneWayLightSeconds(distanceKm) };
}
