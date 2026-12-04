// North Pole Quill: anonymous usage events. Deploy with verify_jwt = false.
// Collects no names, letter text, cookies, or IP addresses. The only per-connection
// state is a salted one-way hash used for a short throttle window. A random
// localStorage device id may be sent with page_view; it is hashed with a server
// salt before storage and used only to count unique visitors.

const ALLOWED_ORIGINS = [
  "http://localhost:8080",
  "http://127.0.0.1:8080",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "https://daltonmyers34-netizen.github.io",
  "https://northpolequill.com",
  "https://www.northpolequill.com",
];

// The only event names accepted. Anything else is dropped.
const EVENTS = new Set([
  "page_view",
  "gate_shown",
  "gate_entered",
  "write_opened",
  "letter_started",
  "picture_drawn",
  "photo_chosen",
  "letter_sent",
  "reply_shown",
  "doodle_shown",
  "keepsake_saved",
  "read_aloud",
  "pps_asked",
  "replay_watched",
  "share_click",
  "donate_click",
  "donate_hint",
  "more_link",
  "more_click",
  "cocoa_thanks",
  "grown_opened",
  "grown_unlocked",
  "mailbox_opened",
  "advent_opened",
  "nicelist_opened",
  "tour_started",
  "legal_opened",
  "wishlist_copied",
]);

const MAX_BODY = 2000;
const BOT_UA = /bot|crawl|spider|slurp|headless|preview|facebookexternalhit|embedly|whatsapp|telegram|curl|python|node-fetch|axios|monitor|lighthouse/i;
const OWN_HOSTS = new Set(["northpolequill.com", "daltonmyers34-netizen.github.io"]);

function cors(req: Request): Record<string, string> | null {
  const origin = req.headers.get("origin");
  const base = { "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };
  if (!origin) return base;
  const extra = (Deno.env.get("NPP_ALLOWED_ORIGINS") || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = ALLOWED_ORIGINS.includes(origin) || extra.includes(origin) || /^https:\/\/[a-z0-9-]+\.github\.io$/i.test(origin);
  if (!ok) return null;
  return { ...base, "Access-Control-Allow-Origin": origin, Vary: "Origin", "Access-Control-Max-Age": "86400" };
}

function reply(status: number, headers: Record<string, string>, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { ...headers, "Cache-Control": "no-store", ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
  });
}

// Coarse props only: up to 4 short keys with short tokens, small numbers, or booleans.
function cleanProps(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (n >= 4) break;
    if (!/^[a-z]{1,12}$/.test(k)) continue;
    let val = "";
    if (typeof v === "boolean") val = v ? "1" : "0";
    else if (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 9999) val = String(Math.round(v));
    else if (typeof v === "string" && /^[a-zA-Z0-9_.-]{1,24}$/.test(v)) val = v.toLowerCase();
    else continue;
    out[k] = val;
    n++;
  }
  return out;
}

function cleanRef(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const host = raw.trim().toLowerCase().replace(/^www\./, "");
  if (!/^[a-z0-9]([a-z0-9.-]{1,58})[a-z0-9]$/.test(host) || !host.includes(".")) return null;
  if (OWN_HOSTS.has(host)) return null;
  return host;
}

async function ipKey(req: Request): Promise<string> {
  const fwd = req.headers.get("x-forwarded-for") || "";
  const ip = (req.headers.get("cf-connecting-ip") || fwd.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim().slice(0, 80);
  const salt = Deno.env.get("NPP_IP_SALT") || "npp-rate";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}|track|${ip}`));
  return [...new Uint8Array(digest)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// One-way hash of the browser's random device id. The raw id never reaches the database.
async function visitorHash(raw: unknown): Promise<string | null> {
  if (typeof raw !== "string" || !/^[a-f0-9]{32}$/.test(raw)) return null;
  const salt = Deno.env.get("NPP_IP_SALT") || "npp-rate";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}|vid|${raw}`));
  return [...new Uint8Array(digest)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  const c = cors(req);
  if (!c) return reply(403, {});
  if (req.method === "OPTIONS") return reply(204, c);
  if (req.method !== "POST") return reply(405, c);
  // Crawlers and link-preview bots are not visitors.
  if (BOT_UA.test(req.headers.get("user-agent") || "")) return reply(204, c);

  let text = "";
  try {
    text = await req.text();
  } catch (_e) {
    return reply(400, c);
  }
  if (text.length > MAX_BODY) return reply(413, c);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch (_e) {
    return reply(400, c);
  }

  const name = typeof body.n === "string" ? body.n : "";
  const session = typeof body.s === "string" ? body.s.toLowerCase() : "";
  if (!EVENTS.has(name) || !/^[a-z0-9]{8,24}$/.test(session)) return reply(400, c);
  const ref = name === "page_view" ? cleanRef(body.r) : null;
  const props = cleanProps(body.p);

  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return reply(503, c);
  try {
    const res = await fetch(`${url}/rest/v1/rpc/npp_track`, {
      method: "POST",
      headers: { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_ip_key: await ipKey(req),
        p_name: name,
        p_session: session,
        p_ref: ref,
        p_props: props,
        p_visitor_hash: name === "page_view" ? await visitorHash(body.v) : null,
      }),
    });
    if (!res.ok) {
      console.error("npp-track rpc", res.status);
      return reply(503, c);
    }
    const data = await res.json().catch(() => null) as { ok?: boolean } | null;
    if (data && data.ok === true) return reply(204, c);
    return reply(429, c, { code: "rate_limited" });
  } catch (_e) {
    console.error("npp-track failed");
    return reply(503, c);
  }
});
