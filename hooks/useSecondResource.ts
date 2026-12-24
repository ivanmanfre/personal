// hooks/useSecondResource.ts
import {useEffect, useState} from 'react';
import {supabase} from '../lib/supabase';
import type {SecondResource} from '../components/scan/story/studio/SinceScan';

/** The asset must look like second_resource_v1 for this slug; anything else is treated as "no page". */
export function parseSecondResource(data: unknown, slug: string): SecondResource | null {
 const a = (Array.isArray(data) ? data[0] : data) as Partial<SecondResource> | null | undefined;
 if (!a || typeof a !== 'object' || a.version !== 'second_resource_v1' || a.slug !== slug) return null;
 if (!a.own || !a.market || !a.counts || !a.read || !a.scan || !a.prospect) return null;
 if (!Array.isArray(a.own.people) || !Array.isArray(a.market.people)) return null;
 return a as SecondResource;
}

/** Loads the second page's asset through the public RPC. It never records an open. */
export function useSecondResource(slug: string | null) {
 const [state, setState] = useState<{slug: string | null; asset: SecondResource | null; done: boolean}>({slug: null, asset: null, done: false});
 useEffect(() => {
  if (!slug) { setState({slug: null, asset: null, done: true}); return; }
  let cancelled = false;
  supabase.rpc('ivan_second_resource_public', {p_slug: slug}).then(({data, error}) => {
   if (!cancelled) setState({slug, asset: error ? null : parseSecondResource(data, slug), done: true});
  }, () => { if (!cancelled) setState({slug, asset: null, done: true}); });
  return () => { cancelled = true; };
 }, [slug]);
 const fresh = state.slug === slug && state.done;
 return {asset: fresh ? state.asset : null, loading: !fresh};
}
