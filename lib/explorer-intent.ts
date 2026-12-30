import { solarEclipse2027Sites } from './solar-eclipse-2027';
import type { PlannerTab } from './planet-events';

export function plannerIntent(search: string): PlannerTab | null {
  const values = new URLSearchParams(search).getAll('planner');
  const tabs: PlannerTab[] = [
    'solar',
    'lunar',
    'opposition',
    'transit',
    'elongation',
    'conjunction',
  ];
  return values.length === 1 && tabs.includes(values[0] as PlannerTab)
    ? (values[0] as PlannerTab)
    : null;
}

export function solarEclipseSiteIntent(search: string) {
  if (plannerIntent(search) !== 'solar') return undefined;
  const sites = new URLSearchParams(search).getAll('eclipse-site');
  return sites.length === 1
    ? solarEclipse2027Sites.find((site) => site.id === sites[0])
    : undefined;
}

export function withoutPlannerIntent(search: string) {
  const params = new URLSearchParams(search);
  if (plannerIntent(search) === 'solar') params.delete('eclipse-site');
  params.delete('planner');
  const remaining = params.toString();
  return remaining ? `?${remaining}` : '';
}
