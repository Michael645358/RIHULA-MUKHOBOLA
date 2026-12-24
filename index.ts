import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const env = (name: string) => Deno.env.get(name)?.trim() ?? "";

function normalizePhone(value: unknown): string {
  let digits = String(value ?? "").replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) digits = "254" + digits.slice(1);
  else if ((digits.startsWith("7") || digits.startsWith("1")) && digits.length === 9) digits = "254" + digits;
  if (!/^254[17]\d{8}$/.test(digits)) throw new Error("Enter a valid Kenyan phone number.");
  return digits;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "POST only." }, 405);

  const supabaseUrl = env("SUPABASE_URL");
  const anonKey = env("SUPABASE_ANON_KEY") || env("SUPABASE_PUBLISHABLE_KEY");
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey) return reply({ error: "RIHULA login service is not configured." }, 500);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid login request." }, 400); }

  let phone: string;
  try { phone = normalizePhone(body.phone); }
  catch (error) { return reply({ error: error instanceof Error ? error.message : "Invalid phone number." }, 400); }

  const password = String(body.password ?? "");
  if (!password || password.length > 256) return reply({ error: "Enter your password." }, 400);

  const localPhone = "0" + phone.slice(3);
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: matches, error: lookupError } = await admin
    .from("members")
    .select("id,phone,phone_normalized,email,auth_id,auth_user_id,is_member,status")
    .or(`phone.eq.${phone},phone.eq.${localPhone},phone_normalized.eq.${phone},phone_normalized.eq.${localPhone}`)
    .limit(3);

  if (lookupError) {
    console.error("Phone login member lookup failed:", lookupError.message);
    return reply({ error: "We could not verify those login details. Please try again." }, 401);
  }

  const rows = matches || [];
  if (rows.length !== 1) return reply({ error: "We could not verify those login details. Please try again." }, 401);

  const member = rows[0];
  const status = String(member.status || "active").toLowerCase();
  if (member.is_member !== true || !member.email ||
      ["pending", "blocked", "suspended", "inactive", "rejected"].includes(status)) {
    return reply({ error: "Your RIHULA membership is not active yet. Please contact an administrator." }, 403);
  }

  const auth = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: signedIn, error: signInError } = await auth.auth.signInWithPassword({
    email: String(member.email).trim().toLowerCase(),
    password,
  });

  if (signInError || !signedIn.user || !signedIn.session) {
    return reply({ error: "We could not verify those login details. Please try again." }, 401);
  }

  const expectedId = String(member.auth_id || member.auth_user_id || "");
  if (!expectedId || signedIn.user.id !== expectedId) {
    await auth.auth.signOut();
    return reply({ error: "We could not verify those login details. Please try again." }, 401);
  }

  return reply({
    success: true,
    session: {
      access_token: signedIn.session.access_token,
      refresh_token: signedIn.session.refresh_token,
      expires_in: signedIn.session.expires_in,
      token_type: signedIn.session.token_type,
    },
  });
});
