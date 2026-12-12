import {describe, it, expect, vi} from 'vitest';
import ready from '../components/dev/scanlab/since-ready.json';

vi.mock('../lib/supabase', () => ({supabase: {rpc: vi.fn()}}));
import {parseSecondResource} from './useSecondResource';
// The asset is invented (dev/scanlab/since-ready.json).

describe('parseSecondResource', () => {
 it('accepts the asset for its own slug, bare or in a one-row array', () => {
  expect(parseSecondResource(ready, 'pat-prospect-9z')?.counts.total_new).toBe(9);
  expect(parseSecondResource([ready], 'pat-prospect-9z')?.slug).toBe('pat-prospect-9z');
 });
 it('treats null, another slug, another version and a broken shape as no page', () => {
  expect(parseSecondResource(null, 'pat-prospect-9z')).toBeNull();
  expect(parseSecondResource(ready, 'someone-else')).toBeNull();
  expect(parseSecondResource({...ready, version: 'second_resource_v2'}, 'pat-prospect-9z')).toBeNull();
  expect(parseSecondResource({...ready, own: {posts: [], people: null}}, 'pat-prospect-9z')).toBeNull();
  expect(parseSecondResource('nope', 'pat-prospect-9z')).toBeNull();
 });
});
