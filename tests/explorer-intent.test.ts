import test from 'node:test';
import assert from 'node:assert/strict';
import {
  plannerIntent,
  solarEclipseSiteIntent,
  withoutPlannerIntent,
} from '../lib/explorer-intent';

void test('one recognized planner intent opens its event tab', () => {
  for (const tab of ['solar', 'lunar', 'opposition', 'transit', 'elongation', 'conjunction'] as const)
    assert.equal(plannerIntent(`?lang=en&planner=${tab}`), tab);
  for (const search of [
    '',
    '?lang=en',
    '?planner=seasons',
    '?planner=LUNAR',
    '?planner=lunar&planner=lunar',
    '?planner=transit&planner=opposition',
    '?planner=lunar%00',
  ])
    assert.equal(plannerIntent(search), null, search);
});

void test('consuming an intent preserves the language and other query values', () => {
  assert.equal(
    withoutPlannerIntent('?lang=ja&planner=lunar&t=2024-04-08'),
    '?lang=ja&t=2024-04-08',
  );
  assert.equal(withoutPlannerIntent('?planner=lunar'), '');
});

void test('solar planner resolves only one published reference site', () => {
  const search = '?planner=solar&eclipse-site=luxor&t=2027-08-02';
  assert.equal(solarEclipseSiteIntent(search)?.id, 'luxor');
  assert.equal(withoutPlannerIntent(search), '?t=2027-08-02');
  assert.equal(
    solarEclipseSiteIntent('?planner=lunar&eclipse-site=luxor'),
    undefined,
  );
  assert.equal(
    solarEclipseSiteIntent('?planner=solar&eclipse-site=other'),
    undefined,
  );
  assert.equal(
    solarEclipseSiteIntent(search + '&eclipse-site=madrid'),
    undefined,
  );
});
