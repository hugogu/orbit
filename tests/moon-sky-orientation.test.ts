import assert from 'node:assert/strict';
import test from 'node:test';
import {
  Body,
  Equator,
  EquatorFromVector,
  GeoMoon,
  Horizon,
  Observer,
  RotateVector,
  RotationAxis,
  Rotation_EQJ_EQD,
  SiderealTime,
} from 'astronomy-engine';
import { moonMomentAt, moonSkyOrientation } from '../lib/lunar-phase';

const rad = Math.PI / 180;
const deg = 1 / rad;
const greenwich = { latitude: 51.4779, longitude: 0, utcOffset: 0, height: 0 };
const sydney = {
  latitude: -33.8688,
  longitude: 151.2093,
  utcOffset: 11,
  height: 0,
};
const equator = { latitude: 0, longitude: 0, utcOffset: 0, height: 0 };

// Spherical bearing, eastward from celestial north as in the USNO bright-limb
// convention. RA is in hours and declination in degrees, in the equator of date.
function bearing(
  origin: { ra: number; dec: number },
  target: { ra: number; dec: number },
) {
  const delta = (target.ra - origin.ra) * 15 * rad;
  const a = origin.dec * rad;
  const b = target.dec * rad;
  return (
    deg *
    Math.atan2(
      Math.cos(b) * Math.sin(delta),
      Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(delta),
    )
  );
}

function assertAngle(actual: number, expected: number) {
  const error = Math.abs(((actual - expected + 540) % 360) - 180);
  assert.ok(error < 1e-6, `${actual}° vs ${expected}° (error ${error}°)`);
}

void test('the local pole and bright limb match independent spherical bearings', () => {
  const cases = [
    [greenwich, '2026-12-17T17:00:00Z'],
    [sydney, '2026-12-17T17:00:00Z'],
    [equator, '2026-12-17T17:00:00Z'],
    [equator, '2026-12-17T22:00:00Z'],
    [equator, '2026-12-10T18:00:00Z'],
  ] as const;
  for (const [place, stamp] of cases) {
    const date = new Date(stamp);
    const time = date.getTime();
    const observer = new Observer(
      place.latitude,
      place.longitude,
      place.height,
    );
    const moon = Equator(Body.Moon, date, observer, true, true);
    const sun = Equator(Body.Sun, date, observer, true, true);
    const pole = EquatorFromVector(
      RotateVector(Rotation_EQJ_EQD(date), RotationAxis(Body.Moon, date).north),
    );
    const zenith = {
      ra: SiderealTime(date) + place.longitude / 15,
      dec: place.latitude,
    };
    const zenithAngle = bearing(moon, zenith);
    const altitude = Horizon(date, observer, moon.ra, moon.dec).altitude;
    const phase = moonMomentAt(time, place);
    const view = moonSkyOrientation(time, place, phase.phaseAngle);
    assert.ok(view.disc);
    assert.equal(view.belowHorizon, altitude < 0);
    assertAngle(view.disc.rotation, zenithAngle - bearing(moon, pole));
    const [x, y, z] = view.disc.light;
    assertAngle(
      deg * Math.atan2(x, y) + view.disc.rotation,
      zenithAngle - bearing(moon, sun),
    );
    assert.ok(Math.abs((1 + z) / 2 - phase.illumination) < 1e-12);
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-12);
  }
});

void test('the standard disk is used near zenith and nadir, with a separate horizon flag', () => {
  const date = new Date('2026-03-20T08:00:00Z');
  const moon = EquatorFromVector(
    RotateVector(Rotation_EQJ_EQD(date), GeoMoon(date)),
  );
  const longitude = ((15 * (moon.ra - SiderealTime(date)) + 540) % 360) - 180;
  const sublunar = { ...equator, latitude: moon.dec, longitude };
  const antipode = {
    ...equator,
    latitude: -moon.dec,
    longitude: ((longitude + 360) % 360) - 180,
  };
  const time = date.getTime();
  assert.deepEqual(moonSkyOrientation(time, sublunar, 160), {
    belowHorizon: false,
    disc: null,
  });
  assert.deepEqual(moonSkyOrientation(time, antipode, 160), {
    belowHorizon: true,
    disc: null,
  });
  const justOffZenith = { ...sublunar, latitude: sublunar.latitude + 0.2 };
  assert.ok(moonSkyOrientation(time, justOffZenith, 160).disc);
});
