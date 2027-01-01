import { requireAdminSession, jsonHeaders } from "../_shared/admin-auth.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...jsonHeaders(), "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "POST, OPTIONS" } });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: jsonHeaders() });

  const auth = await requireAdminSession(req);
  if (!auth.ok) return auth.response;

  const { error } = await auth.db.from("as_admin_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", auth.sessionId)
    .is("revoked_at", null);

  if (error) return Response.json({ error: "Unable to revoke session" }, { status: 503, headers: jsonHeaders() });
  return Response.json({ success: true }, { headers: jsonHeaders() });
});
