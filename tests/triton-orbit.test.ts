import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Quaternion, Vector3 } from 'three';
import TritonOrbit from '../components/triton-orbit';
import { bodyOrientation } from '../lib/ephemeris';
import { languages, translator, type Locale } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/provider';
import { orbitingMoons } from '../lib/moon-orbits';
import { moonStateKm } from '../lib/satellite-elements';
import { DAY_MS, J2000_MS, MAX_TIME, MIN_TIME } from '../lib/simulation-time';
import { orbitPoleCosine, tritonOrbitAt } from '../lib/triton-orbit';

const pole = new Vector3(0, 0, 1);
const radial = new Vector3(1, 0, 0);
const samples = [MIN_TIME, J2000_MS, Date.UTC(2026, 8, 24), MAX_TIME];

void test('orbital sense uses a signed pole cosine and survives a change of axes', () => {
  const turn = new Quaternion().setFromAxisAngle(
    new Vector3(1, 1, 1).normalize(),
    1.8,
  );
  for (const z of [-1, 0, 1]) {
    const tangent = new Vector3(0, z * 1e-8, 1);
    const cosine = orbitPoleCosine(radial, tangent, pole);
    const rotated = orbitPoleCosine(
      radial.clone().applyQuaternion(turn),
      tangent.clone().applyQuaternion(turn),
      pole.clone().applyQuaternion(turn),
    );
    assert.notEqual(cosine, null);
    assert.ok(Math.abs(rotated! - cosine!) < 1e-14);
    assert.equal(Math.sign(cosine!), z);
  }
  assert.equal(orbitPoleCosine(radial, radial, pole), null);
  assert.equal(orbitPoleCosine(new Vector3(), pole, pole), null);
  assert.equal(orbitPoleCosine(radial, pole, new Vector3()), null);
});

void test('Triton and Nereid agree with the opposite senses in NASA’s fact sheet', () => {
  // NASA NSSDC: inclinations to Neptune's equator are 157.345° and 7.23°.
  // https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptuniansatfact.html
  const nereid = orbitingMoons.find((moon) => moon.id === 'moon-nereid')!;
  for (const time of samples) {
    const triton = tritonOrbitAt(time, false)!;
    assert.equal(triton.retrograde, true);
    assert.ok(Math.abs(triton.inclination - 157.345) < 1);
    const days = (time - J2000_MS) / DAY_MS;
    const north = new Vector3(0, 1, 0).applyQuaternion(
      bodyOrientation('neptune', days),
    );
    const state = moonStateKm(nereid, days);
    assert.ok(orbitPoleCosine(state.position, state.velocity, north)! > 0);
  }
});

void test('opposite pole views mirror both projected tangents while preserving orbital sense', () => {
  for (const time of samples) {
    const north = tritonOrbitAt(time, false)!;
    const south = tritonOrbitAt(time, true)!;
    assert.equal(north.inclination, south.inclination);
    assert.equal(north.retrograde, south.retrograde);

    const center = (marker: typeof north.moon) =>
      marker.x * Math.sin(marker.angle) - marker.y * Math.cos(marker.angle);
    assert.ok(center(north.spin) < 0 && center(south.spin) > 0);
    assert.ok(center(north.moon) > 0 && center(south.moon) < 0);

    for (const sign of ['spin', 'moon'] as const) {
      assert.equal(north[sign].x, -south[sign].x);
      assert.equal(north[sign].y, south[sign].y);
      assert.ok(
        Math.abs(Math.cos(north[sign].angle) + Math.cos(south[sign].angle)) <
          1e-14,
      );
    }
    for (const view of [north, south]) {
      const alongMajor =
        view.moon.x * Math.cos(view.orbitAngle) +
        view.moon.y * Math.sin(view.orbitAngle);
      const alongMinor =
        -view.moon.x * Math.sin(view.orbitAngle) +
        view.moon.y * Math.cos(view.orbitAngle);
      assert.ok(
        Math.abs(alongMajor ** 2 + (alongMinor / view.orbitAspect) ** 2 - 1) <
          1e-10,
      );
    }
  }
});

void test('seeking computes both markers from the clock and rejects out-of-range snapshots', () => {
  const original = tritonOrbitAt(J2000_MS, false)!;
  const forward = tritonOrbitAt(J2000_MS + DAY_MS, false)!;
  assert.notDeepEqual(forward.spin, original.spin);
  assert.notDeepEqual(forward.moon, original.moon);
  assert.deepEqual(tritonOrbitAt(J2000_MS, false), original);
  for (const invalid of [NaN, MIN_TIME - 1, MAX_TIME + 1]) {
    assert.equal(tritonOrbitAt(invalid, false), null);
  }
});

void test('the native disclosure starts closed and has a summary in every locale', () => {
  for (const locale of Object.keys(languages) as Locale[]) {
    const html = renderToStaticMarkup(
      createElement(
        I18nProvider,
        { initialLocale: locale },
        createElement(TritonOrbit, { time: J2000_MS }),
      ),
    );
    assert.ok(
      html.includes(
        renderToStaticMarkup(translator(locale)('海卫一为何逆行？')),
      ),
    );
    assert.match(html, /<details class="triton-orbit"><summary/);
    assert.doesNotMatch(html, /triton-diagram/);
  }
});
