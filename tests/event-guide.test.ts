import test from 'node:test';
import assert from 'node:assert/strict';
import { Body, Equator, Horizon, MoonPhase, Observer } from 'astronomy-engine';
import {
  eventCategories,
  eventCategory,
  eventTopic,
  eventTopics,
  topicsByCategory,
} from '../lib/event-guide';
import { catalogEntry, eventAction, eventPlanetPlannerTab } from '../lib/seo';
import { calculateEarthApsides, publishedEarthApsides } from '../lib/earth-apsides';
import { quadrantidsForecast, quadrantidsMoonConditions } from '../lib/quadrantids-forecast';
import { languages, translator, type Locale } from '../lib/i18n';

void test('Leonids guide distinguishes comet returns from meteor storms in every language', () => {
  const topic = eventTopic('leonids')!;
  assert.deepEqual(topic.bodies, ['tempel-tuttle']);
  assert.match(topic.headline, /33 年.*并非定期/);
  assert.match(topic.intro, /1833 年.*1966 年.*不保证/);
  assert.match(topic.sections[0].text, /历次回归.*1999 至 2002 年.*不能据此推断/);
  for (const locale of codes) {
    const t = translator(locale);
    for (const source of [topic.headline, topic.intro, topic.sections[0].text]) {
      const copy = t(source);
      assert.ok(copy.length > 10, locale);
      if (locale !== 'zh-CN') assert.notEqual(copy, source, locale);
    }
  }
  const en = translator('en');
  assert.match(en(topic.headline), /not periodic/);
  assert.match(en(topic.intro), /does not guarantee/);
  assert.match(en(topic.sections[0].text), /different returns/);
});

void test('occultation guidance separates lunar visibility, asteroid tracks and contact duration in every language', () => {
  const topic = eventTopic('occultation')!;
  const fact = topic.facts.find(({ label }) => label === '可见区域')!;
  assert.match(fact.value, /月掩.*广大地区.*小行星.*较窄/);
  assert.match(topic.observing[2], /首次接触.*完全被遮住.*整次掩星/);
  for (const locale of Object.keys(languages) as Locale[]) {
    const t = translator(locale);
    for (const source of [fact.label, fact.value, topic.observing[0], topic.observing[2]]) {
      if (locale !== 'zh-CN') assert.notEqual(t(source), source, `${locale}: ${source}`);
      assert.doesNotMatch(t(source), /一两秒|a second or two|数十到数百公里/);
    }
  }
});

const codes = Object.keys(languages) as Locale[];

void test('the published Quadrantids window includes the peak in dark, moonless Greenwich skies', () => {
  const { peak, greenwich } = quadrantidsForecast;
  assert.equal(peak, '2027-01-04T03:25:00Z');
  assert.ok(Date.parse(greenwich.start) < Date.parse(peak));
  assert.ok(Date.parse(peak) < Date.parse(greenwich.end));
  const observer = new Observer(greenwich.latitude, greenwich.longitude, greenwich.height);
  for (const time of [greenwich.start, peak, greenwich.end]) {
    const date = new Date(time);
    for (const [body, limit] of [[Body.Sun, -18], [Body.Moon, -1]] as const) {
      const { ra, dec } = Equator(body, date, observer, true, true);
      assert.ok(Horizon(date, observer, ra, dec, 'normal').altitude < limit, time);
    }
  }
  const { fraction, moonrise } = quadrantidsMoonConditions();
  assert.ok(fraction > 0.11 && fraction < 0.13);
  assert.ok(MoonPhase(new Date(peak)) > 270);
  assert.ok(moonrise && moonrise.getTime() > Date.parse(greenwich.end));
  assert.ok(moonrise.getTime() < Date.parse('2027-01-04T05:45:00Z'));
});

void test('the Quadrantids forecast is translated in every language', () => {
  for (const locale of codes) {
    for (const key of [
      '{{year}} 年象限仪座流星雨观测预报',
      '预报极大（UTC）',
      '英国格林尼治示例时段（UTC）',
      '实际峰值可能偏离预报。各地适合观测的时段取决于当地天色、辐射点高度和月光。',
      '辐射点在牧夫座北部（赤经 {{ra}}°、赤纬 +{{dec}}°）。用肉眼观察开阔的暗空，流星可能出现在天空各处。',
      '极大时为残月，约 {{fraction}} 被照亮。格林尼治的示例时段内处于天文黑夜，月亮在地平线下。',
      '当地月出约在 {{time}} UTC。',
      '在 3D 中查看极大时的月相',
    ]) {
      assert.ok(Object.hasOwn(languages[locale].messages, key), `${locale}: ${key}`);
    }
  }
});

