export function parseObserverLocationDraft(
  draft: string,
  range: { min: number; max: number },
): number | undefined {
  const text = draft.trim();
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) return undefined;

  const value = Number(text);
  return Number.isFinite(value) && value >= range.min && value <= range.max
    ? value
    : undefined;
}

export function parseObserverLocationDrafts(drafts: {
  latitude: string;
  longitude: string;
  height: string;
  utcOffset: string;
}) {
  const latitude = parseObserverLocationDraft(drafts.latitude, {
    min: -90,
    max: 90,
  });
  const longitude = parseObserverLocationDraft(drafts.longitude, {
    min: -180,
    max: 180,
  });
  const height = parseObserverLocationDraft(drafts.height, {
    min: -500,
    max: 10000,
  });
  const utcOffset = parseObserverLocationDraft(drafts.utcOffset, {
    min: -12,
    max: 14,
  });
  if (
    latitude === undefined ||
    longitude === undefined ||
    height === undefined ||
    utcOffset === undefined
  )
    return undefined;
  return { latitude, longitude, height, utcOffset };
}
