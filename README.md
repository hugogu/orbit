<div align="center">
  <img src="docs/images/orbit-readme-hero.png" alt="A stylised view of the Sun, planets, orbital paths, and the Milky Way" width="100%" />

# ORBIT · Solar System Observatory

**An interactive 3D Solar System observatory for learning**

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Live Demo](https://img.shields.io/badge/Live_Demo-orbits.observer-2ea44f?style=flat&logo=safari)](https://orbits.observer/)
[![React 19](https://img.shields.io/badge/React-19-61dafb.svg?style=flat&logo=react)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-black.svg?style=flat&logo=three.js)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6.svg?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![PWA](https://img.shields.io/badge/PWA-Offline_Ready-purple.svg?style=flat)]()

**[English](README.md) · [简体中文](README.zh-CN.md)**

[Explore Live Demo](https://orbits.observer/) · [Download on the App Store](https://apps.apple.com/us/app/orbits-observer/id6832134670) · [Report an Issue](https://github.com/hugogu/orbit/issues) · [Request a Feature](https://github.com/hugogu/orbit/issues/new)

</div>

> The banner is project artwork, not an application screenshot. The web observatory runs entirely in the browser.

https://github.com/user-attachments/assets/1777344a-6458-4409-9ae2-0f1cfe1b9c75

<p align="center"><sub>A 20-second tour, captured from the running observatory, with titles and music added.</sub></p>

ORBIT combines an explorable 3D scene, a controllable simulation clock, and astronomy calculations with stated sources and assumptions. Follow a body through the Solar System, inspect selected moons and famous comets, and use an observer location to explore sunrise, sunset, and eclipses.

## Highlights

|     | Explore                                                                                                                                  | Learn                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| ☀️  | Run the scene at the present moment or at any UTC time from **1700–2200**                                                                | Planetary positions, orbital motion, rotation, and timescales                                 |
| 🪐  | Browse the Sun, eight planets, Pluto, 23 representative moons, 20 named asteroids, eight notable comets, and the rings of Saturn and Uranus              | Object types, orbits, and physical properties                                                 |
| 🔭  | Select, follow, or view a body from above; expand a planet in the navigator to open a moon directly                                      | Move from the full system to a single world                                                   |
| 🔎  | Open an animated cutaway in Explore and adjust the spacing between layers | Schematic interiors of the Sun, eight planets, and the Moon |
| 🌅  | Enter a location and fixed UTC offset, or request browser geolocation                                                                    | A local day’s sunrise, sunset, and daylight length                                            |
| 🌑  | Find solar and lunar eclipses, local solar eclipses, and lunar eclipse contact times                                                            | Event timing and eclipse geometry                                                             |
| 🌒  | Select the Moon for a phase card that opens the next twelve principal phase times, a month of daily readings, and tonight’s observing window | Moon age, illumination, distance, apparent diameter, rise, transit, set, and when to look     |
| 🌗  | See terminators, Earth’s city lights at night, and solar-eclipse umbra, penumbra, and shadow-axis tracks                                 | Illumination and eclipse geometry                                                             |
| 🧪  | Enter Sandbox mode to fork the current instant into a Newtonian N-body run: edit any body’s mass, orbital speed or distance, add or remove bodies, and watch the new path against the original one at the same instant | What actually holds a solar system together, and what it takes to break it                    |
| ✨  | Choose automatic, standard 2K, or ultra textures up to 8K; the Milky Way can be toggled separately                                       | A practical balance between detail and device performance                                     |
| 🌌  | Turn on a real star field: 9,096 catalogued naked-eye stars carried to the simulated year by their own proper motion, the 88 IAU constellation figures, and a Milky Way panorama aligned to the same sky | The background behind the planets is the sky those planets are really seen against            |
| 🗺️  | Optionally load 2K real-surface relief and high-density terrain geometry for Mercury, Venus, Earth, Mars, and the Moon only when focused | Published topography can change close-up lighting and silhouette; the geometry mode is opt-in |
| 📱  | Navigate with mouse, keyboard, touch gestures, and responsive portrait or landscape layouts                                              | Continuous exploration across desktop and mobile                                              |
| 🌐  | Switch among 12 languages: Simplified Chinese, English, Japanese, Dutch, French, German, Italian, Korean, Brazilian Portuguese, Russian, Spanish, and Turkish; your language choice is remembered | Translated profiles, fact cards, scene labels, and astronomy tools                            |
| 📚  | Read the sky-event guide: meteor showers, conjunctions, oppositions, elongations, lunar phases, and eclipses                              | What causes each recurring event, how often it returns, and how to watch it                    |
| 🔗  | Share the view on screen: the link reopens the same moment, body, and framing, and carries the captured frame with it                    | Showing someone else exactly what you are looking at                                          |

## See it running

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/images/earth-cutaway-en.jpg" alt="Earth exploded into four interior layers with the navigator and timeline visible" width="100%" /><br /><sub>Explore Earth’s interior and separate the four layers with the slider.</sub></td>
    <td width="50%" align="center"><img src="docs/images/moon-terrain-en.jpg" alt="Close-up of the cratered Moon beside the lunar phase card" width="100%" /><br /><sub>A close-up of the Moon with high-resolution imagery, terrain, and the compact phase card.</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/lunar-eclipse-contacts-en.jpg" alt="Expanded total lunar eclipse in Sky Events with seven contact and maximum times" width="100%" /><br /><sub>Expand a lunar eclipse to see the timing of each phase.</sub></td>
    <td width="50%" align="center"><img src="docs/images/ground-sky-red-en.jpg" alt="Ground sky with dim red colors, constellation figures, and the horizon" width="100%" /><br /><sub>Dim red mode in the ground-sky view.</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/star-field-constellations-en.jpg" alt="ORBIT's opening overview, with the planets on their orbits in front of the drawn figures of Orion, Monoceros, Lepus, and Canis Major" width="100%" /><br /><sub>The opening overview: planets on their orbits, against the constellations they are really seen among.</sub></td>
    <td width="50%" align="center"><img src="docs/images/eclipse-shadow-path-en.jpg" alt="ORBIT running at the 8 April 2024 total solar eclipse, showing the shadow boundary on Earth's surface, the shadow-axis path across North America, and the eclipse progress card" width="100%" /><br /><sub>The 8 April 2024 total solar eclipse: shadow boundaries, the shadow-axis path, and the live progress card.</sub></td>
  </tr>
</table>

These screenshots show the running observatory. Select the Sun, a planet, or the Moon and choose **3D interior** to open an animated cutaway in the scene. The **Layer spacing** slider separates the layers, and selecting a layer opens its description. Layer colors and thicknesses are schematic.

In **Sky Events → Lunar eclipses**, expand an event to see its applicable penumbral, partial, and total phases, and the time of maximum eclipse. Times use the observing site's UTC offset. The adjacent view button takes you to maximum eclipse.

Standard maps for Earth, the Sun, and the Milky Way load first. The Moon and Mars preload when the browser is idle. Other planets, moons, and Saturn's rings load standard maps according to their apparent size in the view. A selected body can upgrade to as much as 8K, depending on quality settings and device support. The Moon's normal map and displaced terrain have independent settings.

The base scene preserves each planet's volumetric mean radius while applying observed flattening. **Observation settings → Textures → Real terrain lighting** and **Real terrain geometry** are independent options for Mercury, Venus, Earth, Mars, and the Moon. The settings use georeferenced public elevation data with 6× vertical exaggeration: lighting adds 2K object-space normals; geometry rebuilds the focused body's 256×128 mesh, including normals, bounds, and picking. Earth retains sea-level oceans. Venus retains its cloud map with an illustrative overlay of surface relief. Neither option computes terrain self-shadows. Giants keep their atmospheric appearances. See [data and regeneration](public/textures/planets/CREDITS.md).

In the space view, direct sunlight follows physical Sun directions at either display scale. Earth’s limb glow and the brightness of Saturn’s rings are illustrative. The ring texture aligns with the [main ring boundaries](https://pds-rings.seti.org/saturn/saturn_rings_table.html) and provides approximate shadows in both directions. Phobos and Deimos use ellipsoids scaled to their [observed axis ratios](https://science.nasa.gov/wp-content/uploads/2023/05/7a.20190117_PlanetaryProtectionClassificationofSample_RetMissionsfromtheMartianMoons.pdf#page=21). [Nereid](https://doi.org/10.1093/mnras/stw081) spins independently with an illustrative shape, pole and phase.

Comets use body-specific nucleus meshes, fetched on selection and retained after loading. Tempel 1, Hartley 2, Borrelly, and Wild 2 use partial flyby imagery. Encke and Hale–Bopp use observation-constrained approximations. Rotation, coma, and tails are illustrative. See [comet model and map credits](public/models/comets/CREDITS.md).

### Solar System structure

The **Structure** tab tours seven regions, from the inner Solar System to the Oort cloud. The Structure Guide pairs each region with its formation, observational evidence, and related bodies.

### The sky behind the planets

The background is no longer decoration. It carries 9,096 naked-eye stars from the Yale Bright Star Catalogue, placed by their J2000 equatorial coordinates, sized and tinted by the published magnitude and B−V colour index, and carried to the simulated year by their own proper motion — so winding the clock forward moves the nearby fast movers, not just the planets. Over them sit the traditional lines of the 88 IAU constellations, with every published vertex snapped to the nearest catalogued star, so a figure never ends on empty sky. Each name is written among the stars it names rather than at a chart's printed label point: four tenths of the way down the figure's own height, centred across its width, and in the reader's own language. The Milky Way panorama is turned through galactic coordinates into the same J2000 frame, so its band agrees with the stars drawn in front of it. The whole field stays centred on the camera, so it behaves as a sky at infinity that the camera can never approach.

**Observation settings → Environment** holds three separate switches — **Milky Way background**, **Real star field**, and **Constellation figures** — and the figures follow the star field. Constellation names appear with **Layers → Body labels**.

### The Moon, night by night

Select the Moon and a phase card appears beside its profile, carrying only what is worth reading without opening anything: the drawn disc, the phase's name, how lit and how old the Moon is, and when it is up tonight. The disc rotates 180° for an observer in the southern hemisphere. During an eclipse the progress card takes the same corner instead, because then it is the one with something to say.

<p align="center"><img src="docs/images/moon-almanac-en.jpg" alt="Lunar observing panel comparing the Moon seen from Earth and Earth seen from the Moon" width="100%" /></p>
<p align="center"><sub>The lunar panel compares both phases at the same instant, in the observing site’s local time.</sub></p>

Opening the card gives the full panel in three tabs. **Current lunar phase** adds elongation, phase angle, distance, apparent diameter, altitude and azimuth, right ascension and declination, and tonight's observing window — the part of the night, from sunset to sunrise, when the Moon is actually above the horizon. **Phase times** lists the next twelve principal phases as they come: new moon, first quarter, full moon, last quarter. **Daily calendar** gives a month of daily readings — phase, age, illumination, moonrise, transit, moonset, altitude at transit, distance, and apparent diameter — with the exact moment badged on the day a principal phase falls. The current phase tab also compares the Moon seen from Earth with Earth seen from the Moon, and shows lunar perigee, apogee, and the nearest full Moon. Every figure uses the same observer location and fixed UTC offset as the sunrise, sunset, and eclipse tools.

## Ground sky

Ground sky also works during a sandbox run. Entering it preserves the run's elapsed time, speed and pause state; **Overview** returns to the same run for further edits. The sky uses the simulated Earth's position and radius and the surviving bodies' current positions and sizes, including added bodies. Its horizon follows the Earth's edited tilt and physical spin, integrated continuously across period changes. This spin follows simulated time without the orbital view's display slowdown, so high rates can outrun the screen refresh. If Earth is removed or absorbed, the view returns to overview. The sandbox can integrate 13 major moons when its **Moons** option is enabled. Otherwise, Earth represents the Earth–Moon system at its barycentre. The sandbox sky is a Newtonian experiment and omits light-time correction.

Outside the sandbox, the telescope button beside **Overview** and **Top-down** places you at the shared Earth observing site and preserves the simulation time and playback state. Use **Now** on the timeline for a live view. The horizon, cardinal directions, Sun, Moon, planets and stars follow that site and the simulation clock; location editing remains shared with sunrise/sunset and eclipse calculations.

On a phone, allow orientation access to point the back of the device at the sky. Absolute device attitude accounts for portrait/landscape rotation; Safari magnetic headings use the [geomagnetism WMM2025 model](https://github.com/naturalatlas/geomagnetism) (Apache-2.0) at the real device date to correct magnetic north. A heading adjustment is available for residual compass error. HTTPS is required. If permission is denied or no reliable compass arrives, drag or use arrow keys on the focused scene; pinch or scroll to change the field of view. Actual sensor accuracy still depends on the phone and its surroundings.

**True sizes** show physical angular diameters; illustrative sizes enlarge the Sun and Moon by 10× and give the planets a visible minimum size. **True distances** retain observer-to-body distance ratios; turning them off compresses depth. Neither setting changes the centres' directions, and changing distance alone retains angular size. No ground is drawn: the sky below the horizon stays visible, labels included, with the horizon and the ecliptic marked as guide lines. Stars stay visible for teaching, including by day; weather, light pollution, refraction and local terrain are not simulated. Ground views do not produce shared observation links because those links intentionally omit observer coordinates.

Use the Moon button in the sky controls to enable **Dim red mode** for a dimmer red-tinted display. Screen brightness is controlled separately on your device.

## Controls

The navigator has separate collapsible **Asteroids** and **Comets** groups. The 20 named asteroids have physical data, orbits, and localized profiles. Their shapes and surfaces use body-specific observations where available. Ceres uses its near-spherical shape with Dawn surface and topography data. Only the selected asteroid’s label and orbit are shown. The Geminids guide links directly to the shower’s parent body, Phaethon, which is shown as a schematic sphere.

Asteroid elements and physical values are an offline [NASA/JPL SBDB](https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html) snapshot retrieved on 2026-09-13. Epoch-aware two-body motion omits perturbations and thermal effects; it is not suitable for close-approach or impact prediction. Size and distance settings also apply to asteroids. The scene imports body-specific [PDS, Dawn, Hayabusa/Hayabusa2, OSIRIS-REx, VLT/SPHERE, and DAMIT shape data](public/models/asteroids/CREDITS.md), plus separate observed surface maps where available; Pallas uses Carry et al.'s published partial K-band relative-albedo map sampled onto its matching DAMIT model, and Psyche uses the relative facet-albedo data paired with DAMIT model 1806. Juno has no downloadable global albedo map, so it keeps its own measured albedo and spectral material instead of borrowing a shared texture. See [asteroid surface credits](public/textures/asteroids/CREDITS.md). Asteroids do not participate in eclipse calculations.

| Scene navigation                                                                                           | Time control                                                                              | Astronomy tools                                                     |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Left-drag to orbit, wheel to zoom, right-drag to pan                                                       | Nine rates, pause, return to now, and seek to a date                                      | Sunrise/sunset, global eclipses, and locally visible solar eclipses |
| One finger to orbit, pinch to zoom, two fingers to pan                                                     | Selection changes do not reset the simulation clock                                       | Focus Earth or Moon at eclipse maximum                              |
| `WASD` / arrow keys to pan, `+` / `-` to zoom, `Space` to pause, `R` for overview, `Esc` to stop following | From real time to ten years per second, including one minute per second for eclipse study | Manual coordinates or browser geolocation                           |

**Share this view** in the header captures the scene as drawn and builds a link back to it. The link reopens the same simulation time, playback state, followed body, and camera position — angle and zoom included, as a ratio of the body's own framing distance, so the body keeps its apparent size under the recipient's size and distance settings. The shared framing holds until the recipient moves the camera themselves. The link stays in the address bar, so it can be reloaded, bookmarked, or passed on; following a different body clears it. It carries no observation coordinates or display preferences, so it never overwrites the recipient's own settings. Where the target application accepts an image — the system share sheet on phones, or **Save image** anywhere — the captured frame travels with the link, stamped with the body name, the UTC moment, and a scannable code that reopens the same view, so the image on its own is enough. Everywhere else, the link's social card falls back to the rendered portrait of the same body. On a desktop screen the dialog also shows the same link as a code drawn at the display's own resolution, to carry the view across to a phone.

Solar activity can be toggled in display settings. Prominences, coronal filaments, and sunspots share the UTC simulation clock: pause freezes them, and revisiting a date reproduces the same model state. Try **1 day/second** to see growth, decay, and rotation. Lifetimes use illustrative day-to-month ranges and latitude-dependent rotation; generated regions are not historical observations or predictions. See [NASA prominences](https://www.nasa.gov/image-article/what-solar-prominence/), [NASA sunspots](https://science.nasa.gov/sun/sunspots/), and [NASA differential rotation](https://www.nasa.gov/image-article/solar-rotation-varies-by-latitude/).

## Scene and data flow

```mermaid
flowchart LR
  A[Browser input<br/>time, place, navigation] --> B[React observatory UI]
  B --> C[Clock and application state]
  C --> D[Astronomy Engine<br/>planets, Moon, Galilean moons]
  C --> E[JPL orbital elements<br/>other moons and comets]
  C -.sandbox mode.-> I[Newtonian N-body run<br/>edited system + untouched fork]
  D --> F[Three.js scene]
  E --> F
  I --> F
  C --> G[Web Worker<br/>sunrise/sunset and eclipse search]
  G --> B
  F --> H[WebGL on desktop and mobile]
```

### Objects in the observatory

61 bodies can be selected and followed: the Sun, eight planets, Pluto, 23 moons, 20 named asteroids, and eight comets.

- **Planetary system:** the Sun, eight planets, Pluto, the rings of Saturn and Uranus, the asteroid belt, Kuiper belt, scattered disc, heliosphere, and a schematic Oort cloud.
- **Outer structures at scale:** with true relative distances the asteroid belt, Kuiper belt, scattered disc, and heliopause sit at the heliocentric distances their own region cards quote. The Oort cloud begins near 2,000 AU, so it stays an illustrated-only schematic rather than appearing just beyond Neptune.
- **Asteroid belt:** 1,800 small schematic rocks reuse six irregular shapes, with varied sizes, orientations, and matte colors. GPU animation follows the simulation clock, including pause and date jumps: inner orbits advance faster according to Kepler's third law, while illustrative spin periods vary from 2 to 12 hours. Instancing limits the belt to six draw calls without per-frame instance uploads; distance-based detail uses 20 triangles per rock in overview and 80 nearby. Positions and sizes are illustrative, not a catalog or a physical density model.
- **Named asteroids:** 20 individual objects with orbital and physical data and profile pages. Bodies with suitable observations have their own surface maps or shape models.
- **Moon directory:** 23 individually selectable representative moons, including the Moon, the Galilean moons, and Charon. Each has its own article, physical data, orbital data, sources, and a rotating fact card.
- **Comet navigation:** Halley, Encke, 67P/Churyumov–Gerasimenko, Hale–Bopp, 9P/Tempel 1, 19P/Borrelly, 81P/Wild 2, and 103P/Hartley 2. Follow their model trajectories on the shared time axis or jump to a model perihelion.
- **Knowledge cards:** Sourced facts and orbital comparisons rotate on each page visit.

## Quick start

### Prerequisites

- [Node.js](https://nodejs.org/) `^22.13.0 || ^24.0.0` (the 22 and 24 LTS lines)
- npm; this repository includes `package-lock.json`
- A modern WebGL-capable browser with hardware acceleration recommended

### Run locally

```bash
git clone git@github.com:hugogu/orbit.git
cd orbit
npm ci
npm run dev
```

Open the local URL printed by the development server. Browser geolocation is requested only in a secure context: HTTPS or localhost.

### Verify a change

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

The test suite covers the UTC clock, coordinate transforms, Earth day/night orientation, satellite and comet orbits, eclipse maxima, location boundaries, texture policy, and interaction state. Run the Vercel export as well before a Vercel release:

```bash
npm run build:vercel
```

## Deployment

ORBIT deploys as a static export to Vercel, with a separate Cloudflare Worker build for the Sites platform, and optional Google Analytics configured through one environment variable. See the [deployment guide](docs/deployment.md) for Vercel project setup, build settings, and analytics configuration.

The Vercel build also emits crawlable body profiles under `/:locale/bodies/:id`, listed together at `/:locale/bodies`, and the sky-event guide under `/:locale/events` and `/:locale/events/:id`, plus `robots.txt` and `sitemap.xml`. Set `NEXT_PUBLIC_SITE_URL` to the permanent HTTPS hostname in the Vercel project before deploying; the build uses it for canonical, Open Graph, alternate-language, and sitemap URLs. The demo hostname is used when the variable is absent.

The guide lists recurring concepts. Dated forecasts have their own UTC identities, such as `/:locale/events/saturn-opposition-2026-10-04`, and are linked from the matching calculated planner event. `lib/event-occurrences.ts` holds the published editions; each reads its own ephemeris for distances, brightness, ring tilt and observing times. `npm run generate:event-skies` renders their localized Beijing night-sky charts from Astronomy Engine, the shipped Bright Star Catalogue and constellation figures. Development and both production builds regenerate these assets automatically. The charts specify their reference site and time; they are calculated predictions, with enlarged body markers.

### Install and use offline

On the HTTPS site, use your browser's **Install app** action, or **Share → Add to Home Screen** in Safari on iPhone/iPad. ORBIT opens in its own window and remembers the same language and display preferences.

After the first online visit finishes saving the app, the simulator, Earth, Sun and Milky Way textures, and astronomy calculations work offline. Visited profiles and additional textures/models are cached as you browse, with storage limits; assets you have not loaded still need a connection. Browser storage cleanup can remove offline content. Updates take effect after all ORBIT windows/tabs are closed and reopened. See [PWA build and verification](docs/deployment.md#progressive-web-app-pwa).

## Accuracy and model boundaries

ORBIT is an educational tool with explicit assumptions, not a navigation product or professional ephemeris service. Display and event search use the same UTC clock, but each part has a different accuracy envelope:

| Scope                                    | Approach                                                                                                                    | What to keep in mind                                                                                          |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Planets, Pluto, Moon, and Galilean moons | [Astronomy Engine](https://github.com/cosinekitty/astronomy) positions transformed into a fixed J2000 ecliptic scene frame  | Intended for educational viewing; surface-map longitude alignment is not a cartographic guarantee             |
| Other representative moons               | JPL mean orbits with [Horizons](https://ssd.jpl.nasa.gov/horizons/) phase anchors for Saturn's moons and Triton, plus [NAIF](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc) sidereal rates and a long-period correction for Mimas | Fixed planes omit precession and most perturbations. Phase errors can grow away from each epoch. |
| Comets                              | Two-body propagation of JPL Small-Body Database snapshots; body-specific observed or observation-constrained nucleus meshes | Gravitational perturbations and outgassing are omitted; return and perihelion dates are not precise forecasts |
| Sunrise, sunset, and eclipses            | Independent Web Worker search; sunrise/sunset use a supplied fixed UTC offset, solar upper limb, and standard refraction    | No terrain, weather, or dynamic daylight-saving rules; a global eclipse is not necessarily locally visible    |
| Eclipse shadows                          | Physical radii and heliocentric vectors locate shadows; lunar eclipses add schematic copper-red atmospheric transmission in both space and ground views          | Lunar colour and brightness are illustrative, not atmospheric forecasts; no limb darkening, terrain, rings, or comet effects                                   |

### Scale options

The default illustrative view compresses distances and enlarges bodies so the system remains readable in one scene. It reserves room for each planet’s satellite system and lists its moons by designation number. **Observation settings → Layout** keeps the true-size and true-distance switches together. Changes apply immediately and are saved in this browser. With both true-scale options enabled, the Sun, planets, and 23 moons share one physical scale; comet nucleus shapes use their measured or explicitly approximate mesh, while surfaces, tails, and glows remain instructional illustrations. The same tab carries the switch for the text on the scene's action buttons: turn it off and the sky event planner, sky event guide, and body encyclopedia keep only their icons, leaving more of the view to the scene, while their names stay in tooltips and for screen readers. Display adjustments do not affect the simulation date, orbital periods, or sky event calculations.

## Technology

| Area                    | Stack                                                                      |
| ----------------------- | -------------------------------------------------------------------------- |
| Interface               | React 19, TypeScript, Vinext                                               |
| 3D rendering            | Three.js, WebGL                                                            |
| Ephemeris and events    | Astronomy Engine, JPL data, browser Web Worker                             |
| Styling and interaction | Tailwind CSS, Base UI, Lucide                                              |
| Analytics               | Google Analytics 4 via `next/script`, optional and env-gated               |
| Delivery                | Vercel static export, with a separate Sites/Cloudflare Worker build target |

## Contributing

To improve a translation or add another language, see the [localization guide](docs/i18n.md). Languages are registered in one place with separate catalogs; switching preserves the selected body, camera, and simulation clock.

Contributions are welcome. Start by reviewing the existing [issues](https://github.com/hugogu/orbit/issues) to avoid duplicate work.

1. Fork the repository and create a focused branch from the default branch.
2. Keep a change small and complete. Separate feature work, refactors, and build configuration where practical.
3. Add or update tests for changed behavior, then run every command under “Verify a change”.
4. In a pull request, explain the visible behavior, any changed source or modelling assumption, and how you verified it.

For a bug report, include the browser and version, device class, viewport size, time of occurrence, relevant time zone or coordinates, and reproducible steps. Do not include keys, a precise home address, or other sensitive data.

## Data and asset credits

- [NASA Solar System](https://science.nasa.gov/solar-system/planets/), [NASA Kuiper Belt](https://science.nasa.gov/solar-system/kuiper-belt/facts/), and [NASA Oort Cloud](https://science.nasa.gov/solar-system/oort-cloud/facts/)
- [JPL planetary physical parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html), [JPL approximate positions and Keplerian elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html), and [JPL satellite data](https://ssd.jpl.nasa.gov/sats/)
- [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html)
- [NASA eclipse geometry](https://eclipse.gsfc.nasa.gov/SEhelp/SEgeometry.html)
- [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT)
- Most planetary textures come from [Solar System Scope Textures](https://www.solarsystemscope.com/textures/), used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). File dimensions, download sources, and license information are recorded in [`public/textures/source-manifest.json`](public/textures/source-manifest.json). Some maps use enhanced colour or illustrative terrain. The Milky Way panorama is a photograph: it is turned into the scene’s own J2000 frame through galactic coordinates so its band agrees with the catalogued stars, and the ground view rotates the observer’s horizon into that same frame.
- Optional planetary surface relief maps and height maps are derived from published NASA/USGS/NOAA elevation data; see [`public/textures/planets/CREDITS.md`](public/textures/planets/CREDITS.md). Normal maps affect lighting only. The separate terrain-geometry switch uses the local 2K height maps for Mercury, Venus, Earth, Mars, and the Moon to displace only the focused body's dense mesh, with a documented 6× visual exaggeration. Gas giants have no solid surface and keep their atmospheric rendering.
- Europa, Callisto, Mimas, Enceladus, Tethys, Dione, Rhea, Iapetus, Phoebe, Pluto and Charon use spacecraft mosaics from USGS Astrogeology and NASA/JPL. Their tints are illustrative. Flat areas mark missing data, especially in southern Pluto and Charon. See [credits and usage terms](public/textures/satellites/CREDITS.md).
- Other satellite maps are redistributed from [CelestiaContent](https://github.com/CelestiaProject/CelestiaContent) under the individual CC BY or CC BY-SA terms recorded in [`public/textures/satellites/CREDITS.md`](public/textures/satellites/CREDITS.md). The Voyager-derived maps for Ariel, Miranda, Umbriel, Titania, Oberon, and Triton contain unmapped regions; the local copies fill those gaps by mirroring nearby observed texture so a close-up globe does not show a flat half. Nereid uses a uniform gray based on published photometry. Voyager 2's imagery does not resolve its surface features. Comet shape-model sources and the limits of their surface data are recorded in [`public/models/comets/CREDITS.md`](public/models/comets/CREDITS.md).
- Asteroid maps and converted shape assets come from the sources listed in [`public/textures/asteroids/CREDITS.md`](public/textures/asteroids/CREDITS.md) and [`public/models/asteroids/CREDITS.md`](public/models/asteroids/CREDITS.md). The generic `asteroid.jpg` fallback is no longer used by the named asteroid catalog.
- Stars come from the [Bright Star Catalogue, 5th Revised Ed.](https://cdsarc.cds.unistra.fr/ftp/V/50/) (Hoffleit & Warren, 1991), redistributed as a compact binary of J2000 positions, proper motions, magnitudes, and B−V colour indices. Constellation figures come from [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD-3-Clause), with every published vertex snapped to the nearest catalogued star. Each name is written among the stars it names, four tenths of the way down the figure's own height and centred across its width, rather than at a chart's printed label point, which sits outside the shape. Sources and licences are recorded in [`public/sky/source-manifest.json`](public/sky/source-manifest.json), and `npm run generate:sky` rebuilds both assets.
- Uranus uses Solar System Scope's CC BY 4.0 atmospheric rendering. The former non-commercial Uranus and Charon files, and the former NASA/JPL Pluto teaching map with unclear redistribution terms, are not used or redistributed.

## License

The source code in this repository is available under the [Apache License 2.0](LICENSE). It permits personal, educational, research, and commercial use, modification, and distribution, subject to the license terms.

The project name, logo, and official distribution rules are described in [Trademark and official distribution policy](TRADEMARKS.md).

Third-party code, data, and textures keep their own licenses. See the [satellite texture credits](public/textures/satellites/CREDITS.md) and the [texture source manifest](public/textures/source-manifest.json) for asset-specific terms.
