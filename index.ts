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
function envKey(jsonName: string, legacyName: string) {
  const legacy = Deno.env.get(legacyName);
  if (legacy) return legacy;
  try { return JSON.parse(Deno.env.get(jsonName) || "{}").default || null; }
  catch { return null; }
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { error: "POST only." });
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return reply(401, { error: "Please sign in to send a community message." });
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = envKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
  const secretKey = envKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !publishableKey || !secretKey) return reply(500, { error: "RIHULA chat service is not configured correctly." });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply(400, { error: "Invalid message request." }); }
  const message = String(body.message || "").trim();
  const audioUrl = String(body.audio_url || "").trim();
  if (!message && !audioUrl) return reply(400, { error: "Type a message or attach a voice message first." });
  if (message.length > 2000) return reply(400, { error: "Messages must be 2,000 characters or fewer." });
  if (audioUrl) {
    try {
      const audio = new URL(audioUrl);
      const base = new URL(supabaseUrl);
      if (audio.origin !== base.origin || !audio.pathname.startsWith("/storage/v1/object/public/voice-notes/")) {
        return reply(400, { error: "Voice messages must use the RIHULA voice-notes storage bucket." });
      }
    } catch {
      return reply(400, { error: "Invalid voice message URL." });
    }
  }
  const authClient = createClient(supabaseUrl, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const caller = authData?.user;
  if (authError || !caller?.id) return reply(401, { error: "Your RIHULA session has expired. Sign in again." });
  const adminClient = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: member, error: memberError } = await adminClient.from("members")
    .select("auth_id,name,photo_url,is_member,is_admin,status").eq("auth_id", caller.id).maybeSingle();
  if (memberError) return reply(500, { error: "Could not verify your RIHULA membership." });
  const status = String(member?.status || "").toLowerCase();
  const approvedMember = member?.is_member === true && ["approved", "active"].includes(status);
  const activeAdmin = member?.is_admin === true && !["blocked", "suspended", "inactive"].includes(status);
  if (!member || member.auth_id !== caller.id || (!approvedMember && !activeAdmin)) {
    return reply(403, { error: "Only active RIHULA members can send community messages." });
  }
  const senderName = String(member.name || "RIHULA Member").trim().slice(0, 100);
  const { data: saved, error: insertError } = await adminClient.from("messages").insert([{
    sender_auth_id: caller.id, name: senderName, message, audio_url: audioUrl || null, status: "✓", photo_url: String(member.photo_url || ""),
  }]).select("id,created_at").single();
  if (insertError || !saved) {
    console.error("Community message insert failed:", insertError?.message);
    return reply(500, { error: "Your message could not be saved. Please try again." });
  }
  const webpushrKey = Deno.env.get("WEBPUSHR_API_KEY");
  const webpushrAuthToken = Deno.env.get("WEBPUSHR_AUTH_TOKEN");
  if (!webpushrKey || !webpushrAuthToken) {
    console.error("Community chat push is not configured: Webpushr secrets missing.");
    return reply(200, { success: true, message_id: saved.id, push_configured: false, push_accepted: 0, push_failed: 0 });
  }
  const { data: members, error: recipientsError } = await adminClient.from("members")
    .select("auth_id,is_member,is_admin,status");
  if (recipientsError) {
    console.error("Could not load community push recipients:", recipientsError.message);
    return reply(200, { success: true, message_id: saved.id, push_configured: true, push_accepted: 0, push_failed: 0 });
  }
  const recipients = (members || []).filter((row) => {
    if (!row.auth_id || row.auth_id === caller.id) return false;
    const recipientStatus = String(row.status || "").toLowerCase();
    const eligibleMember = row.is_member === true && ["approved", "active"].includes(recipientStatus);
    const eligibleAdmin = row.is_admin === true && !["blocked", "suspended", "inactive"].includes(recipientStatus);
    return eligibleMember || eligibleAdmin;
  });
  const preview = (message || "sent a voice message").replace(/\s+/g, " ").slice(0, 180);
  const results = await Promise.all(recipients.map(async (recipient) => {
    try {
      const response = await fetch("https://api.webpushr.com/v1/notification/send/attribute", {
        method: "POST", headers: { webpushrKey, webpushrAuthToken, "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "New community message", message: (senderName + ": " + preview).slice(0, 255),
          target_url: "https://michael645358.github.io/RIHULA-MUKHOBOLA/member.html",
          attribute: { RihulaAuthId: String(recipient.auth_id) }, name: "RIHULA Community Chat", auto_hide: 1,
        }),
        signal: AbortSignal.timeout(10000),
      });
      const result = await response.json().catch(() => ({}));
      return response.ok && result.status !== "failure";
    } catch (error) { console.error("Community push delivery failed:", error); return false; }
  }));
  const pushAccepted = results.filter(Boolean).length;
  const pushFailed = results.length - pushAccepted;
  return reply(200, { success: true, message_id: saved.id, push_configured: true,
    recipients: recipients.length, push_accepted: pushAccepted, push_failed: pushFailed });
});
