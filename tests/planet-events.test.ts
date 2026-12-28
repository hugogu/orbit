import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Body,
  Ecliptic,
  AngleFromSun,
  GeoVector,
  HourAngle,
  Observer,
  SearchRelativeLongitude,
} from 'astronomy-engine';
import { calculatePlanetEvents, nextOpposition } from '../lib/planet-events';
import { fallbackSkyLocation, localDayForTime } from '../lib/sky-events';
import { DAY_MS, MIN_TIME, MAX_TIME } from '../lib/simulation-time';

const query = { ...fallbackSkyLocation, start: Date.UTC(2026, 9, 3) };
const date = (ms: number) => new Date(ms).toISOString().slice(0, 10);

void test('Saturn 2026 opposition agrees with the IGN almanac within model accuracy', () => {
  // IGN Atlas 2026: October 4, 12:28 UTC. Astronomy Engine is accurate to ~1 arcminute.
  const peak = nextOpposition(Body.Saturn, query.start);
  assert.equal(nextOpposition(Body.Saturn, peak), peak);
  assert.ok(Math.abs(peak - Date.UTC(2026, 9, 4, 12, 28)) < 5 * 60_000);
  const sun = Ecliptic(GeoVector(Body.Sun, new Date(peak), true)).elon;
  const saturn = Ecliptic(GeoVector(Body.Saturn, new Date(peak), true)).elon;
  assert.ok(Math.abs(((saturn - sun + 360) % 360) - 180) < 1e-5);
  const alignment = SearchRelativeLongitude(
    Body.Saturn,
    0,
    new Date(query.start),
  ).date.getTime();
  assert.ok(Math.abs(peak - alignment) > 5 * 60_000);
  assert.equal(date(nextOpposition(Body.Saturn, peak + 60_000)), '2027-10-18');
  assert.throws(() => nextOpposition(Body.Venus, query.start));
});

void test('upcoming lists cover every eligible planet and remain chronological', () => {
  const result = calculatePlanetEvents(query);
  assert.equal(result.opposition.length, 15);
  assert.equal(result.transit.length, 4);
  for (const body of ['mars', 'jupiter', 'saturn', 'uranus', 'neptune'])
    assert.equal(
      result.opposition.filter((event) => event.body === body).length,
      3,
    );
  for (const body of ['mercury', 'venus'])
    assert.equal(
      result.transit.filter((event) => event.body === body).length,
      2,
    );
  for (const events of [result.opposition, result.transit]) {
    assert.equal(
      new Set(events.map((event) => `${event.body}-${event.peak}`)).size,
      events.length,
    );
    for (const [index, event] of events.entries()) {
      assert.ok(event.peak >= query.start && event.peak <= MAX_TIME);
      assert.ok(index === 0 || event.peak > events[index - 1].peak);
      assert.ok(event.altitude >= -90 && event.altitude <= 90);
      assert.ok(Number.isFinite(event.magnitude) && event.distance > 0);
    }
  }
});

void test('local Saturn culmination agrees with JPL Horizons in both hemispheres', () => {
  // Horizons target 699, airless topocentric elevation and interpolated zero hour angle.
  for (const [latitude, longitude, utcOffset, hour, minute, second, altitude] of [
    [40.73, -74, -4, 4, 50, 18, 51.253],
    [-33.87, 151.21, 10, 13, 47, 52, 54.159],
  ]) {
    const saturn = calculatePlanetEvents({ ...query, latitude, longitude, utcOffset, height: 0 })
      .opposition.find(({ body }) => body === 'saturn')!;
    if (latitude > 0) assert.ok(saturn.altitude < 0);
    assert.equal(saturn.peak, nextOpposition(Body.Saturn, query.start));
    const { observing } = saturn;
    assert.equal(typeof observing, 'object');
    if (typeof observing !== 'object') throw new Error(observing);
    assert.ok(Math.abs(observing.time - Date.UTC(2026, 9, 4, hour, minute, second)) < 10_000);
    assert.ok(Math.abs(observing.altitude - altitude) < 0.02);
    const angle = HourAngle(Body.Saturn, new Date(observing.time), new Observer(latitude, longitude, 0));
    assert.ok(Math.min(angle, 24 - angle) < 0.001);
    assert.equal(localDayForTime(observing.time, utcOffset), '2026-10-04');
  }
});