void test('published Earth apsis dates agree with the planner on the UTC day', () => {
  const { year, events } = publishedEarthApsides;
  const predicted = calculateEarthApsides(Date.UTC(year, 0, 1));
  assert.deepEqual(predicted.map(({ kind }) => kind), ['perihelion', 'aphelion']);
  assert.deepEqual(
    predicted.map(({ peak }) => new Date(peak).toISOString().slice(0, 10)),
    events.map(({ utc }) => utc.slice(0, 10)),
  );
  for (const locale of codes) {
    for (const key of [
      '{{name}}：日期与日地距离',
      '{{year}} 年地球近日点与远日点',
      '在 3D 中查看{{event}}',
    ]) {
      assert.ok(Object.hasOwn(languages[locale].messages, key), `${locale}: ${key}`);
    }
  }
});

void test('blue moon guide distinguishes almanac and astronomical season boundaries in every language', () => {
  const topic = eventTopic('blue-moon')!;
  assert.match(topic.sections[0].text, /教会节期.*回归年.*分至点.*边界可能/);
  assert.match(topic.facts[1].value, /农事历季节.*天文季节.*不同/);
  assert.ok(topic.sources.some(({ url }) => url.includes('nasa.gov/science-research/planetary-science/27jul_bluemoon')));
  for (const locale of codes) {
    const t = translator(locale);
    for (const source of [topic.sections[0].text, topic.facts[1].value]) {
      assert.ok(Object.hasOwn(languages[locale].messages, source), `${locale}: missing blue moon explanation`);
      assert.ok(t(source).length > 20, locale);
      if (locale !== 'zh-CN') assert.notEqual(t(source), source, locale);
    }
  }
  assert.match(translator('en')(topic.sections[0].text), /church dates.*tropical year.*astronomical seasons/);
});

void test('Korean lunar phase summary describes changing illumination', () => {
  const summary = translator('ko')(eventTopic('moon-phases')!.summary);
  assert.match(summary, /햇빛.*반구.*지구.*달의 위상/);
  assert.doesNotMatch(summary, /행성을 가릴|1~2초/);
});

const slug = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const zhrExplanation =
  'ZHR（天顶每小时出现率）是辐射点位于天顶、天空晴朗且足够黑暗时的标准化峰值率，不是你所在地每小时实际可见的流星数。月光、光污染、云层或较低的辐射点通常会减少可见数量。';

void test('supermoon compares the nearest and farthest full Moons without fixed distances', () => {
  const topic = eventTopic('supermoon')!;
  assert.equal(topic.season, '因定义而异（仅计满月）');
  assert.match(topic.intro, /最近与最远的满月.*最多约大 14%.*最多约高 30%/);
  assert.deepEqual(topic.facts.map(({ value }) => value), ['每次不同', '每次不同', '最多约 14%', '最多约 30%']);
  assert.ok(topic.sources.some(({ url }) => url === 'https://science.nasa.gov/moon/supermoons/'));
  for (const locale of codes) {
    const t = translator(locale);
    assert.ok(Object.hasOwn(languages[locale].messages, topic.season), `${locale}: missing recurrence translation`);
    assert.ok(t(topic.season).length > 10, `${locale}: missing full-Moon qualification`);
    if (locale !== 'zh-CN') assert.notEqual(t(topic.season), topic.season, locale);
    assert.ok(t(topic.intro).length > 100, locale);
    for (const { value } of topic.facts) {
      assert.ok(Object.hasOwn(languages[locale].messages, value), `${locale}: missing fact translation for ${value}`);
      if (locale !== 'zh-CN') assert.notEqual(t(value), value, `${locale}: untranslated fact ${value}`);
    }
    assert.match(t(topic.facts[2].value), /14/, locale);
    assert.match(t(topic.facts[3].value), /30/, locale);
    if (locale !== 'zh-CN') assert.notEqual(t(topic.intro), topic.intro, locale);
  }
  assert.match(translator('en')(topic.intro), /nearest and farthest full Moons.*up to about 14%.*30%/i);
});

