import {
  AstroTime,
  Body,
  Equator,
  Observer,
  RotateVector,
  Rotation_HOR_EQJ,
  Vector,
} from 'astronomy-engine';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { astroBodies, sceneVector } from './ephemeris';
import { bodies, type ScaleMode } from './solar';
import type { SkyLocation } from './sky-events';
import { AU_KM } from './eclipse-shadows';

export const groundBodies = [
  ...bodies.filter((body) => body.id !== 'earth'),
  {
    id: 'moon-moon',
    name: '月球',
    radius: 1737.4,
    texture: 'moon',
    color: '#d8d6cf',
  },
];

/** Geometric heading of a scene vector in the observer's local frame. */
export function groundVectorDirection(
  vector: Vector3,
  frame: ReturnType<typeof horizonFrame>,
) {
  const east = vector.dot(frame.east);
  const north = -vector.dot(frame.south);
  const up = vector.dot(frame.up);
  return {
    azimuth: ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360,
    altitude: (Math.atan2(up, Math.hypot(east, north)) * 180) / Math.PI,
    belowHorizon: up < 0,
  };
}

/** Heading of the camera's centre ray in local east-up-south axes. */
export function groundViewDirection(attitude: Quaternion) {
  const { x, y, z, w } = attitude;
  const forwardX = -2 * (x * z + y * w);
  const forwardY = 2 * (x * w - y * z);
  const forwardZ = 2 * (x * x + y * y) - 1;
  return {
    azimuth: ((Math.atan2(forwardX, -forwardZ) * 180) / Math.PI + 360) % 360,
    altitude: (Math.asin(Math.max(-1, Math.min(1, forwardY))) * 180) / Math.PI,
  };
}

/** Local axes are east, zenith, south: a camera looking down -Z faces north. */
export function horizonFrame(days: number, location: SkyLocation) {
  const time = new AstroTime(days);
  const rotation = Rotation_HOR_EQJ(
    time,
    new Observer(location.latitude, location.longitude, location.height),
  );
  const axis = (x: number, y: number, z: number) =>
    new Vector3(
      ...sceneVector(RotateVector(rotation, new Vector(x, y, z, time))),
    );
  const east = axis(0, -1, 0),
    up = axis(0, 0, 1),
    south = axis(-1, 0, 0);
  return {
    east,
    up,
    south,
    rotation: new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(east, up, south),
    ),
  };
}

/** Observer-centred, light-time/aberration-corrected vectors in the star field's fixed frame. */
export function groundBodyVector(
  id: string,
  days: number,
  location: SkyLocation,
) {
  const equatorial = Equator(
    astroBodies[id] ?? Body.Moon,
    days,
    new Observer(location.latitude, location.longitude, location.height),
    false,
    true,
  );
  return new Vector3(...sceneVector(equatorial.vec));
}

/** Unrefracted altitude of the Sun's centre, in degrees. */
export function solarTwilight(days: number, location: SkyLocation) {
  const altitude = altitudeFromDirectionCosine(
    groundBodyVector('sun', days, location)
      .normalize()
      .dot(horizonFrame(days, location).up),
  );
  return { altitude, stage: twilightStage(altitude) };
}

export function altitudeFromDirectionCosine(cosine: number) {
  return (Math.asin(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
}

export function twilightStage(altitude: number) {
  return altitude >= 0
    ? '太阳中心在地平线上方'
    : altitude >= -6
      ? '民用暮光'
      : altitude >= -12
        ? '航海暮光'
        : altitude >= -18
          ? '天文暮光'
          : '太阳低于负十八度';
}

/** Both layouts preserve angular size and direction. Only depth is compressed. */
export function groundBodyDisplay(
  id: string,
  vector: Vector3,
  scale: ScaleMode,
  realSizes: boolean,
  radiusKm = groundBodies.find((body) => body.id === id)!.radius,
) {
  const distanceAU = Math.max(vector.length(), 1e-12);
  const distance =
    scale === 'distance' ? distanceAU * 100 : 100 + Math.log1p(distanceAU) * 20;
  const physicalAngle = Math.asin(Math.min(1, radiusKm / (distanceAU * AU_KM)));
  const angle = realSizes
    ? physicalAngle
    : Math.max(
        physicalAngle * 10,
        ((id === 'sun' || id === 'moon-moon' ? 0 : 0.35) * Math.PI) / 180,
      );
  return {
    position: vector.clone().setLength(distance),
    radius: distance * Math.sin(Math.min(Math.PI / 2, angle)),
  };
}
