# Comet nucleus model credits

These normalized meshes are loaded on demand by the explorer and retained in a
small in-memory cache after they have been fetched. They describe the solid
nucleus only; the coma and the two tails are still rendered as educational
approximations.

## Halley

`halley.bin` was converted from the Halley mesh distributed with Celestia,
which is derived from Phil Stooke's _Cartography of Non-Spherical Worlds_ and
the Stooke Small Body Shape Models dataset:

- NASA Planetary Data System Small Body Shape Models V2.0:
  https://sbn.psi.edu/pds/resource/stkshape.html
- Celestia data source and model attribution:
  https://github.com/CelestiaProject/CelestiaContent/blob/master/README

## 67P/Churyumov–Gerasimenko

`67p.bin` was converted from the low-resolution Cartesian triplate model in
the ESA/RMOC SPC-ESA MTP009 shape-model product, distributed through the ESA
Planetary Science Archive and mirrored in the NASA Planetary Data System:

- Dataset archive:
  https://archives.esac.esa.int/psa/ftp/INTERNATIONAL-ROSETTA-MISSION/SHAPE/RO-C-MULTI-5-67P-SHAPE-V1.0/
- Product label:
  https://archives.esac.esa.int/psa/ftp/INTERNATIONAL-ROSETTA-MISSION/SHAPE/RO-C-MULTI-5-67P-SHAPE-V1.0/DATA/TRIPLATE/SPC_ESA/MTP009/CSHP_DV_047_01_LORES_OBJ.LBL

## Encke and Hale–Bopp

No complete public global nucleus mesh was found for these two comets. Their
bundled meshes are deterministic, low-poly shape approximations constrained
by the catalogued observed size information. They are intentionally not
labelled as measured terrain. The source measurements are linked from their
profile records in `lib/comets.ts`.

The generated meshes and this conversion code are part of ORBIT and may be
used under the repository's license.

## Tempel 1, Hartley 2, Borrelly, and Wild 2

| Comet | Shape and surface products |
| --- | --- |
| 9P/Tempel 1 | Farnham and Thomas, [NASA PDS Deep Impact / Stardust-NExT V2.0](https://pds-smallbodies.astro.umd.edu/holdings/dif-c-hriv_its_mri-5-tempel1-shape-v2.0/dataset.shtml). ORBIT uses `tempel1_2012_plan.tab` and the official `tempel1_8ppd_imagemosaic.png`. |
| 103P/Hartley 2 | Farnham and Thomas, [NASA PDS EPOXI V1.0](https://pds-smallbodies.astro.umd.edu/holdings/dif-c-hriv_mri-5-hartley2-shape-v1.0/dataset.shtml). ORBIT uses `hartley2_2012_plan.tab` and the unlabeled `hartley2_8ppd_imagemosaic1.png`. |
| 19P/Borrelly | Kirk, Oberst and Giese, [NASA PDS Deep Space 1 DLR DEM and MICAS image](https://pds-smallbodies.astro.umd.edu/holdings/ds1-c-micas-5-borrelly-dem-v1.0/dataset.shtml). ORBIT registers the observed side of `dlrdem.tab` to `ccd_near_01.fit` and adds an approximate depth on the unseen side. |
| 81P/Wild 2 | Farnham, Duxbury and Li, [NASA PDS Stardust NAVCAM V2.1](https://pds-smallbodies.astro.umd.edu/holdings/sdu-c-navcam-5-wild2-shape-model-v2.1/dataset.shtml), and NASA/JPL-Caltech [PIA06285](https://science.nasa.gov/photojournal/wild-2-close-look/). ORBIT fits the closest short exposure to the mesh silhouette and projects it onto the visible parts of `wild2_plan_full.tab`. The source mesh uses an ellipsoid for the unobserved hemisphere, and ORBIT leaves that side untextured. |

See the [NASA image and media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/).
The maps are resized or contrast-stretched and converted to JPEG. The globe
uses a plain color where the source leaves gaps. Flyby maps retain their source
illumination and serve as visualization, rather than calibrated reflectance.
The planetocentric tables become Y-north meshes. For Tempel 1 and Hartley 2 the
texture starts at 180°E and increases eastward. The shader wraps longitude and
the export splits triangles' UV coordinates at the wrap and poles. These
surface data do not supply a live spin model.

To regenerate the four additional models and maps, download the
products named above into one directory, then run
`node --import tsx scripts/convert-comet-models.ts --pds <download-directory>`.
