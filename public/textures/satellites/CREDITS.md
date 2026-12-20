# Texture credits and redistribution notes

This directory contains texture files used by ORBIT. The license for each
source is part of the asset record; the ORBIT code license does not change any
of these terms. Every source listed below permits use in a commercial product
subject to the terms below, including attribution and any share-alike or
non-endorsement requirements.

## CelestiaContent sources

The following files originate from the pinned
[CelestiaContent](https://github.com/CelestiaProject/CelestiaContent) revision
`1993a082ee6307c0df7fdc0828eb117a0e8e9958`. Attribution text is retained in
`licenses/` sidecars and the source paths are recorded in
`../source-manifest.json`.

| ORBIT body                               | Files                                | Copyright / attribution                                                                                                                                                                           | License                                                         | Notes                                                                  |
| ---------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Phobos                                   | `4k_phobos.jpg`, `2k_phobos.jpg`     | Askaniy Anpilogov; Stooke Small Bodies Maps V3.0, Phil Stooke / NASA PDS                                                                                                                          | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)       | Attribution required                                                   |
| Deimos                                   | `4k_deimos.jpg`, `2k_deimos.jpg`     | Phil Stooke / NASA PDS                                                                                                                                                                            | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)   | No attribution required; credit retained                               |
| Io                                       | `4k_io.jpg`, `2k_io.jpg`             | ItzImcool; NASA/JPL-Caltech/ASI/USGS; NASA/JPL/SwRI/MSSS contributors; AstroChara                                                                                                                 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)       | Attribution required                                                   |
| Ganymede                                 | `4k_ganymede.jpg`, `2k_ganymede.jpg` | Askaniy Anpilogov; NASA/JPL-Caltech/ASI/USGS; Björn Jónsson; Brian Swift                                                                                                                          | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)       | Attribution required                                                   |
| Titan                                    | `4k_titan.jpg`, `2k_titan.jpg`       | Askaniy Anpilogov; Pedro Garcia; AstroChara; Martonchik & Orton; Karkoschka et al.; Seignovert et al.; NASA/JPL-Caltech/ASI/USGS; Caltech-JPL/University of Arizona/LPG-University of Nantes-CNRS | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)       | Radar/infrared-informed colors are not visible-light photography       |
| Miranda, Ariel, Umbriel, Titania, Oberon | matching `4k_*.jpg` or `2k_*.jpg`    | ItzImcool; Paul Schenk; NASA/JPL/Ted Stryk; Phil Stooke (Umbriel)                                                                                                                                 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | ORBIT's `mirror-fill-v1` files are adaptations and remain CC BY-SA 4.0 |
| Triton                                   | `4k_triton.jpg`, `2k_triton.jpg`     | Askaniy Anpilogov; NASA/JPL-Caltech/ASI/USGS                                                                                                                                                      | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)       | ORBIT's `mirror-fill-v1` fill is identified in the manifest            |

CelestiaContent publishes Io and Titan as RGBA PNGs whose alpha channel is a
specular mask (Io's dark volcanic paterae, Titan's hydrocarbon lakes and
seas), not opacity. ORBIT's `opaque-rgb-v1` files keep the colour channels,
drop that mask before any resampling, and are re-encoded as JPEG at 4K and
2K; the manifest records both.

## Spacecraft mosaics

The standard and high-resolution files use the same observed terrain.
Phoebe's high-resolution file is `phoebe.jpg` at its native cropped width of 2880 pixels.
The links below give the product-level terms. USGS records list them
under **Contact and Distribution**. Keep the author credits with both
the maps and their renders.

