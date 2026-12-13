// Rebuild the five checked-in orbit diagrams with node --import tsx scripts/generate-structure-charts.ts.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HelioVector } from 'astronomy-engine';
import { MathUtils, Vector3 } from 'three';
import { astroBodies, sceneVector } from '../lib/ephemeris';
import { catalogEntry } from '../lib/seo';
import { bodies, type RegionId } from '../lib/solar';
import {
  structureImagePath,
  structureProfiles,
} from '../lib/structure-profiles';
import { renderPortrait } from './lib/render-portrait';
import { renderSkyChartImage } from './lib/sky-chart-image';

type Chart = {
  scale: number; // horizontal pixels per AU
  bar: number; // AU
  elevation: number;
  epoch: number; // days from J2000
  planets: Record<string, number>; // illustration sizes, in pixels
};

const charts: Partial<Record<RegionId, Chart>> = {
  inner: {
    scale: 376,
    bar: 0.5,
    elevation: 41,
    epoch: 0,
    planets: { mercury: 76, venus: 116, earth: 122, mars: 94 },
  },
  asteroids: {
    scale: 116,
    bar: 2,
    elevation: 37,
    epoch: 4700,
    planets: { mars: 68, jupiter: 132 },
  },
  outer: {
    scale: 20,
    bar: 10,
    elevation: 41,
    epoch: 5600,
    planets: { jupiter: 114, saturn: 172, uranus: 101, neptune: 102 },
  },
  kuiper: {
    scale: 12,
    bar: 20,
    elevation: 29,
    epoch: 0,
    planets: { neptune: 97 },
  },
  scattered: {
    scale: 3.4,
    bar: 50,
    elevation: 13,
    epoch: 0,
    planets: { neptune: 48 },
  },
};

// Illustrative examples, not elements of specific objects. Neptune scattering
// can leave perihelia near 30 AU and take aphelia hundreds of AU away.
// https://science.nasa.gov/solar-system/kuiper-belt/facts/#scattered-disk
export const scatteredOrbits = [
  // perihelion, aphelion (AU), inclination, argument of perihelion, node (degrees)
  [32, 216, 37, 300, 200],
  [35, 193, 31, 50, 295],
  [31, 147, 42, 295, 15],
  [36, 134, 25, 95, 50],
  [33, 103, 18, 194, 330],
] as const;

const rad = Math.PI / 180;
const pole = new Vector3(0, 1, 0);
const axis = new Vector3(1, 0, 0);
type Point = [number, number, number];

export function scatteredPoint(
  [q, Q, i, peri, node]: (typeof scatteredOrbits)[number],
  angle: number,
): Point {
  // Ellipse with the Sun at one focus, in the same north-up frame as sceneVector.
  const a = (Q + q) / 2;
  return new Vector3(
    a * Math.cos(angle) - (Q - q) / 2,
    0,
    -Math.sqrt(q * Q) * Math.sin(angle),
  )
    .applyAxisAngle(pole, peri * rad)
    .applyAxisAngle(axis, i * rad)
    .applyAxisAngle(pole, node * rad)
    .toArray();
}

