import { Observer, SearchLocalSolarEclipse } from 'astronomy-engine';
import { observerOffset } from './observer-time';
import type { SkyLocation } from './sky-events';

export const solarEclipse2027 = {
  id: 'total-solar-eclipse-2027-08-02',
  name: '日全食',
  concept: 'solar-eclipse',
  date: '2027-08-02',
  // NASA/GSFC's greatest eclipse in Universal Time, not its dynamical time.
  peak: Date.parse('2027-08-02T10:06:38Z'),
  centralDurationSeconds: 383,
};

export const solarEclipse2027Sites = [
  {
    id: 'ceuta',
    name: '休达（西班牙）',
    location: {
      latitude: 35.8894,
      longitude: -5.3213,
      height: 0,
      utcOffset: 2,
      timeZone: 'Europe/Madrid',
    },
  },
  {
    id: 'madrid',
    name: '马德里（西班牙）',
    location: {
      latitude: 40.4168,
      longitude: -3.7038,
      height: 0,
      utcOffset: 2,
      timeZone: 'Europe/Madrid',
    },
  },
  {
    id: 'luxor',
    name: '卢克索（埃及）',
    location: {
      latitude: 25.6872,
      longitude: 32.6396,
      height: 0,
      utcOffset: 3,
      timeZone: 'Africa/Cairo',
    },
  },
] as const satisfies readonly {
  id: string;
  name: string;
  location: SkyLocation;
}[];

export type SolarEclipse2027Site = (typeof solarEclipse2027Sites)[number];

export function solarEclipse2027Circumstances(site: SolarEclipse2027Site) {
  const { latitude, longitude, height } = site.location;
  return SearchLocalSolarEclipse(
    new Date(solarEclipse2027.date),
    new Observer(latitude, longitude, height),
  );
}

export function solarEclipse2027SiteLocation(
  site: SolarEclipse2027Site,
): SkyLocation {
  return {
    ...site.location,
    utcOffset: observerOffset(solarEclipse2027.peak, site.location),
  };
}
