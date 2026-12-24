import { localePath, type Locale } from './i18n';
import type { CatalogEntry } from './seo';
import { texturePath } from './texture-quality';

// Versioned paths let crawlers distinguish redesigned images from cached cards.
const profileImageVersion = (id: string) => (surfaceCredits[id] ? 'v4' : 'v3');
export function portraitPath(id: string) {
  return `/media/${profileImageVersion(id)}/bodies/${encodeURIComponent(id)}.webp`;
}
export function squareImagePath(id: string) {
  return `/media/${profileImageVersion(id)}/bodies/${encodeURIComponent(id)}.jpg`;
}
export function wideImagePath(locale: Locale, id: string) {
  return `/og/${profileImageVersion(id)}/${localePath(locale)}/bodies/${encodeURIComponent(id)}.jpg`;
}
export function entryTexturePath(entry: CatalogEntry): string | null {
  const texture =
    entry.kind === 'body'
      ? (entry.data.texture ?? entry.data.id)
      : entry.kind === 'moon' ||
          entry.kind === 'asteroid' ||
          entry.kind === 'comet'
        ? entry.data.texture
        : null;
  return texture ? texturePath(texture, false, 2048) : null;
}

const illustrativeIds = new Set(['moon-nereid']);
export function isIllustrativePortrait(entry: CatalogEntry) {
  return (
    entry.kind === 'comet' ||
    entry.kind === 'asteroid' ||
    illustrativeIds.has(entry.data.id)
  );
}
export type PortraitCredit = {
  name: string;
  url: string;
  license: string;
};
// USGS records include the use constraints for each individual mosaic.
const surfaceCredits: Record<string, PortraitCredit> = {
  'moon-tethys': {
    name: 'Roatsch, Kersten, Hoffmeister & Wählisch / NASA/JPL-Caltech/Space Science Institute; USGS Astrogeology',
    url: '/textures/satellites/CREDITS.md',
    license:
      'https://astrogeology.usgs.gov/search/map/tethys_cassini_global_mosaic_293m',
  },
  'moon-dione': {
    name: 'Cassini Imaging Team / NASA/JPL-Caltech/Space Science Institute; USGS Astrogeology',
    url: '/textures/satellites/CREDITS.md',
    license:
      'https://astrogeology.usgs.gov/search/map/dione_cassini_voyager_global_mosaic_154m',
  },
  'moon-rhea': {
    name: 'Roatsch, Kersten, Hoffmeister & Wählisch / NASA/JPL-Caltech/Space Science Institute',
    url: '/textures/satellites/CREDITS.md',
    license:
      'https://astrogeology.usgs.gov/search/map/rhea_cassini_voyager_global_mosaic_417m',
  },
  'moon-phoebe': {
    name: 'NASA/JPL/Space Science Institute',
    url: 'https://www.jpl.nasa.gov/images/pia07775-map-of-phoebe-december-2005/',
    license: 'https://www.jpl.nasa.gov/jpl-image-use-policy/',
  },
  pluto: {
    name: 'New Horizons Team / NASA/JHUAPL/SwRI/LPI',
    url: 'https://astrogeology.usgs.gov/search/map/pluto_new_horizons_lorri_mvic_global_mosaic_300m',
    license:
      'https://www.usgs.gov/media/images/pluto-global-mosaic-new-horizons-july-2017',
  },
  'moon-nereid': {
    name: 'Kiss et al. (2016), Nereid photometry and thermal modelling',
    url: 'https://doi.org/10.1093/mnras/stw081',
    license: 'https://www.apache.org/licenses/LICENSE-2.0',
  },
  'moon-europa': {
    name: 'Tammy Becker et al. / USGS Astrogeology, NASA Galileo & Voyager',
    url: '/textures/satellites/CREDITS.md',
    license:
      'https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m',
  },
  'moon-callisto': {
    name: 'USGS Astrogeology Science Center / NASA Galileo & Voyager',
    url: '/textures/satellites/CREDITS.md',
    license:
      'https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km',
  },
  'moon-enceladus': {
    name: 'Cassini Team / NASA/JPL-Caltech/Space Science Institute',
    url: '/textures/satellites/CREDITS.md',
    license:
      'https://astrogeology.usgs.gov/search/map/enceladus_cassini_global_mosaic_110m',
  },
  'moon-iapetus': {
    name: 'Cassini Team / NASA/JPL-Caltech/Space Science Institute, Voyager',
    url: '/textures/satellites/CREDITS.md',
    license:
      'https://astrogeology.usgs.gov/search/map/iapetus_cassini_voyager_global_mosaic_803m',
  },
  'moon-charon': {
    name: 'New Horizons Team / NASA/JHUAPL/SwRI/LPI',
    url: '/textures/satellites/CREDITS.md',
    license:
      'https://astrogeology.usgs.gov/search/map/charon_new_horizons_lorri_mvic_global_mosaic_300m',
  },
  'moon-mimas': {
    name: 'NASA/JPL-Caltech/Space Science Institute',
    url: 'https://www.jpl.nasa.gov/images/pia17214-mimas-global-map-june-2017/',
    license: 'https://www.jpl.nasa.gov/jpl-image-use-policy/',
  },
};

