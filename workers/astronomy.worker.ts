import { calculateEclipseList, type EclipseQuery } from '../lib/sky-events';
import { calculatePlanetEvents } from '../lib/planet-events';
import { calculateSeasonEvents } from '../lib/season-events';
import { calculateEarthApsides } from '../lib/earth-apsides';
import { calculateSaturnRingCrossings } from '../lib/saturn-ring-crossings';

self.onmessage = (event: MessageEvent<EclipseQuery>) => {
  try {
    self.postMessage({
      result: {
        ...calculateEclipseList(event.data),
        ...(event.data.page
          ? {
              opposition: [],
              transit: [],
              pastTransit: [],
              elongation: [],
              seasons: [],
              apsides: [],
              ringCrossings: [],
            }
          : {
              ...calculatePlanetEvents(event.data),
              seasons: calculateSeasonEvents(event.data.start),
              apsides: calculateEarthApsides(event.data.start),
              ringCrossings: calculateSaturnRingCrossings(event.data.start),
            }),
      },
    });
  } catch (error) {
    self.postMessage({
      error:
        error instanceof Error
          ? error.message
          : '暂时无法计算，请调整日期后重试。',
    });
  }
};