void test('Korean opposition guide keeps periods, geometry, and observing tips aligned', () => {
  const topic = eventTopic('opposition')!;
  const t = translator('ko');
  assert.match(t(topic.headline), /외행성.*관측/);
  assert.match(t(topic.sections[0].heading), /회합 주기/);
  assert.match(t(topic.sections[0].text), /목성.*13개월.*화성.*26개월.*각속도/);
  assert.match(t(topic.sections[1].heading), /거리/);
  assert.match(t(topic.sections[1].text), /화성.*0\.37 AU.*0\.6 AU.*토성.*고리/);
  assert.deepEqual(topic.facts.map(({ label, value }) => [t(label), t(value)]), [
    ['기하학적 관계', '태양·지구·행성이 거의 일직선에 놓임'],
    ['관측 가능 시간', '대체로 거의 밤새, 장소와 계절에 따라 다름'],
    ['목성의 충 간격', '약 13개월'],
    ['화성의 충 간격', '약 26개월'],
  ]);
  assert.match(t(topic.observing[0]), /자정.*가장 높이/);
  assert.match(t(topic.observing[1]), /충 전후 몇 주/);
  assert.match(t(topic.observing[2]), /수성과 금성.*충이 일어나지/);
  assert.doesNotMatch(topic.observing.map((tip) => t(tip)).join(' '), /최대 이각/);
});

void test('Korean elongation guide keeps facts, observing times, and solar safety aligned', () => {
  const topic = eventTopic('elongation')!;
  const t = translator('ko');
  assert.match(t(topic.intro), /동방 최대 이각.*일몰 후.*서방 최대 이각.*일출 전/);
  assert.match(t(topic.sections[0].text), /수성.*18°.*28°.*금성.*47°/);
  assert.match(t(topic.sections[1].text), /위상.*반원.*내합/);
  assert.deepEqual(topic.facts.map(({ label, value }) => [t(label), t(value)]), [
    ['수성의 최대 이각', '약 18°~28°'],
    ['금성의 최대 이각', '약 45°~47°'],
    ['동방 최대 이각', '일몰 후 서쪽'],
    ['서방 최대 이각', '일출 전 동쪽'],
  ]);
  assert.match(t(topic.observing[0]), /일몰 후.*일출 전.*40분/);
  assert.match(t(topic.observing[1]), /−4\.8.*낮.*광학 기기.*안 됩니다/);
  assert.match(t(topic.observing[2]), /태양.*지평선 위.*광학 기기.*절대.*태양 필터/);
  assert.doesNotMatch(t(topic.observing[2]), /트랜싯/);
  assert.equal(t('凌日'), '태양면 통과');
});

void test('elongation guide distinguishes angular separation from local visibility in every locale', () => {
  const topic = eventTopic('elongation')!;
  for (const locale of codes) {
    const t = translator(locale);
    const copy = [topic.summary, topic.headline, topic.intro, topic.observing[0]];
    for (const key of copy) {
      assert.ok(t(key), `${locale}: missing copy`);
      if (locale !== 'zh-CN') assert.notEqual(t(key), key, `${locale}: untranslated copy`);
    }
    assert.ok(t(topic.summary).length > 20, locale);
    assert.ok(t(topic.intro).length > 80, locale);
    assert.ok(t(topic.observing[0]).length > 40, locale);
  }
  assert.match(topic.summary, /地点和季节/);
  assert.match(topic.intro, /纬度.*黄道与地平线/);
  assert.match(topic.observing[0], /暮光.*高度与亮度/);
  assert.doesNotMatch(topic.headline, /最容易/);
});

void test('perihelion guide separates irradiance from local temperature in every language', () => {
  const topic = eventTopic('perihelion-aphelion')!;
  const copy = [topic.intro, topic.sections[0].text, topic.observing[2]];
  assert.match(topic.sections[0].text, /大气顶.*6\.8%.*不是气温差/);
  assert.match(topic.sections[0].text, /纬度、大气、海陆分布和热惯性/);
  assert.ok(
    topic.sources.some(({ url }) =>
      url.includes('gml.noaa.gov/grad/about/rad.html'),
    ),
  );
  for (const locale of codes) {
    const t = translator(locale);
    for (const item of copy) {
      assert.ok(t(item).length > 10, locale);
      if (locale !== 'zh-CN') assert.notEqual(t(item), item, locale);
    }
  }
  const english = translator('en')(topic.sections[0].text);
  assert.match(
    english,
    /6\.8%.*top of the atmosphere.*not a temperature difference/i,
  );
  assert.match(english, /latitude.*atmosphere.*thermal inertia/i);
});

void test('Leonids guidance qualifies radiant timing by location in every language', () => {
  const tip = eventTopic('leonids')!.observing[0];
  assert.match(tip, /升起时间和高度因地点而异.*多数地点.*月落和晨曦/);
  for (const locale of codes) {
    const copy = translator(locale)(tip);
    assert.ok(copy.length > 30, locale);
    if (locale !== 'zh-CN') assert.notEqual(copy, tip, locale);
  }
  assert.match(translator('en')(tip), /rise time and height vary by location.*later half of the night.*moonset and dawn/i);
  assert.doesNotMatch(translator('en')(tip), /rises after midnight/i);
});

