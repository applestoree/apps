import { serviceClient, sha256Hex, newSessionToken, jsonHeaders } from "../_shared/admin-auth.ts";

const MAX_BODY_BYTES = 2048;
const SESSION_TTL_SECONDS = 30 * 60;

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders() });
}

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([sha256Hex(a), sha256Hex(b)]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha.charCodeAt(i) ^ hb.charCodeAt(i);
  return diff === 0 && a.length === b.length;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...jsonHeaders(), "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "POST, OPTIONS" } });
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405);
  const declaredLength = Number(req.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_BODY_BYTES) return response({ error: "Invalid request" }, 400);

  let body: unknown;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return response({ error: "Invalid request" }, 400);
    body = JSON.parse(raw);
  } catch {
    return response({ error: "Invalid request" }, 400);
  }
  const pin = body && typeof body === "object" ? (body as Record<string, unknown>).pin : undefined;
  if (typeof pin !== "string" || pin.length < 6 || pin.length > 256) {
    return response({ error: "Invalid credentials" }, 401);
  }

  const configuredPin = Deno.env.get("PIN_LOGIN");
  if (!configuredPin || configuredPin.length < 6) return response({ error: "Admin login unavailable" }, 503);

  const db = serviceClient();
  // The RPC performs an atomic per-source attempt update and cooldown check.
  const source = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const sourceHash = await sha256Hex(source + ":" + configuredPin);
  const { data: limit, error: limitError } = await db.rpc("as_admin_check_login_rate_limit", { p_source_hash: sourceHash });
  if (limitError || !limit || limit.allowed !== true) {
    return response({ error: "Invalid credentials or temporarily unavailable" }, 429);
  }

  const valid = await constantTimeEqual(pin, configuredPin);
  if (!valid) {
    await db.rpc("as_admin_record_login_failure", { p_source_hash: sourceHash });
    return response({ error: "Invalid credentials" }, 401);
  }

  await db.rpc("as_admin_clear_login_failures", { p_source_hash: sourceHash });
  const token = newSessionToken();
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  const { error: insertError } = await db.from("as_admin_sessions").insert({
    token_hash: tokenHash,
    expires_at: expiresAt,
    created_at: new Date().toISOString(),
    last_seen_at: new Date().toISOString(),
  });
  if (insertError) return response({ error: "Unable to create admin session" }, 503);

  return new Response(JSON.stringify({ session_token: token, expires_at: expiresAt }), {
    status: 200,
    headers: { ...jsonHeaders(), "access-control-allow-origin": "*" },
  });
});
