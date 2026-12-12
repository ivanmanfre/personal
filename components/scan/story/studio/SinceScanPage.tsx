import React from 'react';
import {Link, useParams} from 'react-router-dom';
import {AlertCircle, ArrowLeft} from 'lucide-react';
import {useMetadata} from '../../../../hooks/useMetadata';
import {useSecondResource} from '../../../../hooks/useSecondResource';
import {SinceScan} from './SinceScan';

/** /scan/:slug/since: the second page. It loads its asset from the public RPC and never records an open. */
export default function SinceScanPage() {
 const {slug} = useParams<{slug: string}>();
 const {asset, loading} = useSecondResource(slug ?? null);
 const ready = asset?.status === 'ready' ? asset : null;
 useMetadata({
  title: ready ? `${ready.prospect.first_name || ready.prospect.name}, ${ready.counts.total_new === 1 ? '1 new buyer' : `${ready.counts.total_new} new buyers`} since your scan` : 'Report not available',
  description: ready ? `What changed since your scan for ${ready.prospect.company || ready.prospect.name}.` : 'This report is not available.',
  canonical: `https://inboundonsteroids.com/scan/${slug ?? ''}/since/`,
  noindex: true,
 });
 if (loading) return <div className="min-h-screen bg-paper" aria-busy="true"/>;
 if (!ready) {
  return <div className="min-h-screen bg-paper flex items-center justify-center">
   <div className="text-center max-w-sm px-6">
    <AlertCircle className="w-12 h-12 text-ink-mute mx-auto mb-4"/>
    <h1 style={{fontSize: '32px', color: '#131210'}} className="mb-2">Report not available</h1>
    <p className="mb-6">This scan report isn't ready yet, or the link may be incorrect.</p>
    <Link to="/audit" className="inline-flex items-center gap-2 hover:underline"><ArrowLeft className="w-4 h-4"/> Run a new scan</Link>
   </div>
  </div>;
 }
 return <SinceScan asset={ready}/>;
}
