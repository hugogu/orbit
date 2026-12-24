import { AstroTime } from 'astronomy-engine';
import { Vector3 } from 'three';
import { DAY_MS, J2000_MS } from './simulation-time';
import {
  orbitPosition,
  eccentricPosition,
  type OrbitalElements,
} from './solar';

export type Comet = OrbitalElements & {
  id: string;
  name: string;
  en: string;
  color: string;
  /** Neutral low-albedo nucleus color; the brighter color is reserved for paths and activity. */
  surfaceColor: string;
  /** Local normalized mesh key. The model is fetched only when this comet is selected. */
  shapeModel: string | null;
  /** Whether the bundled mesh is measured from observations or an explicit approximation. */
  shapeKind: 'measured' | 'observational-approximation' | 'schematic';
  shapeSource: string;
  shapeSourceUrl: string;
  /** A map registered to the bundled nucleus mesh. */
  texture?: string;
  description: string;
  fact: string;
  source: string;
};

export const cometModelNote =
  '位置由共享日期和 JPL 带历元轨道参数计算。二体模型省略行星摄动和喷气效应，距离历元越远，回归时间的误差越大。';
export const cometVisualNote =
  '彗核采用观测形状、近似形状或明确标注的示意球体。表面地图只覆盖已观测区域，缺失处以素色表示。自转、彗发和彗尾为示意。';