export function portraitCredit(entry: CatalogEntry): PortraitCredit {
  const surface = surfaceCredits[entry.data.id];
  if (surface) return surface;
  if (entry.kind === 'comet') {
    if (entry.data.shapeKind === 'schematic')
      return {
        name: entry.data.shapeSource,
        url: entry.data.shapeSourceUrl,
        license: 'https://www.apache.org/licenses/LICENSE-2.0',
      };
    if (entry.data.texture)
      return {
        name: entry.data.shapeSource,
        url: '/models/comets/CREDITS.md',
        license: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
      };
    if (entry.data.shapeKind === 'measured')
      return {
        name: entry.data.shapeSource,
        url: entry.data.shapeSourceUrl,
        license:
          entry.data.id === '67p'
            ? 'https://archives.esac.esa.int/psa/'
            : 'https://pds.nasa.gov/',
      };
    return {
      name: `${entry.data.shapeSource}; ORBIT shape approximation`,
      url: entry.data.shapeSourceUrl,
      license: 'https://polyformproject.org/licenses/noncommercial/1.0.0/',
    };
  }
  if (entry.kind === 'asteroid') {
    const credits: Record<string, PortraitCredit> = {
      phaethon: {
        name: 'ORBIT schematic sphere; orbit data NASA/JPL SBDB',
        url: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=3200',
        license: 'https://www.apache.org/licenses/LICENSE-2.0',
      },
      ceres: {
        name: 'NASA Dawn / USGS; CelestiaContent',
        url: 'https://sbn.psi.edu/pds/resource/dawn/dwncfcshape.html',
        license: 'https://pds.nasa.gov/',
      },
      pallas: {
        name: 'Carry et al. (2009) K-band map / DAMIT model 102',
        url: 'https://damit.cuni.cz/projects/damit/asteroid_models/view/102',
        license: 'https://arxiv.org/abs/0912.3626',
      },
      juno: {
        name: 'Vernazza et al. (2021), VLT/SPHERE',
        url: 'https://doi.org/10.1051/0004-6361/202141781',
        license: 'https://creativecommons.org/licenses/by/4.0/',
      },
      vesta: {
        name: 'NASA Dawn / USGS; CelestiaContent',
        url: 'https://sbn.psi.edu/pds/resource/dawn/dwnvfcshape.html',
        license: 'https://pds.nasa.gov/',
      },
      psyche: {
        name: 'Viikinkoski et al. (2018) / DAMIT model 1806 shape and facet albedo',
        url: 'https://damit.cuni.cz/projects/damit/asteroid_models/view/1806',
        license: 'https://creativecommons.org/licenses/by/4.0/',
      },
      eros: {
        name: 'NEAR / Phil Stooke / NASA PDS',
        url: 'https://sbn.psi.edu/pds/resource/erosshape.html',
        license: 'https://creativecommons.org/licenses/by/3.0/',
      },
      itokawa: {
        name: 'Hayabusa / Phil Stooke / NASA PDS',
        url: 'https://sbn.psi.edu/pds/resource/itokawashape.html',
        license: 'https://creativecommons.org/publicdomain/zero/1.0/',
      },
      bennu: {
        name: 'OSIRIS-REx Altimetry Working Group / USGS',
        url: 'https://arcnav.psi.edu/urn:nasa:pds:orex.altimetry:data_derived_altimetry_global_models',
        license: 'https://creativecommons.org/licenses/by/3.0/',
      },
      ryugu: {
        name: 'Hayabusa2 / ISAS-JAXA',
        url: 'https://data.darts.isas.jaxa.jp/pub/hayabusa2/paper/Watanabe_2019/README.html',
        license: 'https://creativecommons.org/licenses/by/4.0/',
      },
      hygiea: {
        name: 'Vernazza et al. / VLT/SPHERE / DAMIT model 4392',
        url: 'https://damit.cuni.cz/projects/damit/asteroid_models/view/4392',
        license: 'https://creativecommons.org/licenses/by/4.0/',
      },
      lutetia: {
        name: 'ItzImcool; ESA 2010 MPS for OSIRIS Team MPS/UPD/LAM/IAA/RSSD/INTA/UPM/DASP/IDA',
        url: '/textures/asteroids/CREDITS.md',
        license: 'https://creativecommons.org/licenses/by-sa/4.0/',
      },
      ida: {
        name: 'Galileo / NASA PDS; ItzImcool / CelestiaContent',
        url: '/textures/asteroids/CREDITS.md',
        license: 'https://creativecommons.org/licenses/by/4.0/',
      },
      mathilde: {
        name: 'Phil Stooke / NASA PDS; Askaniy Anpilogov',
        url: '/textures/asteroids/CREDITS.md',
        license: 'https://creativecommons.org/licenses/by/3.0/',
      },
      gaspra: {
        name: 'Galileo / NASA PDS; ItzImcool / CelestiaContent',
        url: '/textures/asteroids/CREDITS.md',
        license: 'https://creativecommons.org/licenses/by/4.0/',
      },
      steins: {
        name: 'ItzImcool; ESA ©2008 MPS for OSIRIS Team MPS/UPD/LAM/IAA/RSSD/INTA/UPM/DASP/IDA',
        url: '/textures/asteroids/CREDITS.md',
        license: 'https://creativecommons.org/licenses/by-sa/4.0/',
      },
      didymos: {
        name: 'Daly et al. / NASA PDS DART Shape Model Archive',
        url: 'https://doi.org/10.26007/96fn-p578',
        license: 'https://creativecommons.org/publicdomain/zero/1.0/',
      },
      dinkinesh: {
        name: 'NASA Lucy; ItzImcool and domi9 / CelestiaContent',
        url: '/textures/asteroids/CREDITS.md',
        license: 'https://creativecommons.org/licenses/by/4.0/',
      },
      donaldjohanson: {
        name: 'NASA Lucy / DLR; ItzImcool / CelestiaContent',
        url: '/textures/asteroids/CREDITS.md',
        license: 'https://creativecommons.org/licenses/by/4.0/',
      },
      torifune: {
        name: 'ISAS/JAXA; ItzImcool / CelestiaContent',
        url: '/textures/asteroids/CREDITS.md',
        license: 'https://creativecommons.org/licenses/by/4.0/',
      },
    };
    const credit = credits[entry.data.id];
    if (!credit)
      throw new Error(`Missing asteroid portrait credit for ${entry.data.id}`);
    return credit;
  }
  if (
    (entry.kind === 'body' && entry.data.id !== 'pluto') ||
    entry.data.id === 'moon-moon'
  ) {
    return {
      name: 'Solar System Scope',
      url: 'https://www.solarsystemscope.com/textures/',
      license: 'https://creativecommons.org/licenses/by/4.0/',
    };
  }
  const contributors: Record<string, string> = {
    'moon-phobos': 'Askaniy Anpilogov; Phil Stooke / NASA PDS',
    'moon-deimos': 'Phil Stooke / NASA PDS',
    'moon-io':
      'ItzImcool; NASA/JPL-Caltech/ASI/USGS; NASA/JPL/SwRI/MSSS; AstroChara',
    'moon-ganymede':
      'Askaniy Anpilogov; NASA/JPL-Caltech/ASI/USGS; Björn Jónsson; Brian Swift',
    'moon-titan':
      'Askaniy Anpilogov; Pedro Garcia; AstroChara; Martonchik & Orton; Karkoschka et al.; Seignovert et al.; NASA/JPL-Caltech/ASI/USGS; Caltech-JPL/University of Arizona/LPG-University of Nantes-CNRS',
    'moon-triton': 'Askaniy Anpilogov; NASA/JPL-Caltech/ASI/USGS',
  };
  const license = [
    'moon-miranda',
    'moon-ariel',
    'moon-umbriel',
    'moon-titania',
    'moon-oberon',
  ].includes(entry.data.id)
    ? 'https://creativecommons.org/licenses/by-sa/4.0/'
    : entry.data.id === 'moon-deimos'
      ? 'https://creativecommons.org/publicdomain/zero/1.0/'
      : ['moon-phobos', 'moon-ganymede', 'moon-titan', 'moon-triton'].includes(
            entry.data.id,
          )
        ? 'https://creativecommons.org/licenses/by/3.0/'
        : 'https://creativecommons.org/licenses/by/4.0/';
  const name =
    contributors[entry.data.id] ??
    `ItzImcool; Paul Schenk; NASA/JPL/Ted Stryk${entry.data.id === 'moon-umbriel' ? '; Phil Stooke' : ''}`;
  return { name, url: '/textures/satellites/CREDITS.md', license };
}
