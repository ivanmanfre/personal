import { ArrowLeft, BookOpen, Image, MessageCircle, Monitor, Play, Smartphone } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import type { Post } from '../data/model';
import { formatOf } from '../data/overview';
import { motion } from 'framer-motion';
import { SPRING } from './kit';
import type { Discussion } from './useDiscussion';

export function PreviewToolbar({ post, d, phone, editing, children }: {
  post: Post; d: Discussion; phone: boolean; editing: boolean; children?: ReactNode;
}) {
  const { feed: { full }, phoneWidth } = d;
  const readAs = (all: boolean) => { d.readAs(all); d.resetScroll(); };
  const format = formatOf(post);
  return <div className="preview-tools">
    {editing || d.art ? <span>{editing ? 'Edit post' : post.format}</span> :
      <div className="preview-mode" role="group" aria-label="LinkedIn preview">
        <button aria-pressed={!full} onClick={() => readAs(false)} aria-label="Feed preview">
          <span className="network-mark" aria-hidden>in</span><span>Feed<span className="mode-long"> preview</span></span>
        </button>
        <button aria-pressed={full} onClick={() => readAs(true)} title="Keep the full text open across posts">Full post</button>
      </div>}
    {!phone && !editing && !d.art && <button onClick={() => { d.setPhoneWidth(!phoneWidth); d.resetScroll(); }}
      data-testid="preview-width" title={phoneWidth ? 'Show at desktop width' : 'Show at phone width'}>
      {phoneWidth ? <><Monitor size={15}/> Desktop</> : <><Smartphone size={15}/> Phone</>}
    </button>}
    {(post.image || post.videoUrl) && !editing && <button onClick={() => { d.setArt(!d.art); d.resetScroll(); }}>
      {d.art ? <ArrowLeft size={14}/> : post.videoUrl ? <Play size={14}/> : <Image size={14}/>}
      {d.art ? 'Back to post' : format === 'Video' ? 'Watch video' : format === 'Carousel' ? 'View slides' : 'View image'}
    </button>}
    {children}
  </div>;
}

export function DiscussionTabs({ d, details = false }: { d: Discussion; details?: boolean }) {
  const id = useId();
  const selected = d.chat ? d.tab : 'preview';
  const marker = (key: string) => key === selected &&
    <motion.span aria-hidden className="switch-marker" layoutId={id} transition={SPRING}/>;
  const open = (tab: Discussion['tab']) => { d.setChat(true); d.setTab(tab); };
  return <div className="discussion-switch" role="group" aria-label="Post view">
    <button aria-pressed={!d.chat} onClick={() => d.setChat(false)}>{marker('preview')}<BookOpen size={16}/> Preview</button>
    <button aria-pressed={d.chat && d.tab === 'comments'} onClick={() => open('comments')}>
      {marker('comments')}<MessageCircle size={16}/> Comments{d.count > 0 && <b>{d.count}</b>}
    </button>
    <button aria-pressed={d.chat && d.tab === 'history'} onClick={() => open('history')}>{marker('history')}History</button>
    {details && <button aria-pressed={d.chat && d.tab === 'details'} onClick={() => open('details')}>{marker('details')}About</button>}
  </div>;
}

export function NoteArt() {
  return <svg className="note-art" viewBox="0 0 156 100" fill="none" aria-hidden="true">
    <path d="M8 75C21 56 39 96 17 89 0 83 59 68 80 79S140 87 148 64" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="4 6" opacity=".5"/>
    <g transform="rotate(-9 67 52)">
      <rect x="32" y="18" width="78" height="65" rx="9" fill="currentColor"/>
      <rect x="28" y="14" width="78" height="65" rx="9" fill="var(--paper)" stroke="currentColor" strokeWidth="2.5"/>
      <rect x="39" y="39" width="56" height="10" fill="var(--nav-fill)" rx="2"/>
      <path d="M42 29H80M42 44H91M42 55H89M42 65H69" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
    </g>
    <g transform="rotate(9 110 40)">
      <path d="M83 25q0-10 10-10h36q10 0 10 10v19q0 10-10 10h-18L99 64V54h-6q-10 0-10-10Z" stroke="var(--paper)" strokeWidth="3" fill="var(--accent)"/>
      <path d="M98 35h.1m12.9 0h.1m12.9 0h.1" stroke="var(--paper)" strokeWidth="6" strokeLinecap="round"/>
    </g>
    <path d="m13 30-7-3m12-5-6-7m15 2-1-9" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round"/>
  </svg>;
}
