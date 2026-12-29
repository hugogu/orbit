import type { Material, Texture } from 'three';

export type TextureQuality = 'auto' | 'standard' | 'ultra';
export type BodyTextureInfo = { id: string; width: number };
export const moonPreviewTexturePath = '/textures/moon-preview.webp';
export const textureQualityLabels: Record<TextureQuality, string> = {
  auto: '自动 · 按设备选择',
  standard: '标准 · 2K',
  ultra: '超清 · 最高 8K',
};
export function isTextureQuality(value: unknown): value is TextureQuality {
  return value === 'auto' || value === 'standard' || value === 'ultra';
}

export function appliedTextureWidth(material?: Material | Material[]) {
  if (!material || Array.isArray(material) || !('map' in material)) return null;
  const image = (material.map as Texture | null)?.image as
    | { naturalWidth?: number; width?: number }
    | undefined;
  const width = image?.naturalWidth ?? image?.width;
  return width && Number.isSafeInteger(width) && width > 0 ? width : null;
}

export function textureResolutionLabel(width: number) {
  return width % 1024 === 0 ? `${width / 1024}K` : `${width} px`;
}
// Higher-resolution tiers use published source maps or downsampled derivatives.
export const highResolutionTextures: Record<
  string,
  {
    file: string;
    width: number;
    intermediate?: { file: string; width: number };
    standardFile?: string;
    revision?: string;
  }
