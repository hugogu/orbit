import { constellationNames } from './constellations';
import type { Locale, Translate } from './i18n/languages';
import type { StarCatalog } from './star-catalog';

export type NamedStar = {
  id: string;
  name: string;
  iauName: string;
  hr: number;
  constellation: string;
  designation: string;
  /** IAU Catalogue of Star Names, J2000 degrees. */
  ra: number;
  dec: number;
  /** Reference V magnitude in the Bright Star Catalogue. */
  magnitude: number;
  summary: string;
  source?: string;
};

const nasaSky = 'https://science.nasa.gov/solar-system/skywatching/';
export const starNameSource =
  'https://iauarchive.eso.org/public/themes/naming_stars/';
export const brightStarSource =
  'https://cdsarc.cds.unistra.fr/viz-bin/ReadMe/V/50';
export const starAtlasSource =
  'https://eco2.mtk.nao.ac.jp/koyomi/faq/stars.html.en';

export const namedStars: readonly NamedStar[] = [
  {
    id: 'sirius',
    name: '天狼星',
    iauName: 'Sirius',
    hr: 2491,
    constellation: 'CMa',
    designation: 'α CMa',
    ra: 101.287155,
    dec: -16.716116,
    magnitude: -1.46,
    summary:
      '天狼星是地球夜空中视星等最亮的恒星。它位于大犬座，有一颗名为天狼星 B 的白矮星伴星。',
    source:
      'https://science.nasa.gov/missions/hubble/measuring-a-white-dwarf-star/',
  },
  {
    id: 'canopus',
    name: '老人星',
    iauName: 'Canopus',
    hr: 2326,
    constellation: 'Car',
    designation: 'α Car',
    ra: 95.987958,
    dec: -52.695661,
    magnitude: -0.72,
    summary:
      '老人星位于船底座，是夜空中仅次于天狼星的亮星。它在天球上偏南，越往北就越难看到。',
  },
  {
    id: 'arcturus',
    name: '大角星',
    iauName: 'Arcturus',
    hr: 5340,
    constellation: 'Boo',
    designation: 'α Boo',
    ra: 213.9153,
    dec: 19.1824,
    magnitude: -0.04,
    summary:
      '大角星是牧夫座的橙色巨星。沿北斗七星的斗柄弧线向外延伸，就能找到它。',
    source: `${nasaSky}what-are-asterisms/`,
  },
  {
    id: 'vega',
    name: '织女星',
    iauName: 'Vega',
    hr: 7001,
    constellation: 'Lyr',
    designation: 'α Lyr',
    ra: 279.23473,
    dec: 38.78369,
    magnitude: 0.03,
    summary:
      '织女星是天琴座最亮的恒星，与牛郎星和天津四组成夏季大三角。它也是中国七夕传说中的织女。',
    source: `${nasaSky}night-sky-network/summer-triangle-corner-vega/`,
  },
  {
    id: 'capella',
    name: '五车二',
    iauName: 'Capella',
    hr: 1708,
    constellation: 'Aur',
    designation: 'α Aur',
    ra: 79.172328,
    dec: 45.997991,
    magnitude: 0.08,
    summary:
      '五车二是御夫座最亮的恒星，也是冬季六边形的一角。肉眼看到的是一个光点，其中最亮的两颗恒星都是巨星。',
    source:
      'https://chandra.harvard.edu/edu/RFTS_2020_Webinar_Transcript.pdf#page=3',
  },
  {
    id: 'rigel',
    name: '参宿七',
    iauName: 'Rigel',
    hr: 1713,
    constellation: 'Ori',
    designation: 'β Ori',
    ra: 78.634467,
    dec: -8.201638,
    magnitude: 0.12,
    summary:
      '参宿七位于猎户座的脚部，是一颗蓝白色超巨星。它与猎户座另一侧肩部的红色参宿四形成鲜明对比。',
    source:
      'https://nightsky.jpl.nasa.gov/media/documents/attachments/tesmn16031.pdf#page=2',
  },
  {
    id: 'betelgeuse',
    name: '参宿四',
    iauName: 'Betelgeuse',
    hr: 2061,
    constellation: 'Ori',
    designation: 'α Ori',
    ra: 88.792939,
    dec: 7.407064,
    magnitude: 0.5,
    summary:
      '参宿四是猎户座肩部的红超巨星。它的亮度会变化，也是冬季大三角的一角。',
    source:
      'https://science.nasa.gov/universe/what-is-betelgeuse-inside-the-strange-volatile-star/',
  },
  {
    id: 'altair',
    name: '牛郎星',
    iauName: 'Altair',
    hr: 7557,
    constellation: 'Aql',
    designation: 'α Aql',
    ra: 297.69583,
    dec: 8.86832,
    magnitude: 0.77,
    summary:
      '牛郎星又名河鼓二，是天鹰座最亮的恒星，也是夏季大三角的一角。它自转很快，赤道因此向外鼓起。',
    source: `${nasaSky}night-sky-network/summer-triangle-corner-altair/`,
  },
  {
    id: 'deneb',
    name: '天津四',
    iauName: 'Deneb',
    hr: 7924,
    constellation: 'Cyg',
    designation: 'α Cyg',
    ra: 310.35798,
    dec: 45.28034,
    magnitude: 1.25,
    summary:
      '天津四是天鹅座尾部的蓝白色超巨星。它既是夏季大三角的一角，也是北十字顶端的亮星。',
    source: `${nasaSky}night-sky-network/summer-triangle-corner-deneb/`,
  },
  {
    id: 'polaris',
    name: '北极星',
    iauName: 'Polaris',
    hr: 424,
    constellation: 'UMi',
    designation: 'α UMi',
    ra: 37.954561,
    dec: 89.264109,
    magnitude: 2.02,
    summary:
      '北极星位于小熊座尾端，十分靠近北天极。向北观测时，它在一夜之间只画出一小段圆弧，因此可以用来辨认北方。',
    source:
      'https://science.nasa.gov/solar-system/what-is-the-north-star-and-how-do-you-find-it/',
  },
];

export function namedStar(id: string) {
  return namedStars.find((star) => star.id === id);
}

export function namedStarFacts(star: NamedStar, t: Translate, locale: Locale) {
  return [
    [t('所属星座'), t(constellationNames[star.constellation])],
    [t('恒星编号'), `${star.designation} · HR ${star.hr}`],
    [
      t('星表视星等'),
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(star.magnitude),
    ],
  ];
}

/** Find the actual rendered records by J2000 position, independent of catalogue order. */
export function matchNamedStars(catalog: StarCatalog) {
  const degree = Math.PI / 180;
  const toleranceSquared = ((2 * degree) / 3600) ** 2;
  return namedStars.flatMap((star) => {
    const ra = star.ra * degree,
      dec = star.dec * degree;
    const x = Math.cos(dec) * Math.cos(ra);
    const y = Math.cos(dec) * Math.sin(ra);
    const z = Math.sin(dec);
    let offset = -1;
    let best = toleranceSquared;
    for (let i = 0; i < catalog.positions.length; i += 3) {
      const distance =
        (catalog.positions[i] - x) ** 2 +
        (catalog.positions[i + 1] - y) ** 2 +
        (catalog.positions[i + 2] - z) ** 2;
      if (distance < best) {
        offset = i;
        best = distance;
      }
    }
    return offset < 0 ? [] : [{ star, offset }];
  });
}