// Rounded JPL SBDB osculating elements retrieved 2026-09-07.
// The epoch-aware solutions below retain the full precision SBDB snapshot.
export const comets: Comet[] = [
  {
    id: 'halley',
    name: '哈雷彗星',
    en: '1P / HALLEY',
    color: '#8de5ed',
    surfaceColor: '#5b564e',
    shapeModel: 'halley',
    shapeKind: 'measured',
    shapeSource: 'Phil Stooke / NASA PDS Small Body Shape Models V2.0',
    shapeSourceUrl: 'https://sbn.psi.edu/pds/resource/stkshape.html',
    au: 17.9,
    e: 0.968,
    inc: 162,
    period: 27700,
    phase: 0,
    distance: 55.49,
    description:
      '约每 76 年回归一次的著名周期彗星。它逆向绕太阳运行，轨道从金星轨道以内一直延伸到海王星之外。',
    fact: '上一次回归是 1986 年，预计下一次为 2061 年。它留下的碎屑与宝瓶座 η、猎户座流星雨有关。',
    source: '1p-halley',
  },
  {
    id: 'encke',
    name: '恩克彗星',
    en: '2P / ENCKE',
    color: '#b2e9be',
    surfaceColor: '#514d46',
    shapeModel: 'encke',
    shapeKind: 'observational-approximation',
    shapeSource:
      'JPL SBDB physical constraints; no public global nucleus model',
    shapeSourceUrl: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2P',
    au: 2.22,
    e: 0.847,
    inc: 11.4,
    period: 1210,
    phase: 0,
    distance: 6.882,
    description:
      '一颗约 3.3 年就绕太阳一周的短周期彗星，彗核直径约 4.8 公里。它的回归节奏远比哈雷彗星快。',
    fact: '它以计算出其轨道的恩克命名，而不是最初的发现者。金牛座流星群与它有关。',
    source: '2p-encke',
  },
  {
    id: '67p',
    name: '67P 彗星',
    en: '67P / CHURYUMOV–GERASIMENKO',
    color: '#f3c88e',
    surfaceColor: '#62584b',
    shapeModel: '67p',
    shapeKind: 'measured',
    shapeSource: 'ESA/RMOC SPC-ESA MTP009 / ESA Planetary Science Archive',
    shapeSourceUrl:
      'https://archives.esac.esa.int/psa/ftp/INTERNATIONAL-ROSETTA-MISSION/SHAPE/RO-C-MULTI-5-67P-SHAPE-V1.0/',
    au: 3.46,
    e: 0.641,
    inc: 7.04,
    period: 2350,
    phase: 0,
    distance: 10.726,
    description:
      '丘留莫夫—格拉西缅科彗星，是罗塞塔任务的目的地。这颗木星族彗星的轨道曾被木星引力显著改变。',
    fact: '2014 年，罗塞塔探测器与菲莱着陆器实现了人类首次绕彗星运行和彗星表面着陆。',
    source: '67p-churyumov-gerasimenko',
  },
  {
    id: 'hale-bopp',
    name: '海尔—波普彗星',
    en: 'C/1995 O1 / HALE–BOPP',
    color: '#b7b6ff',
    surfaceColor: '#5e5952',
    shapeModel: 'hale-bopp',
    shapeKind: 'observational-approximation',
    shapeSource:
      'NASA Science observed nucleus size; no public global nucleus model',
    shapeSourceUrl:
      'https://science.nasa.gov/solar-system/comets/c-1995-o1-hale-bopp/',
    au: 177,
    e: 0.995,
    inc: 89.3,
    period: 863000,
    phase: 0,
    distance: 548.7,
    description:
      '1997 年的大彗星，拥有巨大的彗核，曾长时间肉眼可见。它以接近垂直黄道的方向，深入遥远的外太阳系。',
    fact: '绕行一圈需要数千年。长周期彗星的轨道会受行星引力扰动，周期取决于采用的轨道历元，不能据此模型预测回归日期。',
    source: 'c-1995-o1-hale-bopp',
  },
  {
    id: 'tempel-1',
    name: '坦普尔 1 号彗星',
    en: '9P / TEMPEL 1',
    color: '#9ad6ee',
    surfaceColor: '#6b6258',
    shapeModel: 'tempel-1',
    shapeKind: 'measured',
    shapeSource: 'Farnham and Thomas / NASA PDS Deep Impact and Stardust-NExT',
    shapeSourceUrl:
      'https://pds-smallbodies.astro.umd.edu/holdings/dif-c-hriv_its_mri-5-tempel1-shape-v2.0/dataset.shtml',
    texture: 'comet_tempel-1',
    au: 3.146,
    e: 0.509696,
    inc: 10.47,
    period: 2038,
    phase: 0,
    distance: 9.753,
    description: '深度撞击号与星尘号先后造访了这颗短周期彗星。',
    fact: '两次飞掠的影像覆盖了彗核的不同区域。',
    source: '9p-tempel-1',
  },
  {
    id: 'borrelly',
    name: '博雷利彗星',
    en: '19P / BORRELLY',
    color: '#e1c3f4',
    surfaceColor: '#635b51',
    shapeModel: 'borrelly',
    shapeKind: 'observational-approximation',
    shapeSource: 'Kirk, Oberst and Giese / NASA PDS Deep Space 1',
    shapeSourceUrl:
      'https://pds-smallbodies.astro.umd.edu/holdings/ds1-c-micas-5-borrelly-dem-v1.0/dataset.shtml',
    texture: 'comet_borrelly',
    au: 3.607,
    e: 0.637905,
    inc: 29.32,
    period: 2502,
    phase: 0,
    distance: 11.182,
    description: '深空一号拍到了博雷利狭长而不规则的彗核。',
    fact: '深空一号飞掠时只拍到了部分彗核表面。',
    source: '19p-borrelly',
  },
  {
    id: 'wild-2',
    name: '维尔特 2 号彗星',
    en: '81P / WILD 2',
    color: '#aee9ce',
    surfaceColor: '#6b635b',
    shapeModel: 'wild-2',
    shapeKind: 'measured',
    shapeSource: 'Farnham, Duxbury and Li / NASA PDS Stardust NAVCAM',
    shapeSourceUrl:
      'https://pds-smallbodies.astro.umd.edu/holdings/sdu-c-navcam-5-wild2-shape-model-v2.1/dataset.shtml',
    texture: 'comet_wild-2',
    au: 3.45,
    e: 0.537399,
    inc: 3.24,
    period: 2340,
    phase: 0,
    distance: 10.694,
    description: '星尘号采集了维尔特 2 号彗星的尘粒并带回地球。',
    fact: '星尘号在飞掠时拍摄了彗核受光的一侧。',
    source: '81p-wild',
  },
  {
    id: 'hartley-2',
    name: '哈特利 2 号彗星',
    en: '103P / HARTLEY 2',
    color: '#f2bda9',
    surfaceColor: '#695f56',
    shapeModel: 'hartley-2',
    shapeKind: 'measured',
    shapeSource: 'Farnham and Thomas / NASA PDS EPOXI',
    shapeSourceUrl:
      'https://pds-smallbodies.astro.umd.edu/holdings/dif-c-hriv_mri-5-hartley2-shape-v1.0/dataset.shtml',
    texture: 'comet_hartley-2',
    au: 3.476,
    e: 0.693598,
    inc: 13.6,
    period: 2367,
    phase: 0,
    distance: 10.775,
    description: 'EPOXI 飞掠拍到一颗两端鼓起、中央狭窄的彗核。',
    fact: '两端的粗糙地形与中间较平滑的颈部形成对比。',
    source: '103p-hartley-hartley-2',
  },
  {
    id: 'tempel-tuttle',
    name: '坦普尔—塔特尔彗星',
    en: '55P / TEMPEL–TUTTLE',
    color: '#b5d8ed',
    surfaceColor: '#625c55',
    shapeModel: null,
    shapeKind: 'schematic',
    shapeSource: 'ORBIT schematic sphere; orbit data NASA/JPL SBDB',
    shapeSourceUrl:
      'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=55P',
    au: 10.338,
    e: 0.90555,
    inc: 162.487,
    period: 12141.56,
    phase: 0,
    distance: 32.05,
    description:
      '狮子座流星雨的母彗星，约 33 年绕太阳一周。画面中的球形彗核与彗尾仅为示意。',
    fact: '轨道与地球轨道接近不等于预测流星暴；流星暴还取决于历次回归留下的尘埃细丝。',
    source: '55p-tempel-tuttle',
  },
];

