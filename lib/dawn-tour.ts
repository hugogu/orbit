export const dawnTour = [
  {
    id: 'vesta',
    period: '2011–2012',
    fact: '黎明号从 2011 年至 2012 年绕灶神星运行，随后前往谷神星。',
  },
  {
    id: 'ceres',
    period: '2015',
    fact: '黎明号于 2015 年进入谷神星轨道，此前已绕灶神星运行。',
  },
] as const;

export function dawnTourStep(id: string | null): number {
  return dawnTour.findIndex((stage) => stage.id === id);
}
