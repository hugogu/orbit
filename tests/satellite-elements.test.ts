import test from 'node:test';
import assert from 'node:assert/strict';
import { AstroTime } from 'astronomy-engine';
import { Vector3 } from 'three';
import { orbitingMoons } from '../lib/moon-orbits';
import { moonVectorKm } from '../lib/satellite-elements';
import { bodyOrientation } from '../lib/ephemeris';
import { moonDisplayOffset } from '../lib/display-scale';

// https://ssd.jpl.nasa.gov/horizons/ geometric vectors, centre 500@<parent>,
// Ecliptic of J2000, km, TDB. All three checks are outside the phase anchor.
const dates = [2440587.5, 2461386.5, 2469807.5];
const reference = {
  Phobos: [
    [-8572, -330, 4096],
    [-8552, -873, 4045],
    [7502, 4213, -3587],
  ],
  Deimos: [
    [4367, 23042, -247],
    [-20221, 7238, 9420],
    [13184, -17895, -7484],
  ],
  Mimas: [
    [84619, -153871, 70321],
    [-183797, 36728, -3233],
    [120280, 123481, -76359],
  ],
  Enceladus: [
    [233490, -50777, 3976],
    [-77767, 202125, -98362],
    [229030, 41854, -44158],
  ],
  Titan: [
    [337349, 1042478, -571328],
    [-1103266, -468140, 351114],
    [-474748, -993540, 558744],
  ],
  Iapetus: [
    [-3578297, 481047, 597762],
    [-1965640, -2868378, 1053936],
    [1170366, -3312124, 502292],
  ],
  Ariel: [
    [-186563, 39419, -11140],
    [84014, 5417, 171451],
    [186240, -38095, 18746],
  ],
  Umbriel: [
    [192699, -66135, -169529],
    [254958, -47031, 60873],
    [255805, -48854, 49231],
  ],
  Titania: [
    [-274463, 105834, 322894],
    [-88454, 78061, 420563],
    [426416, -89501, 25129],
  ],
  Oberon: [
    [-488283, 146097, 285504],
    [-553577, 98279, -157191],
    [531335, -84203, 225037],
  ],
  Miranda: [
    [-7147, -25946, -127023],
    [124151, -38050, -3666],
    [-79853, 21883, 100120],
  ],
  Triton: [
    [247214, -107211, -230816],
    [-16818, -270245, -229281],
    [143434, -172121, -275105],
  ],
  Nereid: [
    [4752651, 4606452, 572705],
    [-2789074, 2362002, -2230],
    [4229719, 7589080, 751948],
  ],
  Charon: [
    [3944, 13059, 14064],
    [9221, -747, -17274],
    [-13617, -7278, 12070],
  ],
} as const;

void test('mean satellite orbits track independent Horizons directions in 1970, 2026 and 2050', () => {
  for (const [name, positions] of Object.entries(reference)) {
    const moon = orbitingMoons.find((m) => m.en === name)!;
    for (const [i, [x, y, z]] of positions.entries()) {
      const t = AstroTime.FromTerrestrialTime(dates[i] - 2451545).ut;
      const expected = new Vector3(x, z, -y);
      const measured = moonVectorKm(moon, t);
      const degrees = (measured.angleTo(expected) * 180) / Math.PI;
      // Fixed poles particularly limit Miranda, whose orbit is inclined by 4.4 degrees.
      const limit = name === 'Miranda' ? 10 : name === 'Mimas' ? 6 : 5;
      assert.ok(degrees < limit, `${name} JD ${dates[i]}: ${degrees} degrees`);
      assert.ok(
        Math.abs(measured.length() / expected.length() - 1) < 0.08,
        name,
      );
    }
  }
});

void test('new Saturn moons track independent Horizons directions near the present epoch', () => {
  const jd = 2461386.5;
  const time = AstroTime.FromTerrestrialTime(jd - 2451545).ut;
  const vectors = {
    Tethys: [241629, 140230, -93824],
    Dione: [-136145, -307004, 173849],
    Rhea: [512094, 81720, -91358],
    Phoebe: [-3826829, -10055145, 513228],
  };
  for (const [name, [x, y, z]] of Object.entries(vectors)) {
    const moon = orbitingMoons.find((item) => item.en === name)!;
    const position = moonVectorKm(moon, time);
    const expected = new Vector3(x, z, -y);
    assert.ok(position.angleTo(expected) < (5 * Math.PI) / 180, name);
    assert.ok(Math.abs(position.length() / expected.length() - 1) < 0.03, name);
  }
});

void test('all five Uranian moons follow the retrograde spin in each display mode', () => {
  const north = new Vector3(0, 1, 0).applyQuaternion(
    bodyOrientation('uranus', 0),
  );
  const moons = orbitingMoons.filter((m) => m.parentId === 'uranus');
  assert.equal(moons.length, 5);
  for (const moon of moons) {
    for (const scale of ['distance', 'illustrated'] as const) {
      for (const realSizes of [false, true]) {
        const a = moonDisplayOffset(moon, 0, scale, realSizes);
        const b = moonDisplayOffset(moon, 0.01, scale, realSizes);
        assert.ok(a.cross(b).normalize().dot(north) < -0.99, moon.id);
      }
    }
  }
});
