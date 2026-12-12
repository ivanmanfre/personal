// Shared fail-closed admin auth & CORS helpers for dashboard/internal edge functions.
// Verifies a real Supabase Auth user JWT (checking allowed owner email / user ID),
// or a trusted service-role bearer token / INTERNAL_FN_SECRET for cron/server callers.

export const ALLOWED_ADMIN_ORIGINS = new Set<string>([
  "https://ivanmanfredi.com",
  "https://www.ivanmanfredi.com",
  "https://inboundonsteroids.com",
  "https://www.inboundonsteroids.com",
  "http://localhost:5173",
  "http://localhost:3000",
]);

function allowedEmails(): Set<string> {
  const raw = Deno.env.get("ADMIN_EMAILS") || "im@ivanmanfredi.com";
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

function allowedUserIds(): Set<string> {
  const raw = Deno.env.get("ADMIN_USER_IDS") || "";
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function adminCorsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, content-type, apikey, x-client-info, x-internal-secret",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
  if (origin && ALLOWED_ADMIN_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

export function adminJson(
  body: unknown,
  status = 200,
  origin: string | null = null,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: adminCorsHeaders(origin),
  });
}

export function handleAdminPreflightOrOriginCheck(req: Request): Response | null {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && !ALLOWED_ADMIN_ORIGINS.has(origin)) {
      return new Response(null, { status: 403, headers: adminCorsHeaders(null) });
    }
    return new Response(null, { status: 204, headers: adminCorsHeaders(origin) });
  }
  if (origin && !ALLOWED_ADMIN_ORIGINS.has(origin)) {
    return adminJson({ error: "origin_not_allowed" }, 403, null);
  }
  return null;
}

export interface AuthClientLike {
  auth: {
    getUser: (jwt: string) => Promise<{
      data: { user: { id?: string; email?: string | null } | null };
      error: { message?: string } | null;
    }>;
  };
}

export async function requireAdminAuth(
  req: Request,
  sb: AuthClientLike,
): Promise<{ ok: true; actor: string } | { ok: false; status: number; error: string }> {
  // 1. Optional shared internal secret for cron / n8n / backfill callers
  const internalSecret = Deno.env.get("INTERNAL_FN_SECRET") || "";
  const reqInternal = req.headers.get("x-internal-secret") || "";
  if (internalSecret && reqInternal && timingSafeEqual(reqInternal, internalSecret)) {
    return { ok: true, actor: "internal-secret" };
  }

  // 2. Bearer token from Authorization header
  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim() || "";
  if (!token) {
    return { ok: false, status: 401, error: "unauthorized" };
  }

  // 3. Trusted service-role caller (e.g., Supabase cron / pg_net / server job)
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (serviceKey && timingSafeEqual(token, serviceKey)) {
    return { ok: true, actor: "service-role" };
  }

  // 4. Verify Supabase Auth user JWT and assert owner/admin identity
  try {
    const { data, error } = await sb.auth.getUser(token);
    if (error || !data?.user) {
      return { ok: false, status: 401, error: "unauthorized" };
    }
    const email = (data.user.email || "").trim().toLowerCase();
    const userId = (data.user.id || "").trim();
    const emails = allowedEmails();
    const userIds = allowedUserIds();
    const isAllowed =
      (email && emails.has(email)) || (userId && userIds.size > 0 && userIds.has(userId));
    if (!isAllowed) {
      return { ok: false, status: 403, error: "forbidden" };
    }
    return { ok: true, actor: email || userId };
  } catch {
    return { ok: false, status: 503, error: "auth_unavailable" };
  }
}
