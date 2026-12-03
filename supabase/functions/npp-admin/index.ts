// North Pole Quill: private admin dashboard API. Deploy with verify_jwt = false;
// this function does its own authentication. The password is never stored, only a
// salted PBKDF2 hash in Vault (npp_admin_password_hash). Sign in returns a
// signed token (365 days) that the page keeps in localStorage.

const ALLOWED_ORIGINS = [
  "http://localhost:8080",
  "http://127.0.0.1:8080",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "https://daltonmyers34-netizen.github.io",
  "https://northpolequill.com",
  "https://www.northpolequill.com",
];

const MONTHLY_CAP_USD = (() => {
  const n = Number(Deno.env.get("NPP_MONTHLY_CAP_USD"));
  return Number.isFinite(n) && n >= 0 && Deno.env.get("NPP_MONTHLY_CAP_USD") ? n : 50;
})();
const GLOBAL_DAILY_CAP = (() => {
  const n = Number(Deno.env.get("NPP_GLOBAL_DAILY_CAP"));
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 800;
})();
const TOKEN_TTL_MS = 365 * 24 * 60 * 60 * 1000;

let cachedHash: { value: string; at: number } | null = null;

function cors(req: Request): Record<string, string> | null {
  const origin = req.headers.get("origin");
  const base = { "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };
  if (!origin) return base;
  const extra = (Deno.env.get("NPP_ALLOWED_ORIGINS") || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = ALLOWED_ORIGINS.includes(origin) || extra.includes(origin) || /^https:\/\/[a-z0-9-]+\.github\.io$/i.test(origin);
  if (!ok) return null;
  return { ...base, "Access-Control-Allow-Origin": origin, Vary: "Origin", "Access-Control-Max-Age": "86400" };
}

function json(obj: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function rpc(name: string, body: Record<string, unknown>): Promise<{ ok: boolean; data: unknown }> {
  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return { ok: false, data: null };
  const res = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch (_e) { /* empty */ }
  return { ok: res.ok, data };
}

async function adminHash(): Promise<string | null> {
  if (cachedHash && Date.now() - cachedHash.at < 5 * 60 * 1000) return cachedHash.value;
  const r = await rpc("npp_get_admin_hash", {});
  if (!r.ok || typeof r.data !== "string" || !r.data.startsWith("pbkdf2-sha256$")) return null;
  cachedHash = { value: r.data, at: Date.now() };
  return r.data;
}

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (s: string) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));
const b64url = (bytes: Uint8Array) => b64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

function safeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

async function passwordOk(password: string, record: string): Promise<boolean> {
  const [, iterRaw, saltB64, hashB64] = record.split("$");
  const iter = Number(iterRaw);
  if (!Number.isFinite(iter) || iter < 10000 || iter > 1_000_000) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unb64(saltB64), iterations: iter }, key, 256);
  return safeEqual(new Uint8Array(bits), unb64(hashB64));
}

async function hmac(record: string, payload: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(record), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
}

async function makeToken(record: string): Promise<{ token: string; exp: number }> {
  const exp = Date.now() + TOKEN_TTL_MS;
  const payload = String(exp);
  return { token: `${payload}.${b64url(await hmac(record, payload))}`, exp };
}

async function tokenOk(token: unknown, record: string): Promise<boolean> {
  if (typeof token !== "string" || token.length > 120) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig || !/^\d{10,14}$/.test(payload) || Number(payload) < Date.now()) return false;
  const want = b64url(await hmac(record, payload));
  return safeEqual(new TextEncoder().encode(want), new TextEncoder().encode(sig));
}

async function ipKey(req: Request): Promise<string> {
  const fwd = req.headers.get("x-forwarded-for") || "";
  const ip = (req.headers.get("cf-connecting-ip") || fwd.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim().slice(0, 80);
  const salt = Deno.env.get("NPP_IP_SALT") || "npp-rate";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}|admin|${ip}`));
  return [...new Uint8Array(digest)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  const c = cors(req);
  if (!c) return json({ code: "forbidden" }, 403, {});
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: c });
  if (req.method !== "POST") return json({ code: "bad_request" }, 405, c);

  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > 2000) return json({ code: "bad_request" }, 413, c);
    body = JSON.parse(text);
  } catch (_e) {
    return json({ code: "bad_request" }, 400, c);
  }

  const record = await adminHash();
  if (!record) return json({ code: "not_configured" }, 503, c);

  if (body.action === "login") {
    // Slow guessing down: 8 tries per 15 minutes per connection, 60 across the site.
    const ip = await ipKey(req);
    const a = await rpc("npp_hit", { p_key: "adm:" + ip, p_window_seconds: 900, p_limit: 8 });
    const g = await rpc("npp_hit", { p_key: "adm:*", p_window_seconds: 900, p_limit: 60 });
    if (a.data !== true || g.data !== true) return json({ code: "rate_limited" }, 429, c);
    const pw = typeof body.password === "string" ? body.password : "";
    if (pw.length < 8 || pw.length > 200 || !(await passwordOk(pw, record))) return json({ code: "wrong_password" }, 401, c);
    const t = await makeToken(record);
    return json({ ok: true, token: t.token, exp: t.exp }, 200, c);
  }

  if (body.action === "stats") {
    if (!(await tokenOk(body.token, record))) return json({ code: "session_expired" }, 401, c);
    const r = await rpc("npp_admin_stats", {});
    if (!r.ok || !r.data || typeof r.data !== "object") return json({ code: "error" }, 502, c);
    return json({ ok: true, cap_usd: MONTHLY_CAP_USD, stats: r.data }, 200, c);
  }

  if (body.action === "data") {
    if (!(await tokenOk(body.token, record))) return json({ code: "session_expired" }, 401, c);
    const from = parseTime(body.from), to = parseTime(body.to);
    if (from === undefined || to === undefined) return json({ code: "bad_request" }, 400, c);
    const split = body.split === undefined || body.split === null ? null : parseTime(body.split);
    if (split === undefined) return json({ code: "bad_request" }, 400, c);
    const r = await rpc("npp_admin_data", { p_from: from, p_to: to, p_limit: 60000, p_split: split });
    if (!r.ok || !r.data || typeof r.data !== "object") return json({ code: "error" }, 502, c);
    return json({ ok: true, cap_usd: MONTHLY_CAP_USD, daily_cap: GLOBAL_DAILY_CAP, data: r.data }, 200, c);
  }

  return json({ code: "bad_request" }, 400, c);
});

// null means open-ended. Accepts epoch milliseconds within a sane window.
function parseTime(v: unknown): string | null | undefined {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < Date.UTC(2025, 0, 1) || n > Date.now() + 2 * 86400000) return undefined;
  return new Date(n).toISOString();
}
