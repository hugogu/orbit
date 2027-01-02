import { AstroTime, Body, RotationAxis } from 'astronomy-engine';
import { Vector3 } from 'three';
import { preciseMoonVector } from './ephemeris';
import { DAY_MS, J2000_MS, MAX_TIME, validTime } from './simulation-time';

const fullTurn = 2 * Math.PI;

// L1.2 mean rates (radians per TT day) from Astronomy Engine's JupiterMoons
// model. They identify whole turns even on seeks spanning centuries. The
// fractional turn comes from the modeled position, including perturbations.
const moons = [
  { id: 'io', name: '木卫一', modelName: 'Io', rate: 3.5515522861824 },
  {
    id: 'europa',
    name: '木卫二',
    modelName: 'Europa',
    rate: 1.7693227111234699,
  },
  {
    id: 'ganymede',
    name: '木卫三',
    modelName: 'Ganymede',
    rate: 0.878207923589328,
  },
] as const;

const axis = RotationAxis(Body.Jupiter, 0);
const rightAscension = (axis.ra * Math.PI) / 12;
const reference = new Vector3(
  -Math.sin(rightAscension),
  Math.cos(rightAscension),
  0,
);
const north = new Vector3(axis.north.x, axis.north.y, axis.north.z).normalize();
const tangent = north.clone().cross(reference);

function anglesAt(time: AstroTime) {
  return moons.map(({ modelName }) => {
    const { x, y, z } = preciseMoonVector(modelName, time.ut)!;
    const position = new Vector3(x, y, z);
    return Math.atan2(position.dot(tangent), position.dot(reference));
  });
}

export const ganymedeExampleDays = 7.155;
const exampleDuration = ganymedeExampleDays * DAY_MS;

export function galileanExampleTime(start: number) {
  return (
    start +
    (start + exampleDuration <= MAX_TIME ? exampleDuration : -exampleDuration)
  );
}

export function galileanResonanceAt(startMs: number, timeMs: number) {
  if (!validTime(startMs) || !validTime(timeMs)) return null;
  const start = new AstroTime((startMs - J2000_MS) / DAY_MS);
  const time = new AstroTime((timeMs - J2000_MS) / DAY_MS);
  const startAngles = anglesAt(start);
  const angles = anglesAt(time);

  return moons.map(({ id, name, rate }, index) => {
    const angle = angles[index];
    const difference = (angle - startAngles[index]) / fullTurn;
    const meanTurns = ((time.tt - start.tt) * rate) / fullTurn;
    return {
      id,
      name,
      angle,
      turns: difference + Math.round(meanTurns - difference),
    };
  });
}