export async function structureChart(id: RegionId) {
  const chart = charts[id];
  const { image } = structureProfiles[id];
  if (!chart || !image.orbitChart)
    throw new Error('No orbital chart for ' + id);
  const { scale, bar, elevation, epoch, planets } = chart;
  function project([x, y, z]: Point) {
    return [
      image.width / 2 + scale * x,
      image.height / 2 +
        scale * (z * Math.sin(elevation * rad) - y * Math.cos(elevation * rad)),
    ];
  }
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${image.width}" height="${image.height}">
    <defs>
      <radialGradient id="glow">
        <stop stop-color="#fffede"/><stop offset=".08" stop-color="#ffc762" stop-opacity=".87"/>
        <stop offset=".24" stop-color="#fa812f" stop-opacity=".33"/>
        <stop offset="1" stop-color="#fc7428" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="#070c15"/>`,
  ];
  const random = MathUtils.seededRandom;
  random(173);
  function dot(x: number, y: number, r: number, color: string, opacity = 1) {
    svg.push(
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${color}" opacity="${opacity.toFixed(2)}"/>`,
    );
  }
  for (let n = 0; n < 640; n++)
    dot(
      random() * image.width,
      random() * image.height,
      0.6 + random() ** 4 * 1.6,
      '#afc9ee',
      random() * 0.44,
    );
  function orbit(
    at: (fraction: number) => Point,
    color: string,
    width: number,
  ) {
    const path = Array.from({ length: 360 }, (_, n) =>
      project(at(n / 360))
        .map((v) => v.toFixed(1))
        .join(','),
    ).join(' ');
    svg.push(`<path d="M${path}Z" fill="none" stroke="${color}" stroke-width="${width * 4}" opacity=".07"/>
       <path d="M${path}Z" fill="none" stroke="${color}" stroke-width="${width}" opacity=".87"/>`);
  }
  if (id === 'asteroids' || id === 'kuiper' || id === 'scattered') {
    // Sample a schematic cloud, not a survey or a prediction of object counts.
    const main = id === 'asteroids';
    const count = id === 'scattered' ? 2400 : 10400;
    for (let n = 0; n < count; n++) {
      const angle = 2 * Math.PI * random();
      const r = main ? 2.1 + random() * 1.2 : 30 + random() * 20;
      const y =
        (random() + random() + random() - 1.5) * r * (main ? 0.09 : 0.15);
      const [x, py] = project([r * Math.cos(angle), y, r * Math.sin(angle)]);
      const size = 0.8 + 2.8 * random() ** 4;
      dot(x, py, size, main ? '#ffd49a' : '#79d6ff', 0.2 + 0.75 * random());
    }
  }
  const portraits: string[] = [];
  for (const [planet, size] of Object.entries(planets)) {
    const body = bodies.find((b) => b.id === planet)!;
    const at = (fraction: number) =>
      sceneVector(
        HelioVector(astroBodies[planet], epoch + fraction * body.period),
      );
    orbit(at, planet === 'neptune' ? '#6aabff' : body.color, 3.6);
    const [x, y] = project(at(0));
    const portrait = await renderPortrait(catalogEntry(planet)!, size * 2);
    const data = (await portrait.png().toBuffer()).toString('base64');
    const saturn = planet === 'saturn';
    portraits.push(`<g transform="translate(${x} ${y})"><clipPath id="${planet}"><circle r="${size * (saturn ? 0.205 : 0.365)}"/>${saturn ? `<ellipse rx="${size * 0.468}" ry="${size * 0.182}" transform="rotate(-17)"/>` : ''}</clipPath>
    <image clip-path="url(#${planet})" x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" xlink:href="data:image/png;base64,${data}"/></g>`);
  }
  if (id === 'kuiper') {
    const pluto = bodies.find((b) => b.id === 'pluto')!;
    orbit(
      (t) =>
        sceneVector(HelioVector(astroBodies.pluto, epoch + t * pluto.period)),
      '#ffbf68',
      5,
    );
  }
  if (id === 'scattered') {
    for (const elements of scatteredOrbits) {
      orbit((t) => scatteredPoint(elements, 2 * Math.PI * t), '#ffc176', 3.8);
      const [x, y] = project(scatteredPoint(elements, Math.PI));
      dot(x, y, 16, '#ffb354', 0.24);
      dot(x, y, 8, '#ffe2a1');
    }
  }
  const sun = id === 'inner' ? 34 : id === 'scattered' ? 10 : 17;
  dot(image.width / 2, image.height / 2, sun * 7, 'url(#glow)');
  dot(image.width / 2, image.height / 2, sun, '#fff4c9');
  svg.push(
    ...portraits,
    `<path d="M56 105v22m0 -11h${scale * bar}m0 -11v22" stroke="#b9cde4" stroke-width="3"/>
    <text x="${56 + (scale * bar) / 2}" y="94" font-size="40" fill="#d1e2f2" text-anchor="middle">${bar} AU</text></svg>`,
  );
  return svg.join('');
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  for (const id of Object.keys(charts) as RegionId[]) {
    const svg = await structureChart(id);
    writeFileSync(
      'public' + structureImagePath(id),
      await renderSkyChartImage(svg),
    );
  }
}