// epoch JD(TDB), a(AU), e, i/node/peri/M(degrees), period(days).
// https://ssd-api.jpl.nasa.gov/sbdb.api?full-prec=true&sstr=1P (and 2P, 67P, C/1995 O1).
const solutions: Record<string, number[]> = {
  // NASA/JPL SBDB solution J985/69, retrieved 2026-12-24; ecliptic J2000, JD(TDB), AU, degrees, days.
  'tempel-tuttle': [
    2451040.5, 10.3383382297577, 0.905552720972412, 162.486575379434,
    235.270989149082, 172.5002736828059, 4.97833968468816, 12141.56115249823,
  ],
  halley: [
    2439875.5, 17.92863504856923, 0.9679359956953211, 162.1905300439129,
    59.09894720612437, 112.2414314637764, 274.3823371366792, 27728.04608790421,
  ],
  encke: [
    2459897.5, 2.219666462919362, 0.8474743598998141, 11.38392682811341,
    334.1444955507088, 187.1788051568751, 257.9773631508835, 1207.897291208371,
  ],
  '67p': [
    2457305.5, 3.462249490129549, 0.6409081308996354, 7.040294937543767,
    50.13557377155012, 12.79824970228189, 8.859927425218402, 2353.076067903661,
  ],
  'hale-bopp': [
    2459837.5, 177.4333839117583, 0.9949810027633206, 89.28759424740302,
    282.7334213961641, 130.4146670659176, 3.878386339423241, 863279.5034870314,
  ],
  // NASA/JPL SBDB snapshots retrieved 2026-11-30.
  'tempel-1': [
    2457475.5, 3.146093060556979, 0.509695954322409, 10.47345884586652,
    68.75311527942465, 179.1979247447119, 337.4679645861071, 2038.242129706023,
  ],
  borrelly: [
    2459286.5, 3.606961348253051, 0.637905167468658, 29.31742259578772,
    74.29810325407669, 351.8632567518044, 313.1295527995831, 2502.134549097954,
  ],
  'wild-2': [
    2458808.5, 3.449745576963111, 0.5373989073846863, 3.237004173608168,
    136.1102208500619, 41.72523085114398, 187.5966814232084, 2340.340383523585,
  ],
  'hartley-2': [
    2457152.5, 3.475652487146584, 0.6935978573940613, 13.59946797122405,
    219.7421743331336, 181.3218438419628, 251.7821727285582, 2366.753060797867,
  ],
};
export function cometElements(comet: Comet) {
  const [epoch, au, e, inc, node, peri, mean, period] = solutions[comet.id];
  return {
    epoch,
    au,
    e,
    inc,
    node,
    peri,
    mean,
    period,
    phase: (mean * Math.PI) / 180,
    distance: au * 3.1,
  };
}
function orientComet(comet: Comet, p: number[]): [number, number, number] {
  const { inc, node, peri } = cometElements(comet),
    deg = Math.PI / 180;
  const v = new Vector3(p[0], -p[2], 0)
    .applyAxisAngle(new Vector3(0, 0, 1), peri * deg)
    .applyAxisAngle(new Vector3(1, 0, 0), inc * deg)
    .applyAxisAngle(new Vector3(0, 0, 1), node * deg);
  return [v.x, v.z, -v.y];
}
export function cometPosition(comet: Comet, days: number) {
  const elements = cometElements(comet);
  return orientComet(
    comet,
    orbitPosition(
      { ...elements, inc: 0 },
      new AstroTime(days).tt - (elements.epoch - 2451545),
      'distance',
    ),
  );
}
export function cometOrbitPoint(comet: Comet, anomaly: number) {
  return orientComet(
    comet,
    eccentricPosition({ ...cometElements(comet), inc: 0 }, anomaly, 'distance'),
  );
}
export function cometPerihelion(
  comet: Comet,
  days: number,
  direction: 'next' | 'previous' = 'next',
) {
  const e = cometElements(comet);
  const tt = new AstroTime(days).tt;
  const first = e.epoch - 2451545 - (e.mean / 360) * e.period;
  const count = (tt - first) / e.period;
  let orbit = direction === 'next' ? Math.ceil(count) : Math.floor(count);
  const instant = () =>
    AstroTime.FromTerrestrialTime(first + orbit * e.period).date.getTime();
  // Recover the original UTC millisecond even if the day conversion drifted.
  const current = Math.round(J2000_MS + days * DAY_MS);
  let result = instant();
  // UTC dates round to milliseconds; an exact jump must not return the same event.
  while (direction === 'next' ? result <= current : result >= current) {
    orbit += direction === 'next' ? 1 : -1;
    result = instant();
  }
  return result;
}

export function cometActivity(distanceAU: number) {
  return Math.max(0, Math.min(1, (4 - distanceAU) / 3));
}
