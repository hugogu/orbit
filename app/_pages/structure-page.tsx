import type { Metadata } from 'next';
import Image from 'next/image';
import ProfileShare from '../../components/profile-share';
import { notFound } from 'next/navigation';
import LanguagePicker from '../../components/language-picker';
import {
  languages,
  localePath,
  resolveLocalePath,
  translator,
  type Locale,
} from '../../lib/i18n';
import {
  absoluteSiteUrl,
  bodyDetailsPath,
  catalogEntry,
  explorerPath,
  entryImagePath,
  seoLocales,
  serializeJsonLd,
  structureDetailsPath,
  structuresIndexPath,
  xDefaultLocale,
} from '../../lib/seo';
import { regions } from '../../lib/solar';
import {
  structureImagePath,
  structureProfiles,
} from '../../lib/structure-profiles';
import {
  structureDynamics,
  structureEncyclopedia,
  structureEvidence,
  structureGuide,
  structureIndexDescription,
  structureSceneNote,
} from '../../lib/structure-guide';

type PageProps = {
  params: Promise<{ locale: string; id?: string }>;
};

export const dynamicParams = false;

export function structureIndexStaticParams() {
  return seoLocales.map((locale) => ({ locale: localePath(locale) }));
}

export function structureStaticParams() {
  return seoLocales.flatMap((locale) =>
    regions.map(({ id }) => ({
      locale: localePath(locale),
      id: structureGuide[id].slug,
    })),
  );
}

async function resolvePage(params: PageProps['params']) {
  const { locale: routeLocale, id } = await params;
  const locale = resolveLocalePath(routeLocale);
  if (!locale || localePath(locale) !== routeLocale) notFound();
  const region =
    id && regions.find((item) => structureGuide[item.id].slug === id);
  if (id && !region) notFound();
  return { locale, region: region || undefined };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale, region } = await resolvePage(params);
  const t = translator(locale);
  const path = (item: Locale) =>
    region
      ? structureDetailsPath(item, structureGuide[region.id].slug)
      : structuresIndexPath(item);
  const canonical = absoluteSiteUrl(path(locale));
  const title = t(region?.name ?? structureEncyclopedia);
  const description = t(region?.text ?? structureIndexDescription);
  const image = region && structureProfiles[region.id].image;
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: Object.fromEntries([
        ...seoLocales.map((item) => [
          languages[item].intl,
          absoluteSiteUrl(path(item)),
        ]),
        ['x-default', absoluteSiteUrl(path(xDefaultLocale))],
      ]),
    },
    openGraph: {
      type: region ? 'article' : 'website',
      title,
      description,
      url: canonical,
      locale: languages[locale].intl.replace('-', '_'),
      images:
        region && image
          ? [
              {
                url: absoluteSiteUrl(structureImagePath(region.id)),
                width: image.width,
                height: image.height,
                alt: t(image.caption),
              },
            ]
          : [{ url: absoluteSiteUrl('/og-image.png'), alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      images: [
        absoluteSiteUrl(
          region ? structureImagePath(region.id) : '/og-image.png',
        ),
      ],
    },
    robots: { index: true, follow: true },
  };
}

