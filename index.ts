import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});
const env = (name: string) => Deno.env.get(name)?.trim() ?? "";
const b64 = (value: string) => btoa(value);
const timestamp = () => {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date());
  const v = Object.fromEntries(p.map(x => [x.type, x.value]));
  return `${v.year}${v.month}${v.day}${v.hour}${v.minute}${v.second}`;
};
const normalizePhone = (input: string) => {
  let p = input.replace(/\D/g, "");
  if (p.startsWith("0") && p.length === 10) p = "254" + p.slice(1);
  else if ((p.startsWith("7") || p.startsWith("1")) && p.length === 9) p = "254" + p;
  return p;
};
async function accessToken() {
  const key = env("MPESA_CONSUMER_KEY"), secret = env("MPESA_CONSUMER_SECRET");
  if (!key || !secret) throw new Error("Daraja credentials are missing.");
  const response = await fetch("https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials", {
    headers: { Authorization: `Basic ${b64(`${key}:${secret}`)}` },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) throw new Error(`Daraja authentication failed (${response.status}).`);
  return data.access_token as string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "POST only." }, 405);

  const url = env("SUPABASE_URL");
  const anonKey = env("SUPABASE_ANON_KEY") || env("SUPABASE_PUBLISHABLE_KEY");
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return reply({ error: "Supabase server configuration is incomplete." }, 500);

  const authorization = req.headers.get("Authorization") || "";
  const jwt = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!jwt) return reply({ error: "Please sign in again." }, 401);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON body." }, 400); }
  const checkoutRequestId = String(body.checkoutRequestId || body.CheckoutRequestID || body.checkout_request_id || "").trim();
  if (!checkoutRequestId || checkoutRequestId.length > 200) return reply({ error: "Missing or invalid CheckoutRequestID." }, 400);

  const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: authError } = await authClient.auth.getUser(jwt);
  if (authError || !userData.user) return reply({ error: "Your session is invalid. Please sign in again." }, 401);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: tx, error } = await admin.from("mpesa_transactions")
    .select("id,member_auth_id,member_phone,payer_phone,amount,status,mpesa_receipt,result_code,result_description,transaction_date,callback_receipt,callback_amount,callback_phone,callback_received_at,checkout_request_id")
    .eq("checkout_request_id", checkoutRequestId)
    .eq("member_auth_id", userData.user.id)
    .maybeSingle();

  if (error) {
    console.error("Payment status lookup failed:", error.message);
    return reply({ error: "Unable to check payment status right now." }, 500);
  }
  if (!tx) return reply({ error: "Payment request was not found for your signed-in account." }, 404);

  const status = String(tx.status || "").toLowerCase();
  if (["success", "paid"].includes(status) && tx.mpesa_receipt) {
    return reply({ success: true, status: "success", final: true, mpesaReceiptNumber: tx.mpesa_receipt,
      amount: tx.amount, transactionDate: tx.transaction_date, message: "Payment confirmed and contribution recorded." });
  }
  if (["failed", "cancelled"].includes(status)) {
    return reply({ success: false, status, final: true, message: tx.result_description || "M-Pesa payment was not completed." });
  }

  if (tx.callback_receipt && Number(tx.callback_amount) === Number(tx.amount)
      && normalizePhone(String(tx.callback_phone || "")) === normalizePhone(String(tx.payer_phone || ""))) {
    try {
      const shortcode = env("MPESA_SHORTCODE"), passkey = env("MPESA_PASSKEY");
      if (!shortcode || !passkey) throw new Error("M-PESA query configuration is incomplete.");
      const token = await accessToken();
      const time = timestamp();
      const password = b64(`${shortcode}${passkey}${time}`);
      const queryResponse = await fetch("https://api.safaricom.co.ke/mpesa/stkpushquery/v1/query", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ BusinessShortCode: shortcode, Password: password, Timestamp: time, CheckoutRequestID: checkoutRequestId }),
        signal: AbortSignal.timeout(12000),
      });
      const query = await queryResponse.json().catch(() => ({}));
      if (queryResponse.ok && String(query.ResultCode) === "0") {
        const { data: confirmed, error: confirmError } = await admin.rpc("rihula_confirm_stk_payment", {
          p_checkout_request_id: checkoutRequestId,
          p_receipt: tx.callback_receipt,
          p_amount: Number(tx.callback_amount),
          p_phone: normalizePhone(String(tx.callback_phone)),
          p_transaction_date: tx.callback_received_at || new Date().toISOString(),
        });
        if (confirmError || !confirmed?.success) {
          console.error("Retry confirmation could not record contribution:", confirmError?.message || confirmed);
          return reply({ success: false, status: "pending", final: false, message: "Payment verification succeeded, but RIHULA is safely retrying the contribution record." });
        }
        return reply({ success: true, status: "success", final: true, mpesaReceiptNumber: tx.callback_receipt,
          amount: tx.amount, transactionDate: tx.callback_received_at, message: "Payment confirmed and contribution recorded." });
      }
      console.log("Safaricom STK query still pending/unavailable; will retry on next status check.", query);
    } catch (retryError) {
      console.error("STK verification retry failed temporarily:", retryError);
    }
  }

  return reply({ success: false, status: "pending", final: false,
    message: "Waiting for Safaricom verification. RIHULA will retry when you check again." });
});
