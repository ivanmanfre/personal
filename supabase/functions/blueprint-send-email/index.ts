// Send a (possibly Ivan-edited) buyer email for a published Blueprint via Resend.
// Two-step on purpose: blueprint-publish returns a DRAFT, Ivan reviews/edits, this sends.
// Auth: verified Supabase Auth admin JWT (or service-role / INTERNAL_FN_SECRET)
// plus strict Origin allowlist.

// deno-lint-ignore-file no-explicit-any
import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  adminJson,
  handleAdminPreflightOrOriginCheck,
  requireAdminAuth,
} from "../_shared/adminAuth.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

async function getVaultSecret(name: string): Promise<string | null> {
  const { data, error } = await supabase.rpc("get_vault_secret", { p_name: name });
  if (error || !data) return null;
  return data as string;
}

Deno.serve(async (req) => {
  const pre = handleAdminPreflightOrOriginCheck(req);
  if (pre) return pre;

  const origin = req.headers.get("origin");
  if (req.method !== "POST") return adminJson({ error: "method_not_allowed" }, 405, origin);

  const auth = await requireAdminAuth(req, supabase);
  if (!auth.ok) return adminJson({ error: auth.error }, auth.status, origin);

  let body: any;
  try { body = await req.json(); } catch { return adminJson({ error: "invalid_json" }, 400, origin); }

  const blueprintId = String(body.blueprint_id || "").trim();
  const to = String(body.to || "").trim();
  const subject = String(body.subject || "").trim();
  const text = String(body.text || "").trim();
  const html = String(body.html || "").trim();
  if (!blueprintId || !to || !subject || (!text && !html)) {
    return adminJson({ error: "missing_fields" }, 400, origin);
  }

  // Validate the blueprint is actually published before allowing send.
  const { data: bp } = await supabase
    .from("blueprints")
    .select("id, status, share_token, kind")
    .eq("id", blueprintId)
    .maybeSingle();
  if (!bp) return adminJson({ error: "blueprint_not_found" }, 404, origin);
  if (bp.status !== "published" || !bp.share_token) {
    return adminJson({ error: "not_published_yet" }, 400, origin);
  }

  const apiKey = await getVaultSecret("RESEND_API_KEY_ASSESSMENT");
  const from = (await getVaultSecret("RESEND_FROM")) ?? "Iván Manfredi <hello@ivanmanfredi.com>";
  if (!apiKey) return adminJson({ error: "resend_key_missing" }, 500, origin);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text,
        html,
        tags: [{ name: "type", value: "blueprint_buyer_send" }],
      }),
    });
    if (!res.ok) {
      const t = await res.text();
      return adminJson({ error: "resend_failed", status: res.status, detail: t.slice(0, 300) }, 502, origin);
    }
  } catch (e) {
    return adminJson({ error: "resend_exception", detail: e instanceof Error ? e.message : String(e) }, 502, origin);
  }

  await supabase
    .from("blueprints")
    .update({ email_sent_at: new Date().toISOString(), email_sent_to: to })
    .eq("id", blueprintId);

  return adminJson({ ok: true, sent_to: to }, 200, origin);
});