void test('Korean occultation guide maps each field to its own meaning', () => {
  const topic = eventTopic('occultation')!;
  const t = translator('ko');
  assert.equal(t(topic.name), '엄폐');
  assert.match(t(topic.summary), /가까운 천체.*먼 천체/);
  assert.match(t(topic.season), /매달/);
  assert.match(t(topic.headline), /초 단위/);
  assert.match(t(topic.intro), /13°.*소행성/);
  assert.match(t(topic.sections[0].heading), /대기/);
  assert.match(t(topic.sections[0].text), /쌍성/);
  assert.match(t(topic.sections[1].heading), /측정/);
  assert.match(t(topic.sections[1].text), /1977년.*고리/);
  assert.match(t(topic.facts[0].value), /항성.*행성/);
  assert.match(t(topic.facts[2].value), /달.*넓은 지역.*소행성.*더 좁/);
  assert.match(t(topic.facts[3].value), /1977년.*고리/);
  assert.match(t(topic.observing[0]), /관측 위치/);
  assert.match(t(topic.observing[1]), /휴대전화/);
  assert.match(t(topic.observing[2]), /행성.*첫 접촉.*전체 지속 시간/);
  assert.match(t(eventTopic('transit')!.observing[0]), /태양 필터/);
});

void test('opposition guide qualifies viewing hours and closest approach in every language', () => {
  const topic = eventTopic('opposition')!;
  assert.match(topic.intro, /地点、季节.*最近距离与最大视直径不一定/);
  assert.match(topic.intro, /冲日规划器/);
  assert.match(topic.facts[1].value, /依地点和季节而异/);
  for (const locale of codes) {
    const t = translator(locale);
    for (const copy of [topic.summary, topic.intro, topic.facts[1].value]) {
      assert.ok(t(copy).length > 0, locale);
      if (locale !== 'zh-CN') assert.notEqual(t(copy), copy, locale);
    }
  }
  assert.match(translator('en')(topic.intro), /need not coincide exactly with opposition/);
  assert.doesNotMatch(translator('en')(topic.summary), /visible all night|at its brightest/);
});

void test('Geminids guide separates parent association from the unresolved release mechanism', () => {
  const topic = eventTopic('geminids')!;
  assert.deepEqual(topic.bodies, ['phaethon']);
  const explanation = topic.sections[0].text;
  assert.match(explanation, /3200 法厄同.*0\.14 AU.*仍在研究/);
  assert.match(explanation, /钠气体.*未检出相应的尘埃.*不能排除/);
  assert.doesNotMatch(explanation, /至今仍在变浓|受热开裂并抛出尘埃/);
  assert.ok(topic.sources.some(({ url }) => url.includes('asteroids-comet-like-tail-is-not-made-of-dust')));
  assert.ok(topic.sources.some(({ url }) => url.includes('jpl.nasa.gov/sb/meteor_streams')));
  for (const locale of codes) {
    const copy = translator(locale)(explanation);
    assert.ok(copy.length > 100, locale);
    if (locale !== 'zh-CN') assert.notEqual(copy, explanation, locale);
  }
  assert.match(translator('en')(explanation), /remains under study.*did not detect corresponding dust/);
});

void test('Geminids observing guidance qualifies location and weather in every language', () => {
  const topic = eventTopic('geminids')!;
  const copy = [topic.intro, topic.sections[1].text, topic.observing[0]];
  assert.match(topic.intro, /北半球.*南半球.*较低/);
  assert.match(topic.sections[1].text, /辐射点高度、天色和月光.*当地天气/);
  assert.match(topic.observing[0], /北半球.*南半球.*月光/);
  for (const locale of codes) {
    const t = translator(locale);
    for (const item of copy) {
      const translated = t(item);
      assert.ok(translated.length > 30, locale);
      if (locale !== 'zh-CN') assert.notEqual(translated, item, locale);
    }
  }
  assert.match(translator('en')(topic.intro), /Northern Hemisphere.*Southern Hemisphere.*later/);
  assert.match(translator('en')(topic.sections[1].text), /radiant height.*moonlight.*local weather/);
});

void test('meteor shower ZHR explanation is available in every language', () => {
  for (const locale of codes) {
    const copy = translator(locale)(zhrExplanation);
    if (locale !== 'zh-CN') assert.notEqual(copy, zhrExplanation, locale);
    assert.match(copy, /ZHR/);
    assert.ok(copy.length > 80, locale);
  }
  assert.equal(topicsByCategory('meteor-shower').length, 8);
});

