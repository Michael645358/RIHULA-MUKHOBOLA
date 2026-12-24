import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://michael645358.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { error: "POST only." });

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return reply(401, { error: "Please sign in again." });

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return reply(500, { error: "RIHULA chat service is not configured." });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply(400, { error: "Invalid delete request." }); }
  const messageId = Number(body.message_id);
  if (!Number.isSafeInteger(messageId) || messageId <= 0) return reply(400, { error: "Invalid message ID." });

  const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await auth.auth.getUser(token);
  const caller = authData?.user;
  if (authError || !caller?.id) return reply(401, { error: "Your session has expired. Sign in again." });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: member, error: memberError } = await admin
    .from("members")
    .select("auth_id,is_member,is_admin,status")
    .eq("auth_id", caller.id)
    .maybeSingle();
  if (memberError) return reply(500, { error: "Could not verify your RIHULA account." });

  const status = String(member?.status || "").toLowerCase();
  const eligible = !!member && member.auth_id === caller.id &&
    (member.is_admin === true || (member.is_member === true && ["approved", "active"].includes(status))) &&
    !["blocked", "suspended", "inactive", "rejected"].includes(status);
  if (!eligible) return reply(403, { error: "You do not have permission to delete community messages." });

  let query = admin.from("messages").delete().eq("id", messageId);
  if (member.is_admin !== true) query = query.eq("sender_auth_id", caller.id);
  const { data: deleted, error: deleteError } = await query.select("id").maybeSingle();
  if (deleteError) {
    console.error("Community message delete failed:", deleteError.message);
    return reply(500, { error: "The message could not be deleted. Please try again." });
  }
  if (!deleted) return reply(403, { error: "You can delete only messages you sent." });
  return reply(200, { success: true, message_id: deleted.id });
});
