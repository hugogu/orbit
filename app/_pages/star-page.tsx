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
  brightStarSource,
  namedStar,
  namedStarFacts,
  namedStars,
  starAtlasSource,
  starNameSource,
} from '../../lib/named-stars';
import {
  absoluteSiteUrl,
  bodiesIndexPath,
  explorerPath,
  seoLocales,
  starDetailsPath,
  xDefaultLocale,
} from '../../lib/seo';

type PageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return seoLocales.flatMap((locale) =>
    namedStars.map(({ id }) => ({ locale: localePath(locale), id })),
  );
}

async function resolvePage(params: PageProps['params']) {
  const { locale: routeLocale, id } = await params;
  const locale = resolveLocalePath(routeLocale);
  const star = namedStar(id);
  if (!locale || localePath(locale) !== routeLocale || !star) notFound();
  return { locale, star };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale, star } = await resolvePage(params);
  const t = translator(locale);
  const url = (item: Locale) => absoluteSiteUrl(starDetailsPath(item, star.id));
  const title = t(star.name);
  const description = t(star.summary);
  return {
    title,
    description,
    alternates: {
      canonical: url(locale),
      languages: Object.fromEntries([
        ...seoLocales.map((item) => [languages[item].intl, url(item)]),
        ['x-default', url(xDefaultLocale)],
      ]),
    },
    openGraph: {
      type: 'article',
      title,
      description,
      url: url(locale),
      locale: languages[locale].intl.replace('-', '_'),
    },
  };
}

export default async function StarPage({ params }: PageProps) {
  const { locale, star } = await resolvePage(params);
  const t = translator(locale);
  const name = t(star.name);
  const facts = namedStarFacts(star, t, locale);
  const degrees = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 });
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
            seoLocales.map((item) => [item, starDetailsPath(item, star.id)]),
          )}
        />
      </header>
      <article className="seo-article">
        <nav className="seo-breadcrumb" aria-label={t('面包屑')}>
          <a href={explorerPath(locale)}>{t('返回总览')}</a>
          <span aria-hidden="true">/</span>
          <a href={bodiesIndexPath(locale) + '#named-stars'}>{t('命名恒星')}</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{name}</span>
        </nav>
        <div className="event-cover">
          {name !== star.iauName && (
            <p className="seo-eyebrow">{star.iauName}</p>
          )}
          <h1>{name}</h1>
          <p className="seo-lead">{t(star.summary)}</p>
          <div className="seo-actions">
            <a className="seo-primary-action" href={explorerPath(locale)}>
              {t('回到三维观测台')}
            </a>
          </div>
        </div>
        <dl className="seo-facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <div>
            <dt>{t('赤经 / 赤纬')} (J2000)</dt>
            <dd>
              {degrees.format(star.ra)}° / {degrees.format(star.dec)}°
            </dd>
          </div>
        </dl>
        <section className="seo-section" aria-labelledby="star-sources">
          <h2 id="star-sources">{t('资料来源')}</h2>
          <ul className="legal-list">
            <li>
              <a href={starNameSource}>IAU Catalog of Star Names</a>
            </li>
            <li>
              <a href={brightStarSource}>Bright Star Catalogue (V/50)</a>
            </li>
            <li>
              <a href={starAtlasSource}>
                National Astronomical Observatory of Japan
              </a>
            </li>
            {star.source && (
              <li>
                <a href={star.source}>{t('延伸阅读')}</a>
              </li>
            )}
          </ul>
        </section>
      </article>
    </main>
  );
}
