import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://michael645358.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}
function envKey(jsonName: string, legacyName: string) {
  const legacy = Deno.env.get(legacyName);
  if (legacy) return legacy;
  try { return JSON.parse(Deno.env.get(jsonName) || "{}").default || null; }
  catch { return null; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json(401, { error: "A signed-in administrator is required." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = envKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
  const secretKey = envKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
  const webpushrKey = Deno.env.get("WEBPUSHR_API_KEY");
  const webpushrAuthToken = Deno.env.get("WEBPUSHR_AUTH_TOKEN");
  if (!supabaseUrl || !publishableKey || !secretKey || !webpushrKey || !webpushrAuthToken) {
    return json(500, { error: "Server configuration is incomplete. Check Edge Function secrets." });
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); }
  catch { return json(400, { error: "Request body must be valid JSON." }); }

  const targetAuthId = String(body.target_auth_id || "");
  const title = String(body.title || "").trim();
  const message = String(body.message || "").trim();
  const targetUrl = String(body.target_url || "https://michael645358.github.io/RIHULA-MUKHOBOLA/member.html");
  if (!targetAuthId || targetAuthId.length > 100 || !title || title.length > 100 || !message || message.length > 255) {
    return json(400, { error: "Provide target_auth_id, a title (max 100 characters), and message (max 255 characters)." });
  }
  if (!targetUrl.startsWith("https://michael645358.github.io/RIHULA-MUKHOBOLA/")) {
    return json(400, { error: "target_url must point to the official RIHULA website." });
  }

  const authClient = createClient(supabaseUrl, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const caller = authData?.user;
  if (authError || !caller?.id) return json(401, { error: "Your session is invalid or expired." });

  const adminClient = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: admin, error: adminError } = await adminClient
    .from("members").select("auth_id, is_admin, status").eq("auth_id", caller.id).maybeSingle();
  if (adminError) return json(500, { error: "Could not verify administrator permissions." });
  const adminStatus = String(admin?.status || "").toLowerCase();
  if (!admin || admin.is_admin !== true || ["blocked", "suspended", "inactive"].includes(adminStatus)) {
    return json(403, { error: "Only active RIHULA administrators can send member notifications." });
  }

  const { data: target, error: targetError } = await adminClient
    .from("members").select("auth_id, is_member, status").eq("auth_id", targetAuthId).maybeSingle();
  if (targetError) return json(500, { error: "Could not verify the target member." });
  if (!target || target.auth_id !== targetAuthId || target.is_member !== true || String(target.status || "").toLowerCase() !== "approved") {
    return json(404, { error: "The target is not an approved RIHULA member." });
  }

  const providerResponse = await fetch("https://api.webpushr.com/v1/notification/send/attribute", {
    method: "POST",
    headers: { webpushrKey, webpushrAuthToken, "Content-Type": "application/json" },
    body: JSON.stringify({
      title, message, target_url: targetUrl,
      attribute: { RihulaAuthId: targetAuthId },
      name: "RIHULA member notification",
      auto_hide: 1,
    }),
  });
  const raw = await providerResponse.text();
  let provider: Record<string, unknown> = {};
  try { provider = JSON.parse(raw); } catch { provider = { raw: raw.slice(0, 500) }; }
  if (!providerResponse.ok || provider.status === "failure") {
    return json(502, { error: "Webpushr rejected the notification.", provider });
  }
  return json(200, { success: true, provider });
});
