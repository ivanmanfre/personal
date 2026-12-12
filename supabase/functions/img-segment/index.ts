// supabase/functions/img-segment/index.ts
// DEPLOY WITH: supabase functions deploy img-segment --no-verify-jwt --project-ref bjbvqvzbzczjbatgmccb
// (browser-called; the platform JWT gate returns 401 without CORS headers → "Failed to send
//  a request to the Edge Function". Auth handled in-function: verified Supabase Auth admin JWT +
//  origin allowlist + per-IP rate limit + SSRF allowlist.)
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { getClientIp } from "../_shared/security.ts";
import {
  adminJson,
  handleAdminPreflightOrOriginCheck,
  requireAdminAuth,
} from "../_shared/adminAuth.ts";

const RATE_PER_MIN = 60; // per-IP; segmentation is cheap, users click a lot

// --- fal slug (verify at fal.ai/models when FAL_KEY exists) ---
const FAL_SEGMENT_MODEL = "fal-ai/sam2/image";

// SSRF guard: only forward images from known-good hosts (no internal URLs).
const ALLOWED_HOST_SUFFIXES = [".supabase.co", ".fal.media", ".fal.run", "drive.google.com", ".googleusercontent.com"];
function assertAllowedUrl(u: string): string | null {
  let parsed: URL;
  try { parsed = new URL(u); } catch { return "image_url is not a valid URL"; }
  if (parsed.protocol !== "https:") return "image_url must be https";
  const host = parsed.hostname.toLowerCase();
  const ok = ALLOWED_HOST_SUFFIXES.some((s) => host === s.replace(/^\./, "") || host.endsWith(s));
  return ok ? null : "image_url host not allowed";
}

Deno.serve(async (req) => {
  const pre = handleAdminPreflightOrOriginCheck(req);
  if (pre) return pre;

  const origin = req.headers.get("origin");
  if (req.method !== "POST") return adminJson({ error: "POST only" }, 405, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return adminJson({ error: "missing supabase env" }, 500, origin);

  const supa = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const auth = await requireAdminAuth(req, supa);
  if (!auth.ok) return adminJson({ error: auth.error }, auth.status, origin);

  const FAL_KEY = Deno.env.get("FAL_KEY");
  if (!FAL_KEY) return adminJson({ error: "FAL_KEY not configured" }, 503, origin);

  let body: { image_url?: string; x?: number; y?: number };
  try { body = await req.json(); } catch { return adminJson({ error: "bad json" }, 400, origin); }
  const { image_url, x, y } = body;
  if (!image_url || typeof x !== "number" || typeof y !== "number") {
    return adminJson({ error: "image_url, x, y required" }, 400, origin);
  }
  const badImg = assertAllowedUrl(image_url);
  if (badImg) return adminJson({ error: badImg }, 400, origin);

  // per-IP rate limit (fixed 60s window) to cap cost-abuse of a paid endpoint
  try {
    const bucket = Math.floor(Date.now() / 60000);
    const { data: allowed } = await supa.rpc("bump_edge_rate", {
      p_bucket: bucket, p_ip: getClientIp(req), p_fn: "img-segment", p_limit: RATE_PER_MIN,
    });
    if (allowed === false) return adminJson({ error: "rate limit exceeded, slow down" }, 429, origin);
  } catch { /* fail-open: never let the limiter break a legit edit */ }

  try {
    const falRes = await fetch(`https://fal.run/${FAL_SEGMENT_MODEL}`, {
      method: "POST",
      headers: { "Authorization": `Key ${FAL_KEY}`, "Content-Type": "application/json" },
      // point-prompt input — confirm schema at fal.ai/models
      body: JSON.stringify({ image_url, prompts: [{ x, y, label: 1 }] }),
    });
    if (!falRes.ok) {
      const t = await falRes.text();
      return adminJson({ error: `fal ${falRes.status}`, detail: t.slice(0, 500) }, 502, origin);
    }
    const out = await falRes.json();
    // --- response parse (verified live against fal-ai/sam2/image: mask is at out.image.url) ---
    const maskUrl: string | undefined =
      out?.image?.url ?? out?.image_url ?? out?.masks?.[0]?.url ?? out?.combined_mask?.url;
    if (!maskUrl) return adminJson({ error: "fal returned no mask", raw: out }, 502, origin);
    const bbox = out?.bbox ?? out?.masks?.[0]?.bbox ?? [x, y, 0, 0];
    return adminJson({ mask_url: maskUrl, bbox, object_class: out?.object_class }, 200, origin);
  } catch (e) {
    return adminJson({ error: String(e) }, 500, origin);
  }
});
