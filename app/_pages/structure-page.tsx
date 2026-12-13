import type { Metadata } from 'next';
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
  seoLocales,
  serializeJsonLd,
  structureDetailsPath,
  structuresIndexPath,
  xDefaultLocale,
} from '../../lib/seo';
import { regions } from '../../lib/solar';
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
      images: [{ url: absoluteSiteUrl('/og-image.png'), alt: title }],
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
        <div className="event-cover">
          <h1>{name}</h1>
          {region && <p className="profile-headline">{t(region.range)}</p>}
          <p className="seo-lead">{description}</p>
          {region && (
            <div className="seo-actions">
              <a
                className="seo-primary-action"
                href={explorerPath(locale) + '&structure=' + region.id}
              >
                {t('在 3D 观测台中观察')}
              </a>
            </div>
          )}
        </div>
        {profile && (
          <div className="structure-article-sections">
            <section>
              <h2>{t(structureDynamics)}</h2>
              <p>{t(profile.dynamics)}</p>
            </section>
            <section>
              <h2>{t(structureEvidence)}</h2>
              <p>{t(profile.evidence)}</p>
            </section>
            <section>
              <h2>{t('模型说明与来源')}</h2>
              <p>{t(structureSceneNote)}</p>
            </section>
            <section>
              <h2>{t('资料来源')}</h2>
              <ul>
                {profile.sources.map(({ title, url }) => (
                  <li key={url}>
                    <a href={url}>{title}</a>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2>{t('相关天体')}</h2>
              <ul>
                {profile.bodies.map((id) => {
                  const body = catalogEntry(id);
                  return (
                    body && (
                      <li key={id}>
                        <a href={bodyDetailsPath(locale, id)}>
                          {t(body.data.name)}
                        </a>
                      </li>
                    )
                  );
                })}
              </ul>
            </section>
          </div>
        )}
        <nav
          className="structure-article-sections"
          aria-label={t(structureEncyclopedia)}
        >
          {region && <h2>{t(structureEncyclopedia)}</h2>}
          <ul className="structure-links">
            {neighbors.map((item) => (
              <li key={item.id}>
                <a href={href(item)}>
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
