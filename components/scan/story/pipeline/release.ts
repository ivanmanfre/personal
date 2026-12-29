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

/** Opt in with a fixed UTC cutover only after approval. Missing and invalid
 * cutovers leave existing and future campaigns on their established layout. */
export function usesIllustratedPosts(createdAt?: string, from: string | undefined = import.meta.env?.VITE_SCAN_ILLUSTRATED_FROM) {
  return (
    !!createdAt &&
    !!from &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(from) &&
    usesSeparateChannels(from) &&
    Date.parse(createdAt) >= Date.parse(from)
  );
}
