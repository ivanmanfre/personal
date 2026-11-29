import { describe, it, expect, vi } from 'vitest';
vi.mock('../lib/supabase', () => ({ supabase: {} }));
import { scheduleClipGuarded, guardedClipUpdate, StaleClipError } from './useCallClips';

function fakeClient(rows: Array<{ id: string; status: string }>, calls: any[]) {
  return {
    from: (_t: string) => {
      const filters: Record<string, unknown> = {};
      let patch: any = null;
      const q: any = {
        update: (p: any) => { patch = p; return q; },
        eq: (k: string, v: unknown) => { filters[k] = v; return q; },
        select: async () => {
          calls.push({ patch, filters });
          const hit = rows.filter(r => r.id === filters.id && r.status === filters.status);
          hit.forEach(r => { r.status = patch.status; });
          return { data: hit.map(r => ({ id: r.id })), error: null };
        },
      };
      return q;
    },
  };
}

describe('scheduleClipGuarded', () => {
  it('schedules a ready clip and matches on the seen status', async () => {
    const rows = [{ id: 'c1', status: 'ready' }];
    const calls: any[] = [];
    await scheduleClipGuarded(fakeClient(rows, calls), 'c1', 'ready', { scheduled_at: 'x' });
    expect(rows[0].status).toBe('scheduled');
    expect(calls[0].filters).toEqual({ id: 'c1', status: 'ready' });
  });

  it('retries a publish_error clip', async () => {
    const rows = [{ id: 'c1', status: 'publish_error' }];
    await scheduleClipGuarded(fakeClient(rows, []), 'c1', 'publish_error', {});
    expect(rows[0].status).toBe('scheduled');
  });

  it('refuses a clip the publisher already claimed', async () => {
    const rows = [{ id: 'c1', status: 'posting' }];
    await expect(scheduleClipGuarded(fakeClient(rows, []), 'c1', 'ready', {})).rejects.toBeInstanceOf(StaleClipError);
    expect(rows[0].status).toBe('posting');
  });
});

describe('guardedClipUpdate', () => {
  it('refuses to approve a clip that is no longer pending', async () => {
    const rows = [{ id: 'c1', status: 'posted' }];
    await expect(guardedClipUpdate(fakeClient(rows, []), 'c1', 'pending', { status: 'approved' })).rejects.toBeInstanceOf(StaleClipError);
    expect(rows[0].status).toBe('posted');
  });
});

describe('render retry', () => {
  it('allows a retry from render_error', async () => {
    const rows = [{ id: 'c1', status: 'render_error' }];
    await guardedClipUpdate(fakeClient(rows, []), 'c1', 'render_error', { status: 'approved' });
    expect(rows[0].status).toBe('approved');
  });
  it('refuses a stale retry against a posted clip', async () => {
    const rows = [{ id: 'c1', status: 'posted' }];
    await expect(guardedClipUpdate(fakeClient(rows, []), 'c1', 'render_error', { status: 'approved' })).rejects.toBeInstanceOf(StaleClipError);
  });
});