void test('equinox guide measures axial tilt from the orbital normal in every language', () => {
  const overview = eventTopic('equinox-solstice')!.intro;
  assert.match(overview, /轨道面的垂线倾斜约 23\.4°/);
  const normals: Record<Locale, RegExp> = {
    'zh-CN': /轨道面的垂线/,
    en: /perpendicular to its orbital plane/,
    ja: /公転面に垂直/,
    nl: /loodlijn op haar baanvlak/,
    pt: /perpendicular ao seu plano orbital/,
    de: /Senkrechte auf ihre Bahnebene/,
    ko: /공전 궤도면에 수직/,
    es: /perpendicular a su plano orbital/,
    fr: /perpendiculaire à son plan orbital/,
    it: /perpendicolare al piano orbitale/,
    ru: /перпендикуляру к плоскости/,
    tr: /yörünge düzlemine dik/,
  };
  for (const locale of codes) {
    const copy = translator(locale)(overview);
    assert.match(copy, normals[locale], locale);
    assert.match(copy, /23[.,]4°/, locale);
  }
});

void test('Perseids guidance qualifies radiant visibility by latitude in every language', () => {
  const topic = eventTopic('perseids')!;
  for (const locale of codes) {
    const t = translator(locale);
    if (locale !== 'zh-CN') {
      assert.notEqual(t(topic.intro), topic.intro, locale);
      assert.notEqual(t(topic.observing[0]), topic.observing[0], locale);
    }
    assert.ok(t(topic.intro).length > 0);
    assert.ok(t(topic.observing[0]).length > 0);
  }
  assert.match(topic.intro, /取决于纬度/);
  assert.match(topic.observing[0], /辐射点升起不保证能看到流星/);
  assert.match(translator('en')(topic.intro), /depends on latitude/);
  assert.match(translator('en')(topic.observing[0]), /does not guarantee visible meteors/);
});

void test('transit guidance qualifies solar projection and optical filtering in every language', () => {
  const topic = eventTopic('transit');
  assert.ok(topic);
  assert.match(topic.observing[0], /物镜前.*滤镜.*日食眼镜不能代替/);
  assert.match(topic.observing[1], /针孔投影.*不通过孔直视.*全程监管.*目镜.*寻星镜/);
  assert.ok(topic.sources.some((source) => source.url.includes('script_35806_00.html')));
  assert.ok(topic.sources.some((source) => source.url.includes('AAS-Chou-Tech-Report')));
  for (const locale of codes) {
    const t = translator(locale);
    for (const tip of topic.observing.slice(0, 2)) {
      const translated = t(tip);
      assert.ok(translated.length > 50, locale);
      if (locale !== 'zh-CN') assert.notEqual(translated, tip, locale);
    }
    assert.doesNotMatch(t(topic.observing[1]), /Projection is safe|投影法既安全|投影法は安全/i);
  }
});

void test('planet planner support is limited to the topics whose dates it computes', () => {
  for (const topic of topicsByCategory('planet-aspect')) {
    const tab = eventPlanetPlannerTab(topic);
    if (['opposition', 'transit', 'elongation', 'conjunction'].includes(topic.id)) {
      assert.equal(tab, topic.id);
      assert.ok(eventAction(topic, 'en').path.includes(`planner=${tab}`));
    } else {
      assert.equal(tab, undefined, topic.id);
      assert.ok(!eventAction(topic, 'en').path.includes('planner='), topic.id);
    }
  }
});

void test('concept lists exclude dated occurrences and retain planetary planner links', () => {
  assert.equal(eventTopic('saturn-opposition'), undefined);
  assert.deepEqual(
    topicsByCategory('planet-aspect').map((topic) => topic.id),
    ['conjunction', 'opposition', 'elongation', 'transit', 'occultation'],
  );
  for (const locale of codes) {
    assert.match(
      eventAction(eventTopic('opposition')!, locale).path,
      /planner=opposition$/,
    );
    assert.match(
      eventAction(eventTopic('transit')!, locale).path,
      /planner=transit$/,
    );
    assert.match(
      eventAction(eventTopic('elongation')!, locale).path,
      /planner=elongation$/,
    );
    assert.match(eventAction(eventTopic('conjunction')!, locale).path, /planner=conjunction$/);
  }
});

