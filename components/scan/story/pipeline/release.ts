// Keep links from earlier campaigns on the design their buyers saw, even when
// the mirror rebuilds. Creation time comes from the scan, never the viewer clock.
export const PIPELINE_START = '2026-12-29T02:11:30Z';

export function servesPipeline(
  studio: boolean,
  createdAt: string | undefined,
  view: 'main' | 'team',
  reviewStatus: string,
) {
  return (
    studio &&
    view === 'main' &&
    reviewStatus === 'approved' &&
    !!createdAt &&
    Number.isFinite(Date.parse(createdAt)) &&
    Date.parse(createdAt) >= Date.parse(PIPELINE_START)
  );
}

// A link keeps its edition even when the site or its static shell is regenerated.
export const SEPARATE_CHANNELS_START = '2026-12-29T11:45:00Z';

export function usesSeparateChannels(createdAt?: string) {
  return !!createdAt && Date.parse(createdAt) >= Date.parse(SEPARATE_CHANNELS_START);
}
