import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://michael645358.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

const env = (name: string) => Deno.env.get(name)?.trim() ?? "";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { error: "POST only." });

  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) return reply(401, { error: "Administrator sign-in required." });

  const supabaseUrl = env("SUPABASE_URL");
  const publishableKey = env("SUPABASE_ANON_KEY") || env("SUPABASE_PUBLISHABLE_KEY");
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
  const webpushrKey = env("WEBPUSHR_API_KEY");
  const webpushrAuthToken = env("WEBPUSHR_AUTH_TOKEN");
  if (!supabaseUrl || !publishableKey || !serviceKey || !webpushrKey || !webpushrAuthToken) {
    return reply(500, { error: "Server configuration is incomplete." });
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); }
  catch { return reply(400, { error: "Invalid JSON body." }); }

  const title = String(body.title || "").trim();
  const message = String(body.message || "").trim();
  const targetUrl = String(body.target_url || "https://michael645358.github.io/RIHULA-MUKHOBOLA/admin-finance.html");
  if (!title || title.length > 100 || !message || message.length > 255 ||
      !targetUrl.startsWith("https://michael645358.github.io/RIHULA-MUKHOBOLA/")) {
    return reply(400, { error: "Provide a valid title, message, and official RIHULA target URL." });
  }

  const authClient = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const caller = authData?.user;
  if (authError || !caller?.id) return reply(401, { error: "Your session is invalid or expired." });

  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: callerRow, error: callerError } = await adminClient
    .from("members").select("auth_id,is_admin,status").eq("auth_id", caller.id).maybeSingle();
  if (callerError) return reply(500, { error: "Could not verify administrator permissions." });
  const callerStatus = String(callerRow?.status || "").toLowerCase();
  if (!callerRow || callerRow.is_admin !== true ||
      ["blocked", "suspended", "inactive"].includes(callerStatus)) {
    return reply(403, { error: "Only active RIHULA administrators can send admin alerts." });
  }

  const { data: admins, error: adminsError } = await adminClient
    .from("members").select("auth_id,status").eq("is_admin", true);
  if (adminsError) return reply(500, { error: "Could not load RIHULA administrators." });

  const recipients = (admins || []).filter((admin) =>
    !!admin.auth_id && !["blocked", "suspended", "inactive"].includes(String(admin.status || "").toLowerCase())
  );
  if (!recipients.length) return reply(200, { success: true, accepted: 0, failed: 0 });

  let accepted = 0;
  const failures: string[] = [];
  for (const recipient of recipients) {
    try {
      const response = await fetch("https://api.webpushr.com/v1/notification/send/attribute", {
        method: "POST",
        headers: { webpushrKey, webpushrAuthToken, "Content-Type": "application/json" },
        body: JSON.stringify({
          title, message, target_url: targetUrl,
          attribute: { RihulaAuthId: String(recipient.auth_id) },
          name: "RIHULA admin contribution alert",
          auto_hide: 1,
        }),
        signal: AbortSignal.timeout(10000),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.status !== "failure") accepted++;
      else failures.push(String(recipient.auth_id));
    } catch {
      failures.push(String(recipient.auth_id));
    }
  }

  return reply(accepted ? 200 : 502, {
    success: accepted > 0,
    accepted,
    failed: failures.length,
  });
});
