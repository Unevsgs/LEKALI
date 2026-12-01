import { createClient } from "npm:@supabase/supabase-js@2.58.0";
import { Webhook } from "npm:standardwebhooks@1.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, webhook-id, webhook-timestamp, webhook-signature",
};

const MAX_PER_WINDOW = 3;
const WINDOW_MINUTES = 10;
const NEPALI_MOBILE = /^977(98|97)\d{8}$/;

interface HookPayload {
  user: { id: string; phone: string };
  sms: { otp: string };
}

interface SmsProvider {
  name: string;
  send(localNumber: string, text: string): Promise<void>;
}

function sparrowProvider(): SmsProvider {
  return {
    name: "sparrow",
    async send(to, text) {
      const token = Deno.env.get("SPARROW_SMS_TOKEN");
      const from = Deno.env.get("SPARROW_SMS_FROM") ?? "Lekali";
      if (!token) throw new Error("SPARROW_SMS_TOKEN is not configured");
      const res = await fetch("https://api.sparrowsms.com/v2/sms/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ token, from, to, text }),
      });
      if (!res.ok) throw new Error(`Sparrow SMS failed (${res.status})`);
    },
  };
}

function aakashProvider(): SmsProvider {
  return {
    name: "aakash",
    async send(to, text) {
      const token = Deno.env.get("AAKASH_SMS_TOKEN");
      if (!token) throw new Error("AAKASH_SMS_TOKEN is not configured");
      const res = await fetch("https://sms.aakashsms.com/sms/v3/send", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ auth_token: token, to, text }),
      });
      if (!res.ok) throw new Error(`Aakash SMS failed (${res.status})`);
    },
  };
}

function getProvider(): SmsProvider {
  return (Deno.env.get("SMS_PROVIDER") ?? "sparrow") === "aakash" ? aakashProvider() : sparrowProvider();
}

function hookError(status: number, message: string) {
  return new Response(JSON.stringify({ error: { http_code: status, message } }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const secret = Deno.env.get("SEND_SMS_HOOK_SECRET");
    if (!secret) {
      console.error("SEND_SMS_HOOK_SECRET is not configured");
      return hookError(500, "SMS sign-in is not available right now.");
    }

    const raw = await req.text();
    let payload: HookPayload;
    try {
      const wh = new Webhook(secret.replace(/^v1,whsec_/, ""));
      payload = wh.verify(raw, Object.fromEntries(req.headers)) as HookPayload;
    } catch {
      return hookError(401, "Invalid signature");
    }

    const phone = (payload.user?.phone ?? "").replace(/^\+/, "");
    const otp = payload.sms?.otp ?? "";
    if (!NEPALI_MOBILE.test(phone)) {
      return hookError(400, "Only Nepali mobile numbers (+977 98/97) are supported.");
    }
    if (!/^\d{4,8}$/.test(otp)) {
      return hookError(400, "Invalid code");
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
    const { count, error: countError } = await supabase
      .from("otp_attempts")
      .select("id", { count: "exact", head: true })
      .eq("phone", phone)
      .gte("created_at", since);
    if (countError) throw countError;
    if ((count ?? 0) >= MAX_PER_WINDOW) {
      return hookError(429, `Too many codes requested. Please wait ${WINDOW_MINUTES} minutes and try again.`);
    }

    const provider = getProvider();
    const localNumber = phone.slice(3);
    const text = `${otp} is your Lekali verification code. It expires in 5 minutes. Never share it with anyone.`;

    let success = true;
    try {
      await provider.send(localNumber, text);
    } catch (err) {
      success = false;
      console.error("SMS send failed", err);
    }

    const { error: logError } = await supabase.from("otp_attempts").insert({ phone, provider: provider.name, success });
    if (logError) console.error("otp log failed", logError);

    if (!success) return hookError(502, "We could not send the SMS. Please try again shortly.");

    return new Response(JSON.stringify({}), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    console.error("send-sms-hook error", err);
    return hookError(500, "SMS sign-in is not available right now.");
  }
});
