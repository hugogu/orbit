import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fallbackSkyLocation,
  type EclipseList,
  type EclipseQuery,
} from '../lib/sky-events';
import type { PlanetEventList } from '../lib/planet-events';
import type { SeasonEvent } from '../lib/season-events';
import type { EarthApsis } from '../lib/earth-apsides';
import type { SaturnRingCrossing } from '../lib/saturn-ring-crossings';

type Reply = {
  result?: EclipseList &
    PlanetEventList & {
      seasons: SeasonEvent[];
      apsides: EarthApsis[];
      ringCrossings: SaturnRingCrossing[];
    };
  error?: string;
};

void test('the worker returns planets on opening and only eclipses on follow-up pages', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'self');
  const replies: Reply[] = [];
  const scope: {
    onmessage?: (event: MessageEvent<EclipseQuery>) => void;
    postMessage: (reply: Reply) => void;
  } = { postMessage: (reply) => replies.push(reply) };
  Object.defineProperty(globalThis, 'self', {
    value: scope,
    configurable: true,
  });
  try {
    await import('../workers/astronomy.worker');
    assert.ok(scope.onmessage);
    const query = {
      ...fallbackSkyLocation,
      start: Date.UTC(2026, 9, 3),
      count: 2,
    };
    scope.onmessage({ data: query } as MessageEvent<EclipseQuery>);
    const initial = replies.pop();
    assert.equal(initial?.error, undefined);
    assert.ok(initial?.result);
    assert.equal(initial.result.opposition.length, 15);
    assert.equal(initial.result.transit.length, 4);
    assert.equal(initial.result.pastTransit.length, 2);
    assert.equal(initial.result.elongation.length, 6);
    assert.deepEqual(
      initial.result.ringCrossings.map(({ peak }) =>
        new Date(peak).toISOString().slice(0, 10),
      ),
      ['2038-10-15', '2039-04-01', '2039-07-09'],
    );
    const mercury = initial.result.pastTransit.find(({ body }) => body === 'mercury');
    assert.deepEqual(mercury?.horizonWindows, []);

    scope.onmessage({
      data: { ...query, latitude: 34.11856, longitude: -118.30038, height: 0, utcOffset: -8 },
    } as MessageEvent<EclipseQuery>);
    const changedPlace = replies.pop()?.result;
    assert.deepEqual(changedPlace?.elongation, initial.result.elongation);
    assert.deepEqual(changedPlace?.ringCrossings, initial.result.ringCrossings);
    const firstOpposition = initial.result.opposition[0];
    const westOpposition = changedPlace?.opposition[0];
    assert.ok(westOpposition);
    assert.equal(westOpposition.peak, firstOpposition.peak);
    assert.equal(typeof firstOpposition.observing, 'object');
    assert.equal(typeof westOpposition.observing, 'object');
    assert.notDeepEqual(westOpposition.observing, firstOpposition.observing);
    const west = changedPlace?.pastTransit.find(({ body }) => body === 'mercury');
    assert.ok(west && mercury);
    assert.equal(west.peak, mercury.peak);
    assert.equal(west.horizonWindows.length, 1);
    assert.ok(west.horizonWindows[0].start > west.begin);
    assert.equal(west.horizonWindows[0].end, west.end);
    assert.deepEqual(
      initial.result.seasons.map((event) => event.kind),
      ['december', 'march', 'june', 'september'],
    );
    assert.deepEqual(
      initial.result.apsides.map((event) => event.kind),
      ['perihelion', 'aphelion'],
    );
    assert.ok(initial.result.solar.next);
    assert.ok(
      initial.result.lunar.events.every(({ moonAboveHorizon }) =>
        Array.isArray(moonAboveHorizon),
      ),
    );

    const start = initial.result.solar.next;
    scope.onmessage({
      data: { ...query, start, page: true },
    } as MessageEvent<EclipseQuery>);
    const page = replies.pop();
    assert.equal(page?.error, undefined);
    assert.ok(page?.result);
    assert.deepEqual(page.result.opposition, []);
    assert.deepEqual(page.result.transit, []);
    assert.deepEqual(page.result.pastTransit, []);
    assert.deepEqual(page.result.elongation, []);
    assert.deepEqual(page.result.seasons, []);
    assert.deepEqual(page.result.apsides, []);
    assert.deepEqual(page.result.ringCrossings, []);
    for (const kind of ['solar', 'lunar'] as const) {
      assert.equal(page.result[kind].events.length, query.count);
      assert.ok(page.result[kind].events.every((event) => event.peak >= start));
      assert.ok(
        page.result[kind].next! > page.result[kind].events.at(-1)!.peak,
      );
    }
    assert.ok(
      page.result.lunar.events.every(({ moonAboveHorizon }) =>
        Array.isArray(moonAboveHorizon),
      ),
    );
  } finally {
    if (original) Object.defineProperty(globalThis, 'self', original);
    else Reflect.deleteProperty(globalThis, 'self');
  }
});
