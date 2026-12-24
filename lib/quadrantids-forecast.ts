import { Body, Illumination, Observer, SearchRiseSet } from 'astronomy-engine';

/** The IMO's visual-shower forecast, distinct from the guide's annual averages. */
export const quadrantidsForecast = {
  peak: '2027-01-04T03:25:00Z',
  source: 'https://www.imo.net/files/data/calendar/cal2027.pdf#page=4',
  radiant: { rightAscension: 230, declination: 49 },
  greenwich: {
    latitude: 51.4779,
    longitude: 0,
    height: 46,
    // An observing example around the predicted maximum, before moonrise.
    start: '2027-01-04T02:00:00Z',
    end: '2027-01-04T05:30:00Z',
  },
};

export function quadrantidsMoonConditions() {
  const { peak, greenwich } = quadrantidsForecast;
  const observer = new Observer(
    greenwich.latitude,
    greenwich.longitude,
    greenwich.height,
  );
  const date = new Date(peak);
  return {
    fraction: Illumination(Body.Moon, date).phase_fraction,
    moonrise: SearchRiseSet(Body.Moon, observer, 1, date, 1)?.date ?? null,
  };
}
