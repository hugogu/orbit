import test from 'node:test';
import assert from 'node:assert/strict';
import { SearchGlobalSolarEclipse } from 'astronomy-engine';
import {
  solarEclipse2027,
  solarEclipse2027Circumstances,
  solarEclipse2027SiteLocation,
  solarEclipse2027Sites,
} from '../lib/solar-eclipse-2027';

void test('the published UTC peak matches the global eclipse search', () => {
  const peak = SearchGlobalSolarEclipse(new Date(solarEclipse2027.date));
  assert.equal(peak.kind, 'total');
  assert.ok(
    Math.abs(peak.peak.date.getTime() - solarEclipse2027.peak) < 10_000,
  );
  assert.ok(peak.latitude !== undefined && peak.longitude !== undefined);
  assert.ok(Math.abs(peak.latitude - 25.5) < 0.1);
  assert.ok(Math.abs(peak.longitude - 33.2) < 0.1);
});

void test('the observing sites distinguish local maxima, total and partial contacts, and local offsets', () => {
  // IGN's 2027 eclipse guide for Ceuta and Madrid, and timeanddate for Luxor.
  // Reference contacts are local civil times. The independent models and city
  // coordinates differ, so use a 30-second tolerance for the totality contacts.
  const references = {
    ceuta: { offset: 2, peak: '10:47:37', begin: '10:45:13', end: '10:50:01' },
    madrid: { offset: 2, peak: '10:51:00', begin: null, end: null },
    luxor: { offset: 3, peak: '13:05:00', begin: '13:02:05', end: '13:08:27' },
  };
  for (const site of solarEclipse2027Sites) {
    const location = solarEclipse2027SiteLocation(site);
    const eclipse = solarEclipse2027Circumstances(site);
    const { offset, peak, begin, end } = references[site.id];
    const toUtc = (time: string) =>
      Date.parse(`${solarEclipse2027.date}T${time}Z`) - offset * 3_600_000;
    const maximum = eclipse.peak.time.date.getTime();
    assert.equal(location.utcOffset, offset, site.id);
    assert.ok(Math.abs(maximum - toUtc(peak)) < 30_000, site.id);
    assert.ok(eclipse.partial_begin.time.date.getTime() < maximum, site.id);
    assert.ok(eclipse.partial_end.time.date.getTime() > maximum, site.id);
    assert.ok(eclipse.peak.altitude > 0, site.id);
    if (begin && end) {
      assert.equal(eclipse.kind, 'total', site.id);
      assert.ok(
        Math.abs(eclipse.total_begin!.time.date.getTime() - toUtc(begin)) <
          30_000,
        site.id,
      );
      assert.ok(
        Math.abs(eclipse.total_end!.time.date.getTime() - toUtc(end)) < 30_000,
        site.id,
      );
    } else {
      assert.equal(eclipse.kind, 'partial', site.id);
      assert.equal(eclipse.total_begin, undefined);
      assert.equal(eclipse.total_end, undefined);
      assert.ok(eclipse.obscuration > 0.85 && eclipse.obscuration < 0.88);
    }
  }
});
