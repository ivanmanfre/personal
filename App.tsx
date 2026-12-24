import React, { lazy, Suspense, useEffect, useRef } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import { trackPageview } from './lib/pageviewTracker';

const StorePage = lazy(() => import('./components/StorePage'));
const ProductDetail = lazy(() => import('./components/ProductDetail'));
const AssessmentPage = lazy(() => import('./components/AssessmentPage'));
const AssessmentWelcomePage = lazy(() => import('./components/AssessmentWelcomePage'));
const AssessmentIntakePage = lazy(() => import('./components/AssessmentIntakePage'));
const ConversationalIntake = lazy(() => import('./components/ConversationalIntake'));
const ScorecardPage = lazy(() => import('./components/ScorecardPage'));
const ScorecardResultViewerPage = lazy(() => import('./components/ScorecardResultViewerPage'));
const RoadmapPage = lazy(() => import('./components/RoadmapPage'));
const CaseStudyOwnEngine = lazy(() => import('./components/CaseStudyOwnEngine'));
const PodcastPage = lazy(() => import('./components/PodcastPage'));
const StartPage = lazy(() => import('./components/StartPage'));
const LeadMagnetSystemPage = lazy(() => import('./components/LeadMagnetSystemPage'));
const CallIntelligencePage = lazy(() => import('./components/CallIntelligencePage'));
const ContentSystemPage = lazy(() => import('./components/ContentSystemPage'));
const FractionalPage = lazy(() => import('./components/FractionalPage'));
const WorkPage = lazy(() => import('./components/WorkPage'));
const AuditPage = lazy(() => import('./components/AuditPage'));

// View Transitions API wrapper - smooth cross-fade between routes on supported browsers.
// Falls back to instant navigation on browsers without document.startViewTransition.
function useRouteViewTransition(pathname: string) {
  const prevPath = useRef(pathname);
  useEffect(() => {
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    if (typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(() => {});
    }
  }, [pathname]);
}

// Fires a pageview on initial load and every route change. Tracker itself
// no-ops on /dashboard, /v/, localhost — so this is safe to call everywhere.
function useTrackPageviews(pathname: string) {
  useEffect(() => {
    trackPageview(pathname);
  }, [pathname]);
}

import { useDashboardV2Flag } from './hooks/useDashboardV2Flag';
import { isAuthenticated } from './lib/dashboardAuth';
import { supabase } from './lib/supabase';
const Dashboard = lazy(() => import('./components/dashboard/Dashboard'));
const DashboardV2Demo = lazy(() => import('./components/dashboard-v2/DemoShell'));
const DashboardAuthGate = lazy(() => import('./components/dashboard/DashboardAuth'));

// v2 shares v1's password gate (VITE_DASHBOARD_HASH + localStorage session).
// Without this the v2 branch served the full operator dashboard ungated.
function AuthedDashboardV2() {
  // 'checking' avoids a gate flash while the async session read resolves.
  // Both factors required: remembered password AND a live Supabase session.
  const [state, setState] = React.useState<'checking' | 'gate' | 'ok'>('checking');
  React.useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (alive) setState(isAuthenticated() && data.session ? 'ok' : 'gate');
    });
    return () => { alive = false; };
  }, []);
  if (state === 'checking') return <div className="min-h-screen bg-zinc-950" />;
  if (state === 'gate') return <DashboardAuthGate onSuccess={() => setState('ok')} />;
  return <DashboardV2Demo />;
}
const BlueprintEditor = lazy(() => import('./components/dashboard/BlueprintEditor'));
const PublishedBlueprint = lazy(() => import('./components/PublishedBlueprint'));
const VideoViewer = lazy(() => import('./components/VideoViewer'));
const Walkthrough = lazy(() => import('./components/Walkthrough'));
const ScanReportPage = lazy(() => import('./components/ScanReportPage'));
const SinceScanPage = lazy(() => import('./components/scan/story/studio/SinceScanPage'));
const ScanGradePage = lazy(() => import('./components/ScanGradePage'));
const ClientBoardPage = lazy(() => import('./components/ClientBoardPage'));
const LandingPage = lazy(() => import('./components/LandingPage'));
const LinkedInFeedMockupPreview = lazy(() => import('./components/dev/LinkedInFeedMockupPreview'));
const ScanLabPage = lazy(() => import('./components/dev/ScanLabPage'));
const ScanWalkthroughPreview = import.meta.env.DEV ? lazy(() => import('./components/dev/scan-walkthrough/ScanWalkthroughPreview')) : null;
const StoryReviewDesk = lazy(() => import('./components/scan/story/StoryReviewDesk'));
const ScanReleaseReview = import.meta.env.DEV ? lazy(() => import('./components/scan/story/ReleaseReview')) : null;