export default async function StructurePage({ params }: PageProps) {
  const { locale, region } = await resolvePage(params);
  const t = translator(locale);
  const profile = region && structureGuide[region.id];
  const path = (item: Locale) =>
    profile
      ? structureDetailsPath(item, profile.slug)
      : structuresIndexPath(item);
  const name = t(region?.name ?? structureEncyclopedia);
  const description = t(region?.text ?? structureIndexDescription);
  const currentIndex = region ? regions.indexOf(region) : -1;
  const neighbors = region
    ? regions
        .slice(Math.max(0, currentIndex - 1), currentIndex + 2)
        .filter((item) => item !== region)
    : regions;
  const href = (item: (typeof regions)[number]) =>
    structureDetailsPath(locale, structureGuide[item.id].slug);
  const canonical = absoluteSiteUrl(path(locale));
  const trail = [
    { name: 'ORBIT', item: absoluteSiteUrl(explorerPath(locale)) },
    {
      name: t(structureEncyclopedia),
      item: absoluteSiteUrl(structuresIndexPath(locale)),
    },
    ...(region ? [{ name, item: canonical }] : []),
  ];
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        '@id': canonical + '#breadcrumb',
        itemListElement: trail.map((item, index) => ({
          ...item,
          '@type': 'ListItem',
          position: index + 1,
        })),
      },
      {
        '@type': region ? 'Article' : 'CollectionPage',
        url: canonical,
        name,
        description,
        inLanguage: languages[locale].intl,
        ...(region && {
          author: { '@type': 'Organization', name: 'Orbits Observer' },
          image: absoluteSiteUrl(structureImagePath(region.id)),
        }),
      },
    ],
  };

  return (
    <main className="seo-page">
      <header className="seo-page-header">
        <a className="seo-brand" href={explorerPath(locale)}>
          ORBIT <span>{t('太阳系漫游')}</span>
        </a>
        <LanguagePicker
          locale={locale}
          label={t('语言')}
          hrefs={Object.fromEntries(
            seoLocales.map((item) => [item, path(item)]),
          )}
        />
      </header>
      <article className="seo-article">
        <nav className="seo-breadcrumb" aria-label={t('面包屑')}>
          <a href={explorerPath(locale)}>{t('返回总览')}</a>
          <span aria-hidden="true">/</span>
          {region && (
            <a href={structuresIndexPath(locale)}>{t(structureEncyclopedia)}</a>
          )}
          {region && <span aria-hidden="true">/</span>}
          <span aria-current="page">{name}</span>
        </nav>
        {region ? (
          <StructureArticle
            region={region}
            locale={locale}
            canonical={canonical}
          />
        ) : (
          <div className="event-cover">
            <h1>{name}</h1>
            <p className="seo-lead">{description}</p>
          </div>
        )}
        <nav
          className="structure-directory"
          aria-label={t(structureEncyclopedia)}
        >
          {region && <h2>{t(structureEncyclopedia)}</h2>}
          <ul className="structure-links">
            {neighbors.map((item) => (
              <li key={item.id}>
                <a href={href(item)}>
                  {!region && (
                    <Image
                      src={structureImagePath(item.id)}
                      width={structureProfiles[item.id].image.width}
                      height={structureProfiles[item.id].image.height}
                      alt=""
                      loading="lazy"
                      unoptimized
                    />
                  )}
                  <strong>{t(item.name)}</strong>
                  <span>{t(item.range)}</span>
                  {!region && <p>{t(item.text)}</p>}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
      </article>
    </main>
  );
}

function StructureArticle({
  region,
  locale,
  canonical,
}: {
  region: (typeof regions)[number];
  locale: Locale;
  canonical: string;
}) {
  const t = translator(locale);
  const summary = structureGuide[region.id];
  const { extent, detail, facts, factSubject, image, observation } =
    structureProfiles[region.id];
  const subjects = summary.bodies.flatMap((id) => {
    const body = catalogEntry(id);
    return body ? [body] : [];
  });
  const name = t(region.name);
  const chapters = [
    { id: 'overview', title: t('位置与尺度'), paragraphs: [extent] },
    {
      id: 'formation',
      title: t(structureDynamics),
      paragraphs: [summary.dynamics, detail],
    },
    {
      id: 'observations',
      title: t(structureEvidence),
      paragraphs: [summary.evidence],
      illustration: observation,
    },
    {
      id: 'model',
      title: t('三维模型'),
      paragraphs: [structureSceneNote],
    },
  ];
  const nav = [
    ...chapters.map(({ id, title }) => ({ id, title })),
    { id: 'sources', title: t('资料来源') },
  ];

  return (
    <>
      <div className="profile-cover structure-cover">
        <div className="profile-cover-copy">
          <div className="profile-cover-title">
            <p className="seo-eyebrow">{t(structureEncyclopedia)}</p>
            <h1>{name}</h1>
          </div>
          <div className="profile-cover-details">
            <p className="seo-lead">{t(region.text)}</p>
            <div className="seo-actions">
              <a
                className="seo-primary-action"
                href={explorerPath(locale) + '&structure=' + region.id}
              >
                {t('在 3D 观测台中观察')}
              </a>
              <ProfileShare
                locale={locale}
                title={name}
                url={canonical}
                label={t('分享档案')}
                copiedLabel={t('链接已复制')}
                manualLabel={t('请复制下方链接')}
                copyLinkAriaLabel={t('复制链接')}
              />
            </div>
          </div>
        </div>
        <figure className="seo-hero structure-hero">
          <a href={structureImagePath(region.id)}>
            <Image
              src={structureImagePath(region.id)}
              alt={t(image.caption)}
              width={image.width}
              height={image.height}
              loading="eager"
              unoptimized
            />
          </a>
          <figcaption>
            {t(image.caption)} <a href="#image-credits">{t('图像与授权')}</a>
          </figcaption>
        </figure>
      </div>
      <dl className="profile-key-facts">
        <div>
          <dt>{t('日心距离')}</dt>
          <dd>{t(region.range)}</dd>
        </div>
        {facts.map(([label, value, unit]) => (
          <div key={label}>
            <dt>
              {factSubject && <span>{t(factSubject)} · </span>}
              {t(label)}
            </dt>
            <dd>
              {value}
              {unit && <small> {t(unit)}</small>}
            </dd>
          </div>
        ))}
      </dl>
      <div className="profile-reading-layout">
        <aside className="profile-toc">
          <nav aria-label={t('资料导航')}>
            {nav.map(({ id, title }) => (
              <a key={id} href={'#' + id}>
                {title}
              </a>
            ))}
          </nav>
        </aside>
        <div className="profile-reading structure-reading">
          {chapters.map(({ id, title, paragraphs, illustration }) => (
            <section
              id={id}
              key={id}
              className="seo-section"
              aria-labelledby={id + '-heading'}
            >
              <h2 id={id + '-heading'}>{title}</h2>
              {paragraphs.map((paragraph) => (
                <p key={paragraph} className="profile-intro">
                  {t(paragraph)}
                </p>
              ))}
              {illustration && (
                <figure className="structure-observation">
                  <a href={structureImagePath(region.id, illustration)}>
                    <Image
                      src={structureImagePath(region.id, illustration)}
                      alt={t(illustration.caption)}
                      width={illustration.width}
                      height={illustration.height}
                      loading="lazy"
                      unoptimized
                    />
                  </a>
                  <figcaption>
                    {t(illustration.caption)}{' '}
                    <a href={illustration.source}>{illustration.credit}</a>
                  </figcaption>
                </figure>
              )}
            </section>
          ))}
          <section
            id="sources"
            className="seo-section"
            aria-labelledby="sources-heading"
          >
            <h2 id="sources-heading">{t('资料来源')}</h2>
            <ul className="legal-list">
              {summary.sources.map(({ title, url }) => (
                <li key={url}>
                  <a href={url}>{title}</a>
                </li>
              ))}
            </ul>
            <div className="profile-chapter" id="image-credits">
              <h3>{t('图像与授权')}</h3>
              <p>
                <a href={image.source}>{image.credit}</a>
                {image.orbitChart && (
                  <>
                    {' · '}
                    {t('纹理：')}
                    <a href="https://www.solarsystemscope.com/textures/">
                      Solar System Scope
                    </a>{' '}
                    (
                    <a href="https://creativecommons.org/licenses/by/4.0/">
                      CC BY 4.0
                    </a>
                    )
                  </>
                )}
              </p>
            </div>
          </section>
        </div>
      </div>
      <section
        className="seo-related"
        aria-labelledby="structure-bodies-heading"
      >
        <h2 id="structure-bodies-heading">{t('相关天体')}</h2>
        <ul>
          {subjects.map((body) => (
            <li key={body.data.id}>
              <a href={bodyDetailsPath(locale, body.data.id)}>
                <Image
                  src={entryImagePath(body)}
                  width={72}
                  height={72}
                  alt=""
                  loading="lazy"
                  unoptimized
                />
                {t(body.data.name)}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
