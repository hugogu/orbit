import { publishedEventForecasts } from '../lib/event-occurrences';
import { languages, translator, type Locale } from '../lib/i18n';
import { eventDetailsPath } from '../lib/seo';

// The exported navigation keeps its UTC snapshot date visible.
const forecastSnapshotTime = Date.now();

export default function EventForecastLinks({
  locale,
  concept,
  asOf = forecastSnapshotTime,
}: {
  locale: Locale;
  concept?: string;
  asOf?: number;
}) {
  const events = publishedEventForecasts
    .filter((event) => concept === undefined || event.concept === concept)
    .sort((a, b) => a.peak - b.peak);
  if (!events.length) return null;

  const t = translator(locale);
  const formatDate = new Intl.DateTimeFormat(languages[locale].intl, {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
  const groups = [
    {
      title: t('未来天象'),
      events: events.filter((event) => event.peak >= asOf),
    },
    {
      title: t('往期天象'),
      events: events.filter((event) => event.peak < asOf).reverse(),
    },
  ];

  return (
    <nav
      className="seo-section event-forecast-links"
      aria-labelledby="annual-forecasts-heading"
    >
      <h2 id="annual-forecasts-heading">{t('年度天象预报')}</h2>
      <p className="event-forecast-date">
        {t('预报状态截至 {{date}}（UTC）', { date: formatDate.format(asOf) })}
      </p>
      {groups
        .filter((group) => group.events.length > 0)
        .map((group) => (
          <div key={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {group.events.map((event) => (
                <li key={event.id}>
                  <a href={eventDetailsPath(locale, event.id)}>
                    {t(event.name)}{' '}
                    <time dateTime={event.date}>
                      {formatDate.format(event.peak)}
                    </time>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
    </nav>
  );
}