function App() {
  const location = useLocation();
  // Blueprint editor is a fullscreen surface, NOT inside dashboard chrome.
  const isBlueprintEditor = /^\/dashboard\/blueprints\/[^/]+$/.test(location.pathname);
  const isPublishedBlueprint = /^\/blueprint\/[^/]+$/.test(location.pathname);
  const isDashboardV2Path = location.pathname.startsWith('/dashboard-v2');
  const v2Enabled = useDashboardV2Flag();
  const isDashboardV1Path = location.pathname.startsWith('/dashboard') && !isBlueprintEditor && !isDashboardV2Path;
  // When the flag is on, /dashboard routes through v2. ?v=1 forces v1.
  const isDashboardV2 = isDashboardV2Path || (isDashboardV1Path && v2Enabled);
  const isDashboard = isDashboardV1Path && !isDashboardV2;
  const isViewer = location.pathname.startsWith('/v/');
  const isWalkthrough = location.pathname.startsWith('/walkthrough');
  // /scan/<slug>/team/ is the partner view of the same report; /scan/<slug>/since/ is the second page.
  const isScanReport = /^\/scan\/[^/]+(\/team|\/since)?\/?$/.test(location.pathname);
  // Client content board — full-screen, token-gated, no site chrome. /client/<slug>/classic is
  // the same board, kept for live slugs whose /client/<slug>/ now serves board-app/.
  const isClientBoard = /^\/client\/[^/]+(\/classic)?\/?$/.test(location.pathname);
  // / and /landing both render LandingPage with full-bleed treatment.
  // /landing kept as alias so existing links don't break.
  const isLanding = location.pathname === '/' || location.pathname.startsWith('/landing');
  // Focused intake/checkout flows — no nav, no footer, no distractions.
  const isIntake =
    location.pathname === '/assessment/intake' ||
    location.pathname === '/assessment/intake-form' ||
    location.pathname === '/fractional/intake';

  useRouteViewTransition(location.pathname);
  useTrackPageviews(location.pathname);

  if (location.pathname === '/scan-review' || (import.meta.env.DEV && location.pathname === '/dev/scan-review')) {
    return <Suspense fallback={<div>Loading scan review…</div>}><StoryReviewDesk/></Suspense>;
  }

  if (import.meta.env.DEV && location.pathname === '/dev/scan-release' && ScanReleaseReview) {
    return <Suspense fallback={<div>Loading scan review…</div>}><ScanReleaseReview/></Suspense>;
  }

  if (import.meta.env.DEV && location.pathname === '/dev/scan-walkthrough' && ScanWalkthroughPreview) {
    return <Suspense fallback={<div style={{ background: '#fff', minHeight: '100vh' }} />}><ScanWalkthroughPreview /></Suspense>;
  }

  // DEV-ONLY scan-design tournament harness — chrome-free like the real /scan/:slug.
  if (location.pathname.startsWith('/dev/scan-lab')) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-paper" />}>
        <Routes>
          <Route path="/dev/scan-lab" element={<ScanLabPage />} />
        </Routes>
      </Suspense>
    );
  }

  // Public video viewer - full-screen, no nav/footer
  if (isViewer) {
    return (
      <Suspense fallback={
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
        </div>
      }>
        <Routes>
          <Route path="/v/:token" element={<VideoViewer />} />
        </Routes>
      </Suspense>
    );
  }

  // Blueprint editor — fullscreen, no nav/footer, no dashboard chrome
  if (isBlueprintEditor) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-paper" />}>
        <Routes>
          <Route path="/dashboard/blueprints/:sessionId" element={<BlueprintEditor />} />
        </Routes>
      </Suspense>
    );
  }

  // Public Blueprint share page — buyer-facing, anon read by token
  if (isPublishedBlueprint) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-paper" />}>
        <Routes>
          <Route path="/blueprint/:token" element={<PublishedBlueprint />} />
        </Routes>
      </Suspense>
    );
  }

  // Recording-only walkthrough deck — full-bleed, no nav/footer
  if (isWalkthrough) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-paper" />}>
        <Routes>
          <Route path="/walkthrough" element={<Walkthrough />} />
        </Routes>
      </Suspense>
    );
  }

  if (isClientBoard) {
    return (
      <Suspense fallback={<div className="min-h-screen" style={{ background: '#f6f7f9' }} />}>
        <Routes>
          <Route path="/client/:slug" element={<ClientBoardPage />} />
          <Route path="/client/:slug/*" element={<ClientBoardPage />} />
        </Routes>
      </Suspense>
    );
  }

  // Scan report — full-screen, no nav/footer (standalone report page)
  if (isScanReport) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-paper" />}>
        <Routes>
          {/* Interactive Hook Grader instrument. Static segment outranks :slug in v7 route
              ranking. Not prerendered (SPA 404 fallback serves it) — do NOT add to prerender
              ROUTES; the scan OG-title wait would flag it. */}
          <Route path="/scan/grade" element={<ScanGradePage />} />
          <Route path="/scan/grade/*" element={<ScanGradePage />} />
          <Route path="/scan/:slug" element={<ScanReportPage />} />
          {/* Second page (what changed since the scan). Its own page: it never records a scan open. */}
          <Route path="/scan/:slug/since" element={<SinceScanPage />} />
          {/* GitHub Pages serves the prerendered scan at a trailing-slash URL (and 301s the
              bare URL to it), so the router must match the trailing slash too — without this,
              hydration finds no route and falls through to the marketing home. */}
          <Route path="/scan/:slug/*" element={<ScanReportPage />} />
        </Routes>
      </Suspense>
    );
  }

  // Landing page is the homepage — full-bleed, no nav/footer.
  // Both / and /landing render LandingPage; /landing kept as alias.
  if (isLanding) {
    return (
      <>
        {/* Hash links from the pre-call emails (/#film) need the scroll handler here
            too — this branch returns before the main tree's ScrollToTop mounts. */}
        <ScrollToTop />
        <Suspense fallback={<div className="min-h-screen bg-paper" />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/landing" element={<LandingPage />} />
          </Routes>
        </Suspense>
      </>
    );
  }

  if (isDashboardV2) {
    return (
      <Suspense fallback={
        <div style={{ minHeight: '100vh', background: '#111114', color: '#a3a3aa', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter, system-ui, sans-serif' }}>
          Loading dashboard v2…
        </div>
      }>
        <AuthedDashboardV2 />
      </Suspense>
    );
  }

  if (isDashboard) {
    return (
      <Suspense fallback={
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-emerald-500/25 animate-pulse">
              IS
            </div>
            <div className="w-32 h-1 bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500/60 rounded-full animate-loading-bar" />
            </div>
          </div>
        </div>
      }>
        <Dashboard />
      </Suspense>
    );
  }

  return (
    <div className="relative bg-paper text-black min-h-screen font-sans selection:bg-accent selection:text-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-paper focus:text-black focus:border focus:border-[var(--color-hairline)] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">Skip to content</a>
      <ScrollToTop />
      {!isIntake && <Navbar />}

      <main id="main" className="relative z-10 flex flex-col overflow-hidden">
        <Suspense fallback={<div className="min-h-screen bg-paper" />}>
          <Routes>
            <Route path="/diagnostic" element={<Navigate to="/start" replace />} />
            <Route path="/assessment" element={<AssessmentPage />} />
            <Route path="/assessment/welcome" element={<AssessmentWelcomePage />} />
            <Route path="/assessment/intake" element={<ConversationalIntake />} />
            <Route path="/assessment/intake-form" element={<AssessmentIntakePage />} />
            <Route path="/fractional/intake" element={<ConversationalIntake />} />
            <Route path="/lead-magnet-system" element={<LeadMagnetSystemPage />} />
            <Route path="/content-system" element={<ContentSystemPage />} />
            <Route path="/fractional" element={<FractionalPage />} />
            <Route path="/call-intelligence" element={<CallIntelligencePage />} />
            <Route path="/work" element={<WorkPage />} />
            <Route path="/start" element={<StartPage />} />
            <Route path="/scorecard" element={<ScorecardPage />} />
            <Route path="/scorecard/result/:id" element={<ScorecardResultViewerPage />} />
            <Route path="/scorecard/roadmap/:slug" element={<RoadmapPage />} />
            <Route path="/audit" element={<AuditPage />} />
            <Route path="/case-studies/own-content-engine" element={<CaseStudyOwnEngine />} />
            <Route path="/podcast" element={<PodcastPage />} />
            <Route path="/store" element={<StorePage />} />
            <Route path="/store/:slug" element={<ProductDetail />} />
            <Route path="/dev/linkedin-feed" element={<LinkedInFeedMockupPreview />} />
          </Routes>
        </Suspense>
      </main>

      {!isIntake && <Footer />}
    </div>
  );
}

export default App;