void test('nearby night status distinguishes polar daylight, low planets and daytime culmination', () => {
  for (const [latitude, longitude, body, start, status] of [
    [90, 0, 'mars', Date.UTC(2029, 2, 24), 'noNight'],
    [-90, 0, 'mars', Date.UTC(2029, 2, 24), 'belowHorizon'],
    [-85, 180, 'saturn', query.start, 'noCulmination'],
  ] as const) {
    const event = calculatePlanetEvents({ ...query, latitude, longitude, utcOffset: 0, height: 0, start })
      .opposition.find((event) => event.body === body);
    assert.equal(event?.observing, status);
  }
});

void test('references use the fixed clock near midnight and stay within the supported years', () => {
  const utcOffset = 5.5;
  const site = { ...query, latitude: 28.6, longitude: 77.2, utcOffset };
  const saturn = calculatePlanetEvents(site).opposition[0];
  assert.equal(saturn.body, 'saturn');
  assert.equal(localDayForTime(saturn.peak, utcOffset), '2026-10-04');
  if (typeof saturn.observing !== 'object') throw new Error(saturn.observing);
  assert.equal(localDayForTime(saturn.observing.time, utcOffset), '2026-10-05');
  for (const start of [MIN_TIME, Date.UTC(2200, 0, 1)]) {
    const { opposition } = calculatePlanetEvents({ ...site, start });
    assert.ok(opposition.length > 0);
    for (const { observing } of opposition) {
      if (typeof observing !== 'object') throw new Error(observing);
      assert.ok(observing.time >= MIN_TIME && observing.time <= MAX_TIME);
    }
  }
});

void test('greatest elongations are geocentric maxima for both planets on both sides', () => {
  const start = Date.UTC(2026, 11, 28);
  const events = calculatePlanetEvents({ ...query, start }).elongation;
  assert.equal(events.length, 6);
  for (const body of ['mercury', 'venus']) {
    const ofBody = events.filter((event) => event.body === body);
    assert.equal(ofBody.length, 3);
    assert.deepEqual(new Set(ofBody.map((event) => event.side)), new Set(['east', 'west']));
  }
  for (const [index, { body, peak, angle, side }] of events.entries()) {
    assert.ok(peak >= start && (index === 0 || peak > events[index - 1].peak));
    const planet = body === 'mercury' ? Body.Mercury : Body.Venus;
    const sun = Ecliptic(GeoVector(Body.Sun, new Date(peak), true)).elon;
    const longitude = Ecliptic(GeoVector(planet, new Date(peak), true)).elon;
    assert.equal(side, ((longitude - sun + 360) % 360) < 180 ? 'east' : 'west');
    assert.ok(Math.abs(AngleFromSun(planet, new Date(peak)) - angle) < 1e-8);
    for (const offset of [-DAY_MS / 4, DAY_MS / 4])
      assert.ok(AngleFromSun(planet, new Date(peak + offset)) < angle);
  }
  // Independent published UTC times and sky angles:
  // https://starwalk.space/en/news/what-is-elongation
  const [venus, mercury] = events;
  assert.equal(venus.body, 'venus');
  assert.equal(venus.side, 'west');
  assert.ok(Math.abs(venus.peak - Date.UTC(2027, 0, 3, 17, 58)) < 3 * 60_000);
  assert.ok(Math.abs(venus.angle - (46 + 57 / 60)) < 0.02);
  assert.equal(mercury.body, 'mercury');
  assert.equal(mercury.side, 'east');
  assert.ok(Math.abs(mercury.peak - Date.UTC(2027, 1, 3, 6, 13)) < 10 * 60_000);
  assert.ok(Math.abs(mercury.angle - (18 + 18 / 60)) < 0.02);
});

