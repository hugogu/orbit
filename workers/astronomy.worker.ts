import { calculateEclipseList, type EclipseQuery } from '../lib/sky-events';
import { calculatePlanetEvents } from '../lib/planet-events';
import { calculateSeasonEvents } from '../lib/season-events';
self.onmessage = (event: MessageEvent<EclipseQuery>) => {
  try {
    self.postMessage({
      result: {
        ...calculateEclipseList(event.data),
        ...(event.data.page
          ? { opposition: [], transit: [], pastTransit: [], seasons: [] }
          : { ...calculatePlanetEvents(event.data), seasons: calculateSeasonEvents(event.data.start) }),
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
