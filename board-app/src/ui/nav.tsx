import { createContext, useContext } from 'react';
import type { Model } from '../data/model';

export type View = 'home' | 'posts' | 'content' | 'outreach' | 'activity' | 'team';
export type PostsView = 'board' | 'calendar' | 'published';
export type PeopleKind = 'booked' | 'positive' | 'replied' | 'reached';

export type Nav = {
  model: Model;
  view: View;
  go: (v: View, as?: PostsView) => void;
  openFocus: (postId?: string, subset?: string[]) => void;
  openPost: (postId: string, edit?: boolean, comments?: boolean) => void;
  openPeople: (k: PeopleKind) => void;
};

export const NavCtx = createContext<Nav | null>(null);
export function useNav() {
  const c = useContext(NavCtx);
  if (!c) throw new Error('NavCtx missing');
  return c;
}