void test('elongations start inclusively and remain within the supported range', () => {
  const earliest = calculatePlanetEvents({ ...query, start: MIN_TIME }).elongation;
  assert.equal(earliest.length, 6);
  assert.ok(earliest.every(({ peak }) => peak >= MIN_TIME));
  const events = calculatePlanetEvents(query).elongation;
  for (const event of events.slice(0, 2)) {
    assert.deepEqual(calculatePlanetEvents({ ...query, start: event.peak }).elongation[0], event);
    assert.ok(calculatePlanetEvents({ ...query, start: event.peak + 1 }).elongation[0].peak > event.peak);
  }
  const lastYear = calculatePlanetEvents({ ...query, start: Date.UTC(2200, 9, 1) }).elongation;
  assert.ok(lastYear.length > 0 && lastYear.length < 6);
  assert.ok(lastYear.every(({ peak }) => peak <= MAX_TIME));
  assert.deepEqual(calculatePlanetEvents({ ...query, start: MAX_TIME }).elongation, []);
});

void test('Mercury and Venus transits match the NASA catalog, with ordered contacts', () => {
  const events = calculatePlanetEvents(query).transit;
  assert.deepEqual(
    events.map((event) => [event.body, date(event.peak)]),
    [
      ['mercury', '2032-11-13'],
      ['mercury', '2039-11-07'],
      ['venus', '2117-12-11'],
      ['venus', '2125-12-08'],
    ],
  );
  for (const event of events) {
    assert.ok(event.begin! < event.peak && event.peak < event.end!);
    assert.ok(event.end! - event.begin! < DAY_MS);
  }
  const mercury = events[0];
  const later = calculatePlanetEvents({
    ...query,
    start: mercury.peak + 60_000,
  });
  assert.equal(date(later.transit[0].peak), '2039-11-07');
});

void test('recent past transits use the peak boundary and remain distinct from future events', () => {
  const result = calculatePlanetEvents(query);
  assert.deepEqual(result.pastTransit.map((event) => [event.body, date(event.peak)]), [
    ['venus', '2012-06-06'],
    ['mercury', '2019-11-11'],
  ]);
  // NASA/GSFC geocentric catalog: Venus 2012-06-06 01:29 UT;
  // Mercury 2019-11-11 15:20 UT. Astronomy Engine uses a different model.
  for (const [body, nasaPeak] of [
    ['venus', Date.UTC(2012, 5, 6, 1, 29)],
    ['mercury', Date.UTC(2019, 10, 11, 15, 20)],
  ] as const) {
    const event = result.pastTransit.find((candidate) => candidate.body === body)!;
    assert.ok(Math.abs(event.peak - nasaPeak) < 5 * 60_000);
  }
  for (const event of result.pastTransit) {
    assert.ok(event.begin! < event.peak && event.peak < event.end!);
    assert.ok(event.peak < query.start);
    assert.ok(!result.transit.some((next) => next.peak === event.peak));
  }
  const atPeak = calculatePlanetEvents({ ...query, start: result.pastTransit[1].peak });
  assert.equal(date(atPeak.transit.find((event) => event.body === 'mercury')!.peak), '2019-11-11');
  assert.equal(date(atPeak.pastTransit.find((event) => event.body === 'mercury')!.peak), '2016-05-09');
  const afterPeak = calculatePlanetEvents({ ...query, start: result.pastTransit[1].peak + 1 });
  assert.equal(date(afterPeak.pastTransit.find((event) => event.body === 'mercury')!.peak), '2019-11-11');
});

void test('geocentric dates are independent of location but local altitudes are not', () => {
  const first = calculatePlanetEvents(query);
  const second = calculatePlanetEvents({
    ...query,
    latitude: -33.87,
    longitude: 151.21,
    utcOffset: 11,
  });
  for (const kind of ['opposition', 'transit'] as const) {
    assert.deepEqual(
      first[kind].map((event) => event.peak),
      second[kind].map((event) => event.peak),
    );
    assert.notEqual(first[kind][0].altitude, second[kind][0].altitude);
  }
  assert.deepEqual(
    first.pastTransit.map((event) => event.peak),
    second.pastTransit.map((event) => event.peak),
  );
});

