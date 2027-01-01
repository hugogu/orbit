import { Body, RotationAxis } from 'astronomy-engine';
import { Vector3 } from 'three';
import { moonRadii } from './eclipse-shadows';
import { sceneVector } from './ephemeris';
import { orbitingMoons } from './moon-orbits';
import { moonSemimajorKm, moonVectorKm } from './satellite-elements';
import { bodies } from './solar';

const charon = orbitingMoons.find((moon) => moon.id === 'moon-charon')!;
const pluto = bodies.find((body) => body.id === 'pluto')!;

// JPL PLU060 GM values, in km³/s². Their ratio equals the mass ratio.
export const plutoCharonGm = { pluto: 869.3, charon: 106.1 };
const totalGm = plutoCharonGm.pluto + plutoCharonGm.charon;
const charonMassFraction = plutoCharonGm.charon / totalGm;
const plutoMassFraction = 1 - charonMassFraction;
const separationKm = moonSemimajorKm(charon);

export const plutoCharonChart = {
  pluto: { orbitKm: separationKm * charonMassFraction, radiusKm: pluto.radius },
  charon: {
    orbitKm: separationKm * plutoMassFraction,
    radiusKm: moonRadii.Charon,
  },
};

// Look down the fixed Pluto pole used by Charon's mean elements. The chart's
// rightward direction is the model's Pluto-to-Charon vector at J2000.
const chartRight = moonVectorKm(charon, 0).normalize();
const pole = new Vector3(...sceneVector(RotationAxis(Body.Pluto, 0).north));
const chartUp = pole.cross(chartRight).normalize();

/** Positions in the orbital plane, in km from the two-body barycenter. */
export function plutoCharonAt(days: number) {
  const relative = moonVectorKm(charon, days);
  const x = relative.dot(chartRight);
  const y = relative.dot(chartUp);
  return {
    pluto: { x: -charonMassFraction * x, y: -charonMassFraction * y },
    charon: { x: plutoMassFraction * x, y: plutoMassFraction * y },
  };
}