void test('every topic is addressable, categorized and complete', () => {
  assert.ok(eventTopics.length > 0);
  const ids = eventTopics.map((topic) => topic.id);
  assert.equal(new Set(ids).size, ids.length);
  const categoryIds = eventCategories.map((category) => category.id);
  assert.equal(new Set(categoryIds).size, categoryIds.length);
  for (const topic of eventTopics) {
    assert.match(topic.id, slug, topic.id);
    assert.equal(eventTopic(topic.id), topic);
    assert.equal(eventCategory(topic.category).id, topic.category);
    assert.ok(topic.sections.length >= 2, topic.id);
    assert.ok(topic.facts.length >= 3, topic.id);
    assert.ok(topic.observing.length >= 2, topic.id);
    const labels = topic.facts.map((fact) => fact.label);
    assert.equal(new Set(labels).size, labels.length, topic.id);
    // The page prints the recurrence beside the facts; a repeat would read twice.
    assert.ok(!labels.includes('发生频率'), topic.id);
  }
  // Every category carries at least one topic, and the index shows them all.
  const listed = eventCategories.flatMap((category) =>
    topicsByCategory(category.id),
  );
  assert.deepEqual(new Set(listed), new Set(eventTopics));
  for (const category of eventCategories)
    assert.ok(topicsByCategory(category.id).length > 0, category.id);
});

