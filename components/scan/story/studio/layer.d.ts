export interface StudioLayerConfig {
 book: string; navLabel: string; kitLabel: string; noun: string; aNoun: string; company: string; first: string;
 sceneLabel: string; dm: (name: string) => string; reply: string; cut?: string; tiles: string[];
}
/** Starts the studio room, nav, thread and motion; returns a stop function. Strings arrive HTML-escaped. */
export function startStudioLayer(cfg: StudioLayerConfig): () => void;
