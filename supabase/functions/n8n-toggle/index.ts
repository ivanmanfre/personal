// Dashboard pause/resume control for n8n workflows.
// POST { workflowId, action: 'pause' | 'resume' } -> { ok, active }
// Auth: verified Supabase Auth admin JWT (via sb.auth.getUser) or trusted service-role/internal secret.
// Secrets read from app_secrets table (service_role bypasses RLS).

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  adminJson,
  handleAdminPreflightOrOriginCheck,
  requireAdminAuth,
} from "../_shared/adminAuth.ts";

const N8N_HOST = "https://n8n.ivanmanfredi.com";
const ID_RE = /^[A-Za-z0-9]{10,30}$/;

Deno.serve(async (req) => {
  const pre = handleAdminPreflightOrOriginCheck(req);
  if (pre) return pre;

  const origin = req.headers.get("origin");
  if (req.method !== "POST") return adminJson({ error: "method not allowed" }, 405, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    return adminJson({ error: "server misconfigured: missing supabase env" }, 500, origin);
  }

  const sb = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  const auth = await requireAdminAuth(req, sb);
  if (!auth.ok) {
    return adminJson({ error: auth.error }, auth.status, origin);
  }

  // Load n8n_api_key from app_secrets.
  const { data: secretRow, error: secretsErr } = await sb
    .from("app_secrets")
    .select("value")
    .eq("key", "n8n_api_key")
    .maybeSingle();
  if (secretsErr || !secretRow?.value) {
    return adminJson(
      { error: "server misconfigured: missing n8n_api_key", detail: secretsErr?.message },
      500,
      origin,
    );
  }

  let body: { workflowId?: string; action?: string };
  try {
    body = await req.json();
  } catch {
    return adminJson({ error: "invalid json" }, 400, origin);
  }
  const { workflowId, action } = body;
  if (!workflowId || !ID_RE.test(workflowId)) return adminJson({ error: "invalid workflowId" }, 400, origin);
  if (action !== "pause" && action !== "resume") {
    return adminJson({ error: "action must be pause or resume" }, 400, origin);
  }

  const n8nPath = action === "pause"
    ? `/api/v1/workflows/${workflowId}/deactivate`
    : `/api/v1/workflows/${workflowId}/activate`;

  const n8nRes = await fetch(`${N8N_HOST}${n8nPath}`, {
    method: "POST",
    headers: { "X-N8N-API-KEY": secretRow.value, "Content-Type": "application/json" },
  });
  if (!n8nRes.ok) {
    const txt = await n8nRes.text();
    return adminJson({ error: `n8n api ${n8nRes.status}`, detail: txt.slice(0, 300) }, 502, origin);
  }
  const n8nBody = await n8nRes.json();

  // Mirror state in dashboard_workflow_stats so the UI updates immediately
  // (the periodic sync workflow is independent — this avoids stale UI between syncs).
  const isPause = action === "pause";
  const { error: updateErr } = await sb
    .from("dashboard_workflow_stats")
    .update({
      is_active: !isPause,
      manually_paused: isPause,
      updated_at: new Date().toISOString(),
    })
    .eq("workflow_id", workflowId);
  if (updateErr) console.error("dashboard mirror update failed", updateErr);

  return adminJson({ ok: true, active: n8nBody.active, manually_paused: isPause }, 200, origin);
});