- [Europa](https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m) — Tammy Becker et al. / USGS Astrogeology, NASA Galileo & Voyager. USGS (no use constraints).
- [Callisto](https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km) — USGS Astrogeology Science Center / NASA Galileo & Voyager. Public domain (USGS).
- [Enceladus](https://astrogeology.usgs.gov/search/map/enceladus_cassini_global_mosaic_110m) — Cassini Team / NASA/JPL-Caltech/Space Science Institute. Public domain (cite authors).
- [Iapetus](https://astrogeology.usgs.gov/search/map/iapetus_cassini_voyager_global_mosaic_803m) — Cassini Team / NASA/JPL-Caltech/Space Science Institute, Voyager. Public domain (cite authors).
- [Pluto](https://astrogeology.usgs.gov/search/map/pluto_new_horizons_lorri_mvic_global_mosaic_300m) — New Horizons Team / NASA/JHUAPL/SwRI/LPI. [Public domain](https://www.usgs.gov/media/images/pluto-global-mosaic-new-horizons-july-2017); cite the authors.
- [Charon](https://astrogeology.usgs.gov/search/map/charon_new_horizons_lorri_mvic_global_mosaic_300m) — New Horizons Team / NASA/JHUAPL/SwRI/LPI. USGS (cite authors).
- [Mimas](https://www.jpl.nasa.gov/images/pia17214-mimas-global-map-june-2017/) — NASA/JPL-Caltech/Space Science Institute. Cassini PIA17214, unlabeled edition. The [JPL Image Use Policy](https://www.jpl.nasa.gov/jpl-image-use-policy/) allows commercial use subject to its exceptions. Retain the credit, omit logos and do not imply endorsement. The caption identifies no separate copyright holder.

- [Tethys](https://astrogeology.usgs.gov/search/map/tethys_cassini_global_mosaic_293m) — Roatsch, Kersten, Hoffmeister & Wählisch / NASA/JPL-Caltech/Space Science Institute; USGS Astrogeology. Cassini PIA14931, 293 m/pixel. USGS lists public domain and asks reusers to cite the authors.
- [Dione](https://astrogeology.usgs.gov/search/map/dione_cassini_voyager_global_mosaic_154m) — Cassini Imaging Team / NASA/JPL-Caltech/Space Science Institute; USGS Astrogeology. Cassini and Voyager mosaic, 154 m/pixel. USGS lists public domain and asks reusers to cite the authors.
- [Rhea](https://astrogeology.usgs.gov/search/map/rhea_cassini_voyager_global_mosaic_417m) — Roatsch, Kersten, Hoffmeister & Wählisch / NASA/JPL-Caltech/Space Science Institute. Cassini and Voyager PIA14928, 417 m/pixel. USGS lists public domain and asks reusers to cite the authors.
- [Phoebe](https://www.jpl.nasa.gov/images/pia07775-map-of-phoebe-december-2005/) — NASA/JPL/Space Science Institute. Cassini PIA07775, 233 m/pixel. The [JPL Image Use Policy](https://www.jpl.nasa.gov/jpl-image-use-policy/) allows commercial use without a fee, subject to its exceptions. Retain the credit and avoid implying endorsement. The JPL caption identifies no separate copyright holder.

Rhea uses the [PIA14928 TIFF](https://science.nasa.gov/photojournal/map-of-rhea-march-2012/)
from NASA Photojournal. The USGS record names this product, but its download URL
points to a different Voyager mosaic. Phoebe's actual map is the 2880 × 1440
region from pixel (191, 183) in PIA07775. The crop follows the 180° and ±90°
ticks and excludes the labels, ruler and frame. On Phoebe, JPEG values at
or below 5 in the upper third and bottom sixth mark missing polar imagery.
These near-black pixels receive a flat tone before resampling. The four maps are
already centred on 0°, with east to the right.

These are single-band spacecraft mosaics. Brightness and subtle display
tints are illustrative. The source imagery varies in sharpness, season
and lighting. A constant tone replaces GeoTIFF no-data pixels, especially
across southern Pluto and Charon. There is no invented relief in the missing regions.

The maps are north-up, east to the right, with longitude zero at the
centre. The renderer turns synchronous moons toward their parent at this
meridian. Phoebe follows the independent spin of the NAIF PCK model.
Europa, Callisto and Pluto required a half-width wrap. Pluto's source map centres the New Horizons encounter hemisphere at 180°E. Charon's raster already centres the encounter hemisphere at 0°,
as in [Schenk et al., Fig. 1](https://www2.boulder.swri.edu/~layoung/eprint/Schenk%2B2018_Icarus_315_124.pdf#page=2).
The Enceladus, Iapetus and Mimas rasters were also already centred. The scene's poles
and rotations remain approximate.

To reproduce `mosaic-v1`, use the downloads and SHA-256 values in
[`source-manifest.json`](../source-manifest.json). Replace zeroes only in
the TIFFs before resizing to 4096 × 2048 (Lanczos3). Keep the cropped Phoebe master at 2880 × 1440. Apply the longitude
wrap, then clamp intensity × gain + offset to 0–255, multiply by the RGB
factors and round. Resize this RGB buffer for 2048 × 1024. Encode each
size independently with sharp at JPEG quality 91.

| Map       | No-data fill | Gain | Offset | RGB factors    |
| --------- | ------------ | ---- | ------ | -------------- |
| Europa    | 150          | 1.22 | −8     | 1, 0.95, 0.87  |
| Callisto  | 56           | 1.56 | 12     | 1, 0.96, 0.91  |
| Enceladus | 104          | 1.58 | 22     | 0.94, 0.98, 1  |
| Iapetus   | 120          | 1.10 | 7      | 1, 0.965, 0.91 |
| Charon    | 94           | 1.03 | 6      | 1, 0.985, 0.97 |
| Pluto     | 91           | 1    | 0      | 1, 1, 1        |
| Tethys    | 109          | 1.43 | 18     | 1, 1, 1        |
| Dione     | 108          | 1.34 | 14     | 1, 1, 1        |
| Rhea      | 103          | 1.30 | 10     | 1, 1, 1        |
| Phoebe    | 63           | 0.93 | 0      | 1, 1, 1        |
| Mimas     | —            | 1.18 | 14     | 0.985, 0.99, 1 |

## Nereid and legacy assets

Voyager 2's [PIA00054](https://www.jpl.nasa.gov/images/pia00054-nereid/)
samples Nereid at 43 km per pixel. The scene and portrait use a flat
sRGB gray (#898989, about 0.25 in linear sRGB), informed by the geometric
albedo estimate of [Kiss et al. (2016)](https://doi.org/10.1093/mnras/stw081).
This is a display approximation using the paper's photometry, with no
ground features or spacecraft image pixels. The render is under Apache-2.0.

`4k_asteroid.jpg` and `2k_asteroid.jpg` remain available for old asset
references under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
credited to cubicApocalypse from the CelestiaContent revision above.

## Other bundled sources

Uranus uses `2k_uranus.jpg` from
[Solar System Scope Textures](https://www.solarsystemscope.com/textures/),
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It is a
representative atmospheric rendering, with enhanced colors; it is not a live
weather map. The previous CelestiaContent Uranus map was removed because its
sidecar license was CC BY-NC-SA 3.0.

The 2K and 4K planetary maps outside this directory are also from Solar
System Scope under CC BY 4.0. Their source URLs, dimensions, and hashes are
listed in `../source-manifest.json`.

## Attribution when distributing ORBIT

Keep this file, the `licenses/` sidecars, and the attribution links when
redistributing ORBIT or a product bundle that includes these textures. Do not
use NASA, JPL, ESA, or contributor names or marks to imply endorsement of
ORBIT. The CC BY-SA assets require adaptations to be offered under the same
license; this obligation applies to the adapted Uranian-moon files even when
they are bundled inside a larger application.

## Rendered profile and sharing images

The build creates `/media/{version}/bodies/*.webp` (page portraits),
`/media/{version}/bodies/*.jpg` (square previews), and
`/og/{version}/{locale}/bodies/*.jpg` (landscape share cards). These are ORBIT
adaptations of the source textures listed above, using spherical or schematic
ellipsoidal projection, simulated lighting, and, for Saturn, the Solar System
Scope ring texture. They are illustrations, not current observations.

The rendered images of Miranda, Ariel, Umbriel, Titania, and Oberon remain
**CC BY-SA 4.0**. The spacecraft mosaics above retain their source terms.
Other CC BY and CC0 renders retain their respective licenses. Planetary
renders use Solar System Scope's CC BY 4.0 material; the Sun's view and glow
are illustrative. Comet portraits use the documented body-specific meshes,
but their neutral albedo and activity effects remain schematic.

Generated WebP and JPEG files embed XMP creator, source, adaptation, and
license information. Each profile also displays attribution and links to the
source license. Preserve that information when redistributing a downloaded
image; social platforms may strip embedded metadata. Avoid implying that
NASA, the texture contributors, or the Noto Project endorse ORBIT.

Landscape labels use an OFL-licensed, renamed Noto Sans CJK subset. See
[`scripts/assets/README.md`](https://github.com/hugogu/orbit/blob/main/scripts/assets/README.md)
for its source and license. Font glyphs rendered into images do not change
the images' license.
