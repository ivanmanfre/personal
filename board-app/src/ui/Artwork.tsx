import { useState, type CSSProperties } from 'react';
import { Plus } from 'lucide-react';
import { mediaPoint, pointOnMedia, readFeedback, type NoteTarget } from '../data/feedback';
import { useLocal } from '../data/store';

export type Annotation = {
  postId: string;
  comment: (target: NoteTarget) => void;
  open?: (noteId: string) => void;
};

// The image itself defines the coordinate space. Both the fitted view and the full
// preview keep the same aspect ratio, even for mixed portrait and landscape slides.
export function Artwork({ src, alt, label, annotation, lazy }: {
  src: string; alt: string; label: string; annotation: Annotation; lazy?: boolean;
}) {
  const { model, local, feedbackDrafts, isResolved } = useLocal();
  const [aspect, setAspect] = useState(0.8);
  const draft = feedbackDrafts.get(annotation.postId)?.target;
  const pending = mediaPoint(draft && 'media' in draft ? draft.media : undefined);
  const pins = [...model.comments, ...local.comments].flatMap(c => {
    if (c.ref !== annotation.postId || c.parent || isResolved(c) || c.id.startsWith('tmp-')) return [];
    const point = mediaPoint(readFeedback(c.text).media);
    return point?.label === label ? [{ ...point, id: c.id }] : [];
  });
  return <div className="pin-canvas" style={{ '--image-ratio': aspect } as CSSProperties} onPointerDown={e => e.stopPropagation()}>
    <button className="pin-target" type="button" aria-label={'Pin a comment ' + label.toLowerCase()} onClick={e => {
      const box = e.currentTarget.getBoundingClientRect();
      const x = e.detail ? (e.clientX - box.left) / box.width : .5;
      const y = e.detail ? (e.clientY - box.top) / box.height : .5;
      annotation.comment({ media: pointOnMedia(label, x, y) });
    }}>
      <img src={src} alt={alt} loading={lazy ? 'lazy' : 'eager'} draggable={false}
        onLoad={e => setAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}/>
    </button>
    {pins.map((p, i) => <button key={p.id} className="art-pin" data-testid="art-pin" type="button"
      aria-label={'Open pinned comment ' + (i + 1)} style={{ left: p.x + '%', top: p.y + '%' }}
      onClick={() => annotation.open?.(p.id)}>{i + 1}</button>)}
    {pending?.label === label && <span className="art-pin draft-pin" aria-hidden style={{ left: pending.x + '%', top: pending.y + '%' }}><Plus size={17}/></span>}
  </div>;
}