const pastMercuryAt = (latitude: number, longitude: number) =>
  calculatePlanetEvents({ ...query, latitude, longitude, height: 0 })
    .pastTransit.find(({ body }) => body === 'mercury')!;

void test('the 2019 Mercury window clips at reference sunrise and sunset', () => {
  // Griffith Observatory's 2019 sunrise table gives 06:22 PST on November 11.
  const west = pastMercuryAt(34.11856, -118.30038);
  assert.equal(west.horizonWindows.length, 1);
  assert.ok(Math.abs(west.horizonWindows[0].start - Date.UTC(2019, 10, 11, 14, 22)) < 60_000);
  assert.equal(west.horizonWindows[0].end, west.end);

  // The November 11 London sunset was 16:17 GMT (timeanddate).
  const east = pastMercuryAt(51.5083, -0.125);
  assert.equal(east.horizonWindows.length, 1);
  assert.equal(east.horizonWindows[0].start, east.begin);
  assert.ok(Math.abs(east.horizonWindows[0].end - Date.UTC(2019, 10, 11, 16, 17)) < 60_000);

  // NASA GSFC gives 12:35 and 18:04 UT for the geocentric exterior contacts.
  // USNO's Los Angeles egress is 18:04:42 UT, a separate topocentric contact.
  assert.ok(Math.abs(west.begin - Date.UTC(2019, 10, 11, 12, 35)) < 60_000);
  assert.ok(Math.abs(west.end - Date.UTC(2019, 10, 11, 18, 4)) < 60_000);
  assert.deepEqual([east.begin, east.end], [west.begin, west.end]);
});

void test('a transit may have daylight even with its midpoint below the horizon', () => {
  const hawaii = pastMercuryAt(21.3, -157.85);
  assert.ok(hawaii.altitude < 0);
  assert.equal(hawaii.horizonWindows.length, 1);
  assert.ok(hawaii.horizonWindows[0].start > hawaii.peak);
  assert.equal(hawaii.horizonWindows[0].end, hawaii.end);
  assert.deepEqual(pastMercuryAt(39.9, 116.4).horizonWindows, []);
});

void test('a transit can occur wholly in daylight through midnight or wholly in polar night', () => {
  for (const [latitude, longitude] of [[40.73, -74], [-90, 0]]) {
    const event = pastMercuryAt(latitude, longitude);
    assert.deepEqual(event.horizonWindows, [{ start: event.begin, end: event.end }]);
  }
  assert.deepEqual(pastMercuryAt(90, 0).horizonWindows, []);

  const venus = calculatePlanetEvents({ ...query, latitude: 90, longitude: 0, utcOffset: 0 })
    .pastTransit.find(({ body }) => body === 'venus')!;
  assert.equal(date(venus.begin), '2012-06-05');
  assert.equal(date(venus.end), '2012-06-06');
  assert.deepEqual(venus.horizonWindows, [{ start: venus.begin, end: venus.end }]);
});

void test('supported range is bounded at both ends and exhausted lists are empty', () => {
  assert.ok(
    calculatePlanetEvents({ ...query, start: MIN_TIME }).opposition.length > 0,
  );
  const last = calculatePlanetEvents({ ...query, start: MAX_TIME });
  assert.deepEqual(last.opposition, []);
  assert.deepEqual(last.transit, []);
  assert.equal(last.pastTransit.length, 2);
  for (const event of last.pastTransit) {
    assert.ok(event.end <= MAX_TIME);
    assert.ok(event.horizonWindows.every(({ start, end }) =>
      event.begin <= start && start < end && end <= event.end,
    ));
  }
  assert.deepEqual(calculatePlanetEvents({ ...query, start: MIN_TIME }).pastTransit, []);
  for (const start of [MIN_TIME - 1, MAX_TIME + 1, NaN, Infinity])
    assert.throws(() => calculatePlanetEvents({ ...query, start }));
});