> = {
  sun: { file: '8k_sun.jpg', width: 4096 },
  mercury: {
    file: '8k_mercury.jpg',
    width: 8192,
    intermediate: { file: '4k_mercury.webp', width: 4096 },
  },
  venus_atmosphere: { file: '4k_venus_atmosphere.jpg', width: 4096 },
  earth_daymap: {
    file: '8k_earth_daymap.jpg',
    width: 8192,
    intermediate: { file: '4k_earth_daymap.webp', width: 4096 },
  },
  earth_nightmap: {
    file: '8k_earth_nightmap.jpg',
    width: 8192,
    intermediate: { file: '4k_earth_nightmap.webp', width: 4096 },
  },
  mars: {
    file: '8k_mars.jpg',
    width: 8192,
    intermediate: { file: '4k_mars.webp', width: 4096 },
  },
  jupiter: { file: '8k_jupiter.jpg', width: 4096 },
  saturn: { file: '8k_saturn.jpg', width: 4096 },
  moon: {
    file: '8k_moon.jpg',
    width: 8192,
    intermediate: { file: '4k_moon.webp', width: 4096 },
  },
  saturn_ring_alpha: {
    file: '8k_saturn_ring_alpha.png',
    width: 8192,
    intermediate: { file: '4k_saturn_ring_alpha.png', width: 4096 },
  },
  stars_milky_way: {
    file: '8k_stars_milky_way.jpg',
    width: 8192,
    intermediate: { file: '4k_stars_milky_way.webp', width: 4096 },
  },
  // Solar System Scope publishes this map under CC BY 4.0. It is a
  // representative atmospheric rendering, not a live weather map.
  uranus: {
    file: '2k_uranus.jpg',
    width: 2048,
    standardFile: '2k_uranus.jpg',
  },
  pluto: {
    file: 'satellites/4k_pluto.jpg',
    width: 4096,
    standardFile: 'satellites/2k_pluto.jpg',
    revision: 'mosaic-v1',
  },
  // Satellite surface maps. Most originals are 4K; Uranian moon maps
  // are published at 2K and intentionally keep that native resolution. The
  // Voyager maps for Ariel, Miranda, Umbriel, Titania, Oberon and Triton have
  // unmapped regions. Their local files use a mirrored, low-frequency fill so
  // the teaching globe remains continuous instead of showing a flat half.
  // The mosaic-v1 maps use USGS and JPL spacecraft imagery.
  // Io and Titan are
  // published as RGBA PNGs whose alpha is Celestia's specular mask, not
  // opacity; their local JPEGs keep only the colour.
  phobos: {
    file: 'satellites/4k_phobos.jpg',
    width: 4096,
    standardFile: 'satellites/2k_phobos.jpg',
  },
  deimos: {
    file: 'satellites/4k_deimos.jpg',
    width: 4096,
    standardFile: 'satellites/2k_deimos.jpg',
  },
  io: {
    file: 'satellites/4k_io.jpg',
    width: 4096,
    standardFile: 'satellites/2k_io.jpg',
  },
  europa: {
    file: 'satellites/4k_europa.jpg',
    width: 4096,
    standardFile: 'satellites/2k_europa.jpg',
    revision: 'mosaic-v1',
  },
  ganymede: {
    file: 'satellites/4k_ganymede.jpg',
    width: 4096,
    standardFile: 'satellites/2k_ganymede.jpg',
  },
  callisto: {
    file: 'satellites/4k_callisto.jpg',
    width: 4096,
    standardFile: 'satellites/2k_callisto.jpg',
    revision: 'mosaic-v1',
  },
  titan: {
    file: 'satellites/4k_titan.jpg',
    width: 4096,
    standardFile: 'satellites/2k_titan.jpg',
  },
  enceladus: {
    file: 'satellites/4k_enceladus.jpg',
    width: 4096,
    standardFile: 'satellites/2k_enceladus.jpg',
    revision: 'mosaic-v1',
  },
  mimas: {
    file: 'satellites/4k_mimas.jpg',
    width: 4096,
    standardFile: 'satellites/2k_mimas.jpg',
    revision: 'mosaic-v1',
  },
  tethys: {
    file: 'satellites/4k_tethys.jpg',
    width: 4096,
    standardFile: 'satellites/2k_tethys.jpg',
    revision: 'mosaic-v1',
  },
  dione: {
    file: 'satellites/4k_dione.jpg',
    width: 4096,
    standardFile: 'satellites/2k_dione.jpg',
    revision: 'mosaic-v1',
  },
  rhea: {
    file: 'satellites/4k_rhea.jpg',
    width: 4096,
    standardFile: 'satellites/2k_rhea.jpg',
    revision: 'mosaic-v1',
  },
  phoebe: {
    file: 'satellites/phoebe.jpg',
    width: 2880,
    standardFile: 'satellites/2k_phoebe.jpg',
    revision: 'mosaic-v1',
  },
  iapetus: {
    file: 'satellites/4k_iapetus.jpg',
    width: 4096,
    standardFile: 'satellites/2k_iapetus.jpg',
    revision: 'mosaic-v1',
  },
  miranda: {
    file: 'satellites/4k_miranda.jpg',
    width: 4096,
    standardFile: 'satellites/2k_miranda.jpg',
    revision: 'filled-v1',
  },
  ariel: {
    file: 'satellites/4k_ariel.jpg',
    width: 4096,
    standardFile: 'satellites/2k_ariel.jpg',
    revision: 'filled-v1',
  },
  umbriel: {
    file: 'satellites/2k_umbriel.jpg',
    width: 2048,
    standardFile: 'satellites/2k_umbriel.jpg',
    revision: 'filled-v1',
  },
  titania: {
    file: 'satellites/2k_titania.jpg',
    width: 2048,
    standardFile: 'satellites/2k_titania.jpg',
    revision: 'filled-v1',
  },
  oberon: {
    file: 'satellites/2k_oberon.jpg',
    width: 2048,
    standardFile: 'satellites/2k_oberon.jpg',
    revision: 'filled-v1',
  },
  triton: {
    file: 'satellites/4k_triton.jpg',
    width: 4096,
    standardFile: 'satellites/2k_triton.jpg',
    revision: 'filled-v1',
  },
  // Asteroid maps are body-specific Dawn, NEAR, Hayabusa, OSIRIS-REx, and
  // DAMIT products. They are kept separate so a selected asteroid never
  // inherits another body's surface.
  asteroid_ceres: {
    file: 'asteroids/4k_ceres.jpg',
    width: 4096,
    standardFile: 'asteroids/2k_ceres.jpg',
  },
  asteroid_ceres_normal: {
    file: 'asteroids/4k_ceres-normal.png',
    width: 4096,
    standardFile: 'asteroids/2k_ceres-normal.png',
  },
  asteroid_vesta: {
    file: 'asteroids/4k_vesta.jpg',
    width: 4096,
    standardFile: 'asteroids/2k_vesta.jpg',
  },
  asteroid_eros: {
    file: 'asteroids/4k_eros.jpg',
    width: 4096,
    standardFile: 'asteroids/2k_eros.jpg',
  },
  asteroid_itokawa: {
    file: 'asteroids/4k_itokawa.jpg',
    width: 4096,
    standardFile: 'asteroids/2k_itokawa.jpg',
  },
  asteroid_bennu: {
    file: 'asteroids/4k_bennu.jpg',
    width: 4096,
    standardFile: 'asteroids/2k_bennu.jpg',
  },
  asteroid_ryugu: {
    file: 'asteroids/4k_ryugu.jpg',
    width: 4096,
    standardFile: 'asteroids/2k_ryugu.jpg',
  },
  // DAMIT model 1806 stores one relative albedo value for every triangle.
  // The native atlas is intentionally small because it is a data lookup, not
  // a fabricated high-resolution surface image.
  asteroid_psyche: {
    file: 'asteroids/psyche-albedo.png',
    width: 256,
    standardFile: 'asteroids/psyche-albedo.png',
  },
  // Carry et al. (2009) published a partial K-band relative-albedo map for
  // Pallas; the atlas is sampled onto the matching DAMIT model 102 faces.
  asteroid_pallas: {
    file: 'asteroids/pallas-k-albedo.png',
    width: 256,
    standardFile: 'asteroids/pallas-k-albedo.png',
  },
  asteroid_hygiea: {
    file: 'asteroids/hygiea-albedo.png',
    width: 256,
    standardFile: 'asteroids/hygiea-albedo.png',
  },
  asteroid_lutetia: {
    file: 'asteroids/lutetia.jpg',
    width: 2048,
    standardFile: 'asteroids/lutetia.jpg',
  },
  asteroid_ida: {
    file: 'asteroids/ida.jpg',
    width: 2048,
    standardFile: 'asteroids/ida.jpg',
  },
  asteroid_mathilde: {
    file: 'asteroids/mathilde.jpg',
    width: 2048,
    standardFile: 'asteroids/mathilde.jpg',
  },
  asteroid_gaspra: {
    file: 'asteroids/gaspra.jpg',
    width: 2048,
    standardFile: 'asteroids/gaspra.jpg',
  },
  asteroid_steins: {
    file: 'asteroids/steins.jpg',
    width: 1024,
    standardFile: 'asteroids/steins.jpg',
  },
  asteroid_donaldjohanson: {
    file: 'asteroids/donaldjohanson.jpg',
    width: 2048,
    standardFile: 'asteroids/donaldjohanson.jpg',
  },
  asteroid_didymos: {
    file: 'asteroids/didymos.jpg',
    width: 2048,
    standardFile: 'asteroids/didymos.jpg',
  },
  asteroid_torifune: {
    file: 'asteroids/torifune.jpg',
    width: 2048,
    standardFile: 'asteroids/torifune.jpg',
  },
  asteroid_dinkinesh: {
    file: 'asteroids/dinkinesh.jpg',
    width: 2048,
    standardFile: 'asteroids/dinkinesh.jpg',
  },
  'comet_tempel-1': {
    file: 'comets/tempel-1.jpg',
    width: 2048,
    standardFile: 'comets/tempel-1.jpg',
  },
  comet_borrelly: {
    file: 'comets/borrelly.jpg',
    width: 128,
    standardFile: 'comets/borrelly.jpg',
  },
  'comet_wild-2': {
    file: 'comets/wild-2.jpg',
    width: 1024,
    standardFile: 'comets/wild-2.jpg',
  },
  'comet_hartley-2': {
    file: 'comets/hartley-2.jpg',
    width: 2048,
    standardFile: 'comets/hartley-2.jpg',
  },
  charon: {
    file: 'satellites/4k_charon.jpg',
    width: 4096,
    standardFile: 'satellites/2k_charon.jpg',
    revision: 'mosaic-v1',
  },
  // Kept for compatibility with old saved asset references; the comet scene
  // now uses neutral per-body materials beside its body-specific meshes.
  comet_nucleus: {
    file: 'satellites/4k_asteroid.jpg',
    width: 4096,
    standardFile: 'satellites/2k_asteroid.jpg',
  },
  asteroid_surface: {
    file: 'satellites/4k_asteroid.jpg',
    width: 4096,
    standardFile: 'satellites/2k_asteroid.jpg',
  },
  // These 2K object-space normal maps share the georeferenced height fields.
  // They are opt-in and loaded only for the focused terrestrial
  // planet, so the default scene pays no additional GPU cost.
  surface_mercury_normal: {
    file: 'planets/2k_mercury-normal.png',
    width: 2048,
    standardFile: 'planets/2k_mercury-normal.png',
    revision: 'terrain-v2',
  },
  surface_venus_normal: {
    file: 'planets/2k_venus-normal.png',
    width: 2048,
    standardFile: 'planets/2k_venus-normal.png',
    revision: 'terrain-v2',
  },
  surface_earth_normal: {
    file: 'planets/2k_earth-normal.png',
    width: 2048,
    standardFile: 'planets/2k_earth-normal.png',
    revision: 'terrain-v2',
  },
  surface_mars_normal: {
    file: 'planets/2k_mars-normal.png',
    width: 2048,
    standardFile: 'planets/2k_mars-normal.png',
    revision: 'terrain-v2',
  },
  surface_moon_normal: {
    file: 'planets/2k_moon-normal.png',
    width: 2048,
    standardFile: 'planets/2k_moon-normal.png',
    revision: 'terrain-v1',
  },
  // Packed RG16 heights are decoded once into CPU geometry for the focused
  // terrestrial planet. NoColorSpace preserves data rather than color values.
  terrain_mercury: {
    file: 'planets/2k_mercury-height.png',
    width: 2048,
    standardFile: 'planets/2k_mercury-height.png',
    revision: 'terrain-v2',
  },
  terrain_venus: {
    file: 'planets/2k_venus-height.png',
    width: 2048,
    standardFile: 'planets/2k_venus-height.png',
    revision: 'terrain-v2',
  },
  terrain_earth: {
    file: 'planets/2k_earth-height.png',
    width: 2048,
    standardFile: 'planets/2k_earth-height.png',
    revision: 'terrain-v2',
  },
  terrain_mars: {
    file: 'planets/2k_mars-height.png',
    width: 2048,
    standardFile: 'planets/2k_mars-height.png',
    revision: 'terrain-v2',
  },
  terrain_moon: {
    file: 'planets/2k_moon-height.png',
    width: 2048,
    standardFile: 'planets/2k_moon-height.png',
    revision: 'terrain-v1',
  },
};
export function texturePath(name: string, high: boolean, maxSize: number) {
  const map = highResolutionTextures[name];
  const highMap =
    map && map.width <= maxSize
      ? map
      : map?.intermediate && map.intermediate.width <= maxSize
        ? map.intermediate
        : undefined;
  const file =
    (high ? highMap?.file : undefined) ??
    map?.standardFile ??
    `2k_${name}.${name === 'saturn_ring_alpha' ? 'png' : 'jpg'}`;
  return `/textures/${file}${map?.revision ? `?v=${map.revision}` : ''}`;
}
export function shouldLoadHighResolution(
  quality: TextureQuality,
  compact: boolean,
  saveData: boolean,
) {
  return quality === 'ultra' || (quality === 'auto' && !compact && !saveData);
}
