import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getSecretKey() {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (secretKeys) {
    try {
      const parsed = JSON.parse(secretKeys);
      return parsed.default || Object.values(parsed)[0];
    } catch (_) {}
  }
  return null;
}

const RIHULA_BASE_URL = "https://michael645358.github.io/RIHULA-MUKHOBOLA/";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Missing authorization" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKey = getSecretKey();
  const oneSignalAppId = Deno.env.get("ONESIGNAL_APP_ID") || "9785cd9a-e4e0-432b-b63c-8115c8a3b833";
  const oneSignalApiKey = Deno.env.get("ONESIGNAL_REST_API_KEY");

  if (!supabaseUrl || !secretKey) {
    return json({ error: "Supabase function secrets are not configured" }, 500);
  }
  if (!oneSignalApiKey) {
    return json({ error: "ONESIGNAL_REST_API_KEY is not configured in Supabase Edge Function secrets" }, 500);
  }

  const supabaseAdmin = createClient(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const token = authHeader.replace(/^Bearer\s+/i, "");
  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData?.user) return json({ error: "Invalid or expired session" }, 401);

  const { data: admin, error: adminError } = await supabaseAdmin
    .from("members")
    .select("id, auth_id, is_admin, status")
    .eq("auth_id", userData.user.id)
    .maybeSingle();

  if (adminError) return json({ error: adminError.message }, 500);
  if (!admin || admin.is_admin !== true) return json({ error: "Admin access required" }, 403);

  const adminStatus = String(admin.status || "").trim().toLowerCase();
  if (["blocked", "suspended", "inactive"].includes(adminStatus)) {
    return json({ error: "Admin account is not active" }, 403);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch (_) {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const title = String(body.title || "RIHULA Notification").trim().slice(0, 120);
  const message = String(body.message || "").trim().slice(0, 500);
  if (!message) return json({ error: "message is required" }, 400);

  let targetIds: string[] = [];
  const requestedIds = body.member_auth_ids;
  if (Array.isArray(requestedIds)) {
    targetIds = [...new Set(requestedIds.map(value => String(value || "").trim()).filter(Boolean))];
    if (!targetIds.length) return json({ error: "member_auth_ids must contain at least one member ID" }, 400);
    if (targetIds.length > 1000) return json({ error: "A maximum of 1000 recipients is allowed per push request" }, 400);
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (targetIds.some(id => !uuidPattern.test(id))) return json({ error: "One or more member IDs are invalid" }, 400);
  }

  const memberPhone = String(body.member_phone || "").trim();
  if (!targetIds.length && !memberPhone) {
    return json({ error: "member_auth_ids or member_phone is required" }, 400);
  }

  let memberQuery = supabaseAdmin
    .from("members")
    .select("auth_id, name, phone, is_member, status");
  if (targetIds.length) memberQuery = memberQuery.in("auth_id", targetIds);
  else memberQuery = memberQuery.eq("phone", memberPhone);

  const { data: memberRows, error: memberError } = await memberQuery;
  if (memberError) return json({ error: memberError.message }, 500);

  const blockedStatuses = ["blocked", "suspended", "inactive", "pending", "rejected"];
  const eligible = (memberRows || []).filter(member =>
    !!member.auth_id &&
    member.is_member === true &&
    !blockedStatuses.includes(String(member.status || "active").trim().toLowerCase())
  );
  const externalIds = [...new Set(eligible.map(member => String(member.auth_id)))];
  if (!externalIds.length) return json({ error: "No active, authenticated RIHULA members were found for this push" }, 404);

  let targetUrl = RIHULA_BASE_URL + "member.html";
  try {
    const candidate = new URL(String(body.url || "member.html"), RIHULA_BASE_URL);
    if (candidate.origin !== new URL(RIHULA_BASE_URL).origin ||
        !candidate.pathname.startsWith(new URL(RIHULA_BASE_URL).pathname)) {
      return json({ error: "Notification URL must stay within the RIHULA website" }, 400);
    }
    targetUrl = candidate.href;
  } catch (_) {
    return json({ error: "Invalid notification URL" }, 400);
  }

  const oneSignalResponse = await fetch("https://api.onesignal.com/notifications?c=push", {
    method: "POST",
    headers: {
      "Authorization": `Key ${oneSignalApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      app_id: oneSignalAppId,
      target_channel: "push",
      include_aliases: { external_id: externalIds },
      headings: { en: title },
      contents: { en: message },
      url: targetUrl,
      name: `RIHULA: ${title}`,
    }),
  });

  const providerBody = await oneSignalResponse.json().catch(() => ({}));
  if (!oneSignalResponse.ok) {
    console.error("OneSignal send failed", oneSignalResponse.status, providerBody);
    return json({
      error: "Push provider rejected the notification",
      provider_status: oneSignalResponse.status,
    }, 502);
  }

  return json({
    ok: true,
    recipient_count: externalIds.length,
    provider: providerBody,
  });
});
