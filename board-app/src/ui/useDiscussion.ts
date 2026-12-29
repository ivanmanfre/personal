import { useCallback, useEffect, useState, type RefObject } from 'react';
import { quoteLine, type Draft, type NoteTarget } from '../data/feedback';
import { useLocal } from '../data/store';
import type { Post } from '../data/model';

export type Discussion = ReturnType<typeof useDiscussion>;

export function useDiscussion(id: string, root: RefObject<HTMLDivElement | null>, comments = false) {
  const { feedbackDrafts, model, local, isResolved } = useLocal();
  const visible = !!id && !!model.theme.edition;
  useEffect(() => {
    const view = window.visualViewport;
    const dialog = root.current?.closest<HTMLElement>('[role="dialog"]');
    if (!visible || !view || !dialog) return;
    // Some mobile keyboards resize only the visual viewport. Leave pinch zoom native.
    const fit = () => {
      const inset = view.scale === 1 && view.height < window.innerHeight - 80;
      dialog.toggleAttribute('data-keyboard', inset);
      if (inset) {
        dialog.style.setProperty('--visible-height', view.height + 'px');
        dialog.style.setProperty('--visible-top', view.offsetTop + 'px');
      } else {
        dialog.style.removeProperty('--visible-height');
        dialog.style.removeProperty('--visible-top');
      }
    };
    fit();
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', fit);
    return () => {
      view.removeEventListener('resize', fit);
      view.removeEventListener('scroll', fit);
      dialog.removeAttribute('data-keyboard');
      dialog.style.removeProperty('--visible-height');
      dialog.style.removeProperty('--visible-top');
    };
  }, [visible, root]);
  const [tab, setTab] = useState<'comments' | 'history' | 'details'>('comments');
  const [chat, setChat] = useState(comments);
  const [art, setArt] = useState(false);
  // Keep the toolbar preference between posts, but expand only this post
  // when following a quoted comment or clicking “…more”.
  const [fullPosts, setFullPosts] = useState(false);
  const [phoneWidth, setPhoneWidth] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const feed = { full: fullPosts || expanded, reveal: () => setExpanded(true), art };
  const readAs = (full: boolean) => { setExpanded(false); setFullPosts(full); setArt(false); };
  const resetScroll = () => root.current?.querySelector('.review-preview')?.scrollTo({ top: 0 });
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [focusNote, setFocusNote] = useState<string | null>(null);
  const [line, setLine] = useState<string | null>(null);
  const [, refresh] = useState(0);
  const draft = feedbackDrafts.get(id) || { text: '' };
  const count = [...model.comments, ...local.comments].filter(c => c.ref === id && !c.parent && !isResolved(c)).length;
  const clearFocus = useCallback(() => setFocusNote(null), []);
  const [source, setSource] = useState(id);
  if (source !== id) {
    setExpanded(false); setSource(id); setChat(comments); setArt(false); setTab('comments'); setLine(null); setFocusNote(null); setReplyTo(null);
  }
  const update = (patch: Partial<Draft>) => {
    const next = { text: '', ...feedbackDrafts.get(id), ...patch };
    if (!next.target && !next.request && !next.text) feedbackDrafts.delete(id);
    else feedbackDrafts.set(id, next);
    refresh(n => n + 1);
  };
  const compose = (patch: Partial<Draft> = {}) => {
    // A new note or change request must never be sent as a reply.
    setReplyTo(null);
    update(patch);
    setTab('comments'); setChat(true);
    requestAnimationFrame(() => root.current?.querySelector<HTMLTextAreaElement>('.feedback-dock textarea')?.focus());
  };
  const note = (post: Post, index: number) => {
    setArt(false);
    compose({ target: quoteLine(post.body, index) });
  };
  const target = draft.target;
  const active = line || (target && 'quote' in target ? 'l' + target.index : null);
  const openThread = (noteId: string) => { setReplyTo(null); setChat(true); setTab('comments'); setFocusNote(noteId); };
  const locate = (key: string) => {
    feed.reveal();
    setChat(false); setLine(key); setArt(false);
    requestAnimationFrame(() => {
      const row = root.current?.querySelector<HTMLElement>('[data-anchor="' + key + '"]');
      row?.scrollIntoView({ block: 'center', behavior: 'instant' });
      row?.querySelector<HTMLElement>('.li-marker')?.focus({ preventScroll: true });
    });
  };
  const media = (target: NoteTarget) => {
    setArt(true); resetScroll();
    compose({ target });
  };
  const showMedia = (label: string) => {
    setChat(false); setArt(true);
    requestAnimationFrame(() => {
      const track = root.current?.querySelector<HTMLElement>('[data-testid="slides"] > div');
      const index = label.match(/^On slide (\d+)/);
      if (track && index) track.scrollTo({ left: (+index[1] - 1) * track.clientWidth, behavior: 'instant' });
      const video = root.current?.querySelector('video');
      const at = label.match(/^Video at (\d+):(\d+)/);
      if (video && at) { video.pause(); video.currentTime = +at[1] * 60 + +at[2]; }
      const fitted = root.current?.querySelector('.review-preview[data-art=true]');
      if (fitted) fitted.scrollTo({ top: 0 });
      else root.current?.querySelector('.artwork-note')?.scrollIntoView({block:'start', behavior:'instant'});
    });
  };
  const jumpMedia = () => root.current?.querySelector<HTMLButtonElement>('.artwork-note button')?.click();
  const showLine = (key: string) => {
    root.current?.querySelector<HTMLElement>('[data-anchor="' + key + '"]')?.scrollIntoView({ block: 'nearest' });
  };
  return { id, tab, setTab, art, setArt, feed, phoneWidth, setPhoneWidth, readAs, resetScroll, chat, setChat, draft, count, update, compose, note, media, jumpMedia, showMedia, showLine, active, locate,
    openThread, focusNote, clearFocus, setLine, replyTo, setReplyTo };
}