void test('topics cite reachable sources and link only to catalogued bodies', () => {
  for (const topic of eventTopics) {
    assert.ok(topic.sources.length >= 2, topic.id);
    for (const source of topic.sources) {
      assert.match(source.url, /^https:\/\//, `${topic.id}: ${source.url}`);
      assert.doesNotMatch(source.name, /\p{Script=Han}/u, topic.id);
    }
    const urls = topic.sources.map((source) => source.url);
    assert.equal(new Set(urls).size, urls.length, topic.id);
    for (const id of topic.bodies)
      assert.ok(catalogEntry(id), `${topic.id}: unknown body ${id}`);
    assert.equal(new Set(topic.bodies).size, topic.bodies.length, topic.id);
  }
});

void test('guide copy is translated in every language', () => {
  for (const locale of codes) {
    const t = translator(locale);
    const strings = [
      ...eventCategories.flatMap((category) => [
        category.name,
        category.summary,
      ]),
      ...eventTopics.flatMap((topic) => [
        topic.name,
        topic.season,
        topic.summary,
        topic.headline,
        topic.intro,
        ...topic.sections.flatMap((section) => [section.heading, section.text]),
        ...topic.facts.flatMap((fact) => [fact.label, fact.value]),
        ...topic.observing,
      ]),
    ];
    for (const key of strings) {
      const translated = t(key);
      assert.ok(translated.trim().length > 0, `${locale}: ${key}`);
      if (locale === 'en')
        assert.doesNotMatch(translated, /\p{Script=Han}/u, key);
    }
  }
});

void test('Venus brightness guidance distinguishes approximate peak apparent magnitude from an elongation prediction', () => {
  const observing = eventTopic('elongation')!.observing;
  const brightness = observing.find((line) => line.includes('−4.8'))!;
  assert.ok(brightness);
  assert.match(brightness, /最亮时视星等约为 −4\.8/);
  assert.match(brightness, /相位和距离变化/);
  assert.ok(observing.some((line) => line.includes('绝不要用光学设备搜寻')));

  for (const locale of codes) {
    const translated = translator(locale)(brightness);
    if (locale !== 'zh-CN')
      assert.notEqual(translated, brightness, `${locale}: missing translation`);
    assert.match(translated, /−4[.,]8/, locale);
    assert.doesNotMatch(translated, /−4(?:\s|\s*等)/, locale);
  }
  assert.match(translator('en')(brightness), /apparent magnitude of about −4\.8/);
  assert.match(translator('en')(brightness), /varies with phase and distance/);
  assert.match(translator('ja')(brightness), /視等級は約 −4\.8/);
});

void test('Venus elongation recurrence describes the same direction and unequal intervening intervals', () => {
  const topic = eventTopic('elongation')!;
  assert.match(topic.season, /同方向大距约每 19 个月重复.*另一方向.*间隔并不相等/);
  assert.ok(topic.facts.some((fact) => fact.label === '东大距'));
  assert.ok(topic.facts.some((fact) => fact.label === '西大距'));

  for (const locale of codes) {
    const recurrence = translator(locale)(topic.season);
    assert.match(recurrence, /19/, locale);
    if (locale !== 'zh-CN') assert.notEqual(recurrence, topic.season, locale);
    assert.ok(recurrence.length > 25, locale);
  }
  assert.match(translator('en')(topic.season), /same direction.*opposite-direction.*unequal intervals/);
  assert.match(translator('ja')(topic.season), /同じ方向.*反対方向.*等しくない/);
});

void test('lunar eclipse recurrence counts every type worldwide by calendar year', () => {
  const recurrence = eventTopic('lunar-eclipse')?.season;
  assert.equal(recurrence, '全球每公历年 2 至 5 次，含半影月食');
  assert.equal(
    translator('en')(recurrence),
    'Worldwide, 2–5 per calendar year, including penumbral eclipses',
  );
  assert.equal(
    translator('ja')(recurrence),
    '世界全体で暦年に2〜5回（半影月食を含む）',
  );
});

void test('lunar eclipse guide distinguishes penumbral, partial and total stages', () => {
  const topic = eventTopic('lunar-eclipse');
  assert.ok(topic);
  assert.match(topic.intro, /只有月全食.*完全进入地球本影/);
  assert.match(topic.intro, /通常需要约一小时/);
  const stages = topic.sections.find((section) => section.heading === '半影、偏食与全食');
  assert.ok(stages);
  assert.match(stages.text, /半影月食.*没有进入本影/);
  assert.match(stages.text, /月偏食.*只有部分月面进入本影/);
  assert.match(stages.text, /只有月全食.*完全进入本影/);
  assert.match(stages.text, /半影食分.*不是本影面积遮掩比例/);
  for (const locale of codes) {
    const translate = translator(locale);
    for (const source of [topic.intro, stages.text]) {
      assert.ok(translate(source).length > 100, locale);
      if (locale !== 'zh-CN') assert.notEqual(translate(source), source, locale);
    }
  }
});

void test('solar eclipse recurrence distinguishes worldwide events from local visibility', () => {
  const topic = eventTopic('solar-eclipse');
  assert.ok(topic);
  assert.equal(topic.season, '全球每公历年 2 至 5 次');
  const visibility = topic.observing.at(-1);
  assert.equal(
    visibility,
    '全球日食次数不代表当地可见次数；只有食影经过观测地点时，才能在那里看到日食。',
  );
  for (const locale of codes) {
    const t = translator(locale);
    if (locale !== 'zh-CN') {
      assert.notEqual(t(topic.season), topic.season, locale);
      assert.notEqual(t(visibility), visibility, locale);
    }
    assert.ok(t(visibility).trim(), locale);
  }
  assert.equal(
    translator('en')(topic.season),
    'Worldwide, 2–5 per calendar year',
  );
  assert.match(
    translator('en')(visibility),
    /only when its shadow reaches your observing site/i,
  );
  assert.match(translator('ja')(topic.season), /世界全体.*暦年.*2〜5/);
});

void test('moon phase viewing directions are qualified for each hemisphere', () => {
  const section = eventTopic('moon-phases')?.sections.find(
    (item) => item.heading === '上弦与下弦怎么分',
  );
  assert.ok(section);
  for (const [locale, northSouth, latitude, timing] of [
    [
      'zh-CN',
      /北半球中纬度常位于南侧天空.*南半球中纬度则常位于北侧/,
      /半球、纬度和月亮在天空中的高度.*靠近赤道/,
      /通常在朔后约七天.*通常在望后约七天.*上弦偏向前半夜、下弦偏向后半夜/,
    ],
    [
      'en',
      /mid latitudes.*southern sky for northern observers.*northern sky for southern observers/,
      /hemisphere, latitude and the Moon's height.*near the equator/,
      /usually appears about seven days after new Moon.*usually appears about seven days after full Moon.*rough guide.*first half of the night.*second/,
    ],
    [
      'ja',
      /中緯度.*北半球.*南寄りの空.*南半球.*北寄りの空/,
      /半球、緯度、月の空での高度.*赤道近く/,
      /通常、新月の約 7 日後.*通常、満月の約 7 日後.*目安として.*夜の前半.*後半/,
    ],
  ] as const) {
    const copy = translator(locale)(section.text);
    assert.match(copy, northSouth, locale);
    assert.match(copy, latitude, locale);
    assert.match(copy, timing, locale);
  }
});

void test('solar eclipse guidance separates direct viewing, filtered optics and local totality', () => {
  const tips = eventTopic('solar-eclipse')?.observing;
  assert.ok(tips);
  assert.equal(tips.length, 7);
  for (const [locale, direct, optics, eyepiece, totality] of [
    [
      'zh-CN',
      /ISO 12312-2.*日食眼镜/,
      /物镜前端.*牢固.*太阳滤镜/,
      /不能用日食眼镜.*目镜/,
      /当地进入全食.*完全遮住.*重新/,
    ],
    [
      'en',
      /ISO 12312-2.*eclipse glasses|eclipse glasses.*ISO 12312-2/,
      /securely.*front of the optics/,
      /Eclipse glasses or an eyepiece filter are not substitutes.*never look through optics/,
      /totality at your location.*completely covers.*Put it back on/,
    ],
    [
      'ja',
      /ISO 12312-2.*日食グラス/,
      /対物側の前端にしっかり/,
      /日食グラス.*接眼側.*代用できません/,
      /観測地点が皆既.*完全に覆って.*かけ直して/,
    ],
  ] as const) {
    const t = translator(locale);
    const translated = tips.map((tip) => t(tip));
    assert.match(translated[0], direct, locale);
    assert.match(translated[2], optics, locale);
    assert.match(translated[2], eyepiece, locale);
    assert.match(translated[3], totality, locale);
  }
});

void test('solar eclipse viewers are checked for damage before every use in every language', () => {
  const tips = eventTopic('solar-eclipse')?.observing;
  assert.ok(tips);
  const inspection = tips[1];
  assert.match(
    inspection,
    /每次使用前.*日食眼镜.*手持太阳观测镜.*撕裂.*划伤.*其他损坏.*停止使用并更换/,
  );
  for (const locale of codes) {
    const translated = translator(locale)(inspection);
    assert.ok(translated.length > 50, locale);
    if (locale !== 'zh-CN') assert.notEqual(translated, inspection, locale);
  }
  assert.match(
    translator('en')(inspection),
    /before every use.*torn.*scratched.*damaged.*replace/,
  );
  assert.match(
    translator('ja')(inspection),
    /毎回使用前.*破れ.*傷.*損傷.*交換/,
  );
  assert.match(translator('ko')(tips[0]), /ISO 12312-2.*일식 안경/);
  assert.match(
    translator('ko')(inspection),
    /사용하기 전에 매번.*찢어짐.*긁힘.*손상.*교체/,
  );
});

void test('solar eclipse types include local and event-wide partial eclipses', () => {
  const section = eventTopic('solar-eclipse')?.sections[0];
  assert.ok(section);
  for (const [locale, heading, penumbra, partialOnly, centralPath] of [
    [
      'zh-CN',
      /偏食、全食、环食与全环食/,
      /半影.*一部分.*偏食/,
      /只有半影.*整场日食.*偏食/,
      /中央食带之外.*同一次日食.*偏食/,
    ],
    [
      'en',
      /Partial, total, annular and hybrid/,
      /penumbra.*partial eclipse.*part of the Sun/,
      /only the penumbra.*entire event is partial/,
      /Outside the central path.*same event/,
    ],
    [
      'ja',
      /部分食・皆既食・金環食・金環皆既食/,
      /半影.*一部.*部分食/,
      /半影だけ.*日食全体.*部分食/,
      /中心食帯の外.*同じ日食.*部分食/,
    ],
  ] as const) {
    const t = translator(locale);
    assert.match(t(section.heading), heading, locale);
    assert.match(t(section.text), penumbra, locale);
    assert.match(t(section.text), partialOnly, locale);
    assert.match(t(section.text), centralPath, locale);
  }
});

void test('annular eclipse guide explains the antumbra in every language', () => {
  const topic = eventTopic('solar-eclipse')!;
  const section = topic.sections.find(({ heading }) => heading === '反本影与环食')!;
  assert.ok(section);
  assert.match(section.text, /本影锥尖止于地球之前.*反本影.*地面.*月球视直径小于太阳.*环食/);
  for (const locale of codes) {
    const messages = languages[locale].messages;
    assert.ok(Object.hasOwn(messages, section.heading), `${locale}: missing heading`);
    assert.ok(Object.hasOwn(messages, section.text), `${locale}: missing explanation`);
    if (locale !== 'zh-CN') {
      assert.notEqual(translator(locale)(section.heading), section.heading);
      assert.notEqual(translator(locale)(section.text), section.text);
    }
  }
  assert.match(translator('en')(section.text), /umbral cone.*before reaching Earth.*antumbra.*ground.*annular eclipse/);
});

void test('Ursids guidance qualifies circumpolar viewing by latitude and darkness', () => {
  const ursids = eventTopic('ursids');
  assert.ok(ursids);
  const radiant = ursids.sections.find(
    (section) => section.heading === '拱极的辐射点',
  );
  assert.ok(radiant);
  for (const [locale, latitude, horizon, darkness, south] of [
    ['zh-CN', /北半球中高纬度/, /低纬度.*升落/, /天空.*暗/, /南半球.*难以观测/],
    [
      'en',
      /northern mid and high latitudes/,
      /lower northern latitudes.*rise and set/,
      /bright sky/,
      /difficult.*southern/,
    ],
    [
      'ja',
      /北半球の中・高緯度/,
      /低緯度.*昇り沈み/,
      /空が明るい/,
      /南半球.*困難/,
    ],
  ] as const) {
    const t = translator(locale);
    assert.match(t(ursids.summary), latitude);
    assert.match(t(radiant.text), horizon);
    assert.match(t(radiant.text), darkness);
    assert.match(t(radiant.text), south);
    assert.match(t(ursids.observing[0]), latitude);
    assert.doesNotMatch(t(ursids.observing[0]), /任何时段|any hour|どの時間帯/);
  }
});
