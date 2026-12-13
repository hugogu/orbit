import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { ModelHelp } from '../components/model-help';
import { translator, languages, type Locale } from '../lib/i18n';

const page = readFileSync(
  new URL('../app/_pages/home-page.tsx', import.meta.url),
  'utf8',
);
const sunrise = readFileSync(
  new URL('../components/sunrise-sunset.tsx', import.meta.url),
  'utf8',
);
const moons = readFileSync(
  new URL('../components/moon-guide.tsx', import.meta.url),
  'utf8',
);
const hint = readFileSync(
  new URL('../components/concept-hint.tsx', import.meta.url),
  'utf8',
);
const physicalFacts = readFileSync(
  new URL('../components/physical-facts.tsx', import.meta.url),
  'utf8',
);
const detailToggle = readFileSync(
  new URL('../components/detail-toggle.tsx', import.meta.url),
  'utf8',
);
const styles = readFileSync(
  new URL('../app/globals.css', import.meta.url),
  'utf8',
);
const planner = readFileSync(
  new URL('../components/astronomy-panel.tsx', import.meta.url),
  'utf8',
);

void test('help and settings share the line tab style', () => {
  const help = page.split('className="orbit-dialog help-dialog"')[1];
  const settings = page.split('className="orbit-dialog settings-dialog"')[1];
  assert.ok(help && settings);
  assert.match(help, /value="operation"/);
  assert.match(help, /value="model"/);
  assert.match(help, /value="sources"/);
  assert.match(
    help,
    /<TabsList\s+variant="line"\s+className="settings-tabs-list"\s+aria-label=\{t\('帮助分类'\)\}/,
  );
  assert.match(
    settings,
    /<TabsList\s+variant="line"\s+className="settings-tabs-list"\s+aria-label=\{t\('设置分类'\)\}/,
  );
});

void test('all model topics render localized, closed, and in one disclosure group', () => {
  const topics = [
    '轨道与坐标',
    '外观与比例',
    '引力沙盘',
    '观测与天空',
    '太阳、星空与食影',
  ];
  for (const locale of Object.keys(languages) as Locale[]) {
    const t = translator(locale);
    const html = renderToStaticMarkup(ModelHelp({ t }));
    assert.equal(
      html.match(/<details name="help-model">/g)?.length,
      topics.length,
    );
    assert.equal(html.match(/<p>/g)?.length, 11);
    assert.equal(html.match(/href="https:\/\//g)?.length, 3);
    assert.doesNotMatch(html, /<details[^>]*\bopen[\s=>]/);
    for (const heading of topics) {
      assert.ok(Object.hasOwn(languages[locale].messages, heading), locale);
      const summary = renderToStaticMarkup(t(heading));
      assert.ok(
        html.includes(
          '<summary class="detail-toggle">' + summary + '</summary>',
        ),
        locale,
      );
    }
  }
});

void test('archive keeps app guidance compact behind concept hints', () => {
  assert.match(sunrise, /ConceptHint/);
  assert.match(moons, /ConceptHint/);
  assert.doesNotMatch(
    sunrise,
    /\{t\('无法获取设备位置，当前显示参考坐标。可在“近期天象”中手动设置。'\)\}/,
  );
  assert.doesNotMatch(moons, /className="little-note"/);
});

void test('archive hints open on tap without horizontal overflow', () => {
  // A native title tooltip is unreachable on a touch screen, so the hint owns a
  // popover that a tap, a hover and the keyboard can all open.
  assert.doesNotMatch(hint, /title=\{label\}/);
  assert.match(hint, /PopoverTrigger/);
  assert.match(hint, /openOnHover/);
  assert.match(hint, /PopoverContent/);
  // The popup is portalled and capped, so it cannot widen the panel it sits in.
  assert.match(styles, /\.concept-hint-popup \{[\s\S]*max-width: min\(/);
  assert.doesNotMatch(hint, /concept-tooltip/);
  assert.match(styles, /\.orbit-dialog \{[\s\S]*overflow-x: hidden;/);
  assert.match(styles, /\.mobile-details \{[\s\S]*overflow-x: hidden;/);
  assert.match(physicalFacts, /<DetailToggle/);
  assert.match(sunrise, /<DetailToggle/);
  // A hint inside the summary must not also toggle the panel it labels.
  assert.match(detailToggle, /closest\('\.concept-hint'\)/);
  assert.match(styles, /\.detail-toggle::before/);
  assert.match(styles, /details\[open\] > \.detail-toggle::before/);
  assert.doesNotMatch(styles, /\.concept-tooltip/);
});

void test('ordinary sunrise cards keep the calculation note in the tooltip only', () => {
  assert.match(sunrise, /result\.daylight !== '按太阳上缘和标准大气折射计算'/);
});

void test('the planner describes the query it answered, not the place the app holds now', () => {
  // Times and the observation point printed under them must come from one
  // place. The list is a snapshot, so reading the live prop while rendering
  // would label a computed list with somewhere it was never computed for.
  assert.match(
    planner,
    /const answered: SkyLocation = loaded\?\.query \?\? location;/,
  );
  assert.doesNotMatch(
    planner,
    /location\.(latitude|longitude|height|utcOffset)/,
  );
  // The prop still decides what to ask for and whether what is held still fits.
  assert.match(planner, /\{ start: time, \.\.\.location \}/);
  assert.match(planner, /stillAnswers\(loaded, query\.start, location\)/);
});
