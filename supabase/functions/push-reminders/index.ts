// Push reminders for Legal Office Pro (Web Push, RFC 8030/8291/8292).
// Deploy with verify_jwt = false; this function authenticates itself:
//   action=public-key  -> open (returns only the VAPID public key)
//   action=subscribe   -> requires a valid user Bearer JWT (auth.getUser)
//   action=test        -> requires a valid user Bearer JWT
//   action=run         -> requires header x-cron-secret == env PUSH_CRON_SECRET
// VAPID keys are generated on first use and stored in push_config; the
// private key (JWK) never leaves this function. No external crypto libs:
// payload encryption (aes128gcm) and the VAPID JWT (ES256) use WebCrypto.
//
// Schedule (Africa/Cairo): 19:00 evening reminder for tomorrow's sessions
// and tasks, 09:00 morning reminder for today's sessions and tasks plus
// overdue unfinished tasks. One clean notification per session (case number
// only, never client names) plus one separate tasks notification.

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-cron-secret",
  "access-control-allow-methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...CORS },
  });

// ---------- base64url ----------
export function b64uEncode(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function b64uDecode(str: string): Uint8Array {
  const s = String(str).replace(/-/g, "+").replace(/_/g, "/");
  const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
  const bin = atob(s + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const enc = new TextEncoder();
const concat = (...parts: Uint8Array[]): Uint8Array => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
};

// ---------- time / counting (pure, unit-tested locally) ----------
export function cairoParts(now = new Date()): { date: string; hour: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) % 24 };
}

export function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export interface Counts { sessions: number; tasks: number; overdue: number }

// sessions/tasks rows are the `data` JSON objects: session {date, done},
// task {due, status} with status 'منجزة' meaning done.
export function computeCounts(
  sessions: Record<string, unknown>[],
  tasks: Record<string, unknown>[],
  slot: "morning" | "evening",
  targetDate: string,
  cases: Record<string, unknown>[] = [],
): Counts {
  const ended = new Set(cases.filter((k) => k && k.status === "منتهية").map((k) => String(k.id || "")));
  const s = sessions.filter((x) => x && x.date === targetDate && !x.done && !ended.has(String(x.caseId || ""))).length;
  const open = tasks.filter((t) => t && t.status !== "منجزة" && typeof t.due === "string" && t.due);
  const due = slot === "morning"
    ? open.filter((t) => (t.due as string) <= targetDate)
    : open.filter((t) => t.due === targetDate);
  const overdue = slot === "morning" ? due.filter((t) => (t.due as string) < targetDate).length : 0;
  return { sessions: s, tasks: due.length, overdue };
}

export interface PushMessage { title: string; body: string; url: string; tag: string }

function fmtDateAr(dateStr: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric",
    }).format(new Date(dateStr + "T00:00:00Z"));
  } catch { return dateStr; }
}

// Clean, focused notifications: short title/body, no visible link, no
// wording outside the session/tasks scope, never a client name.
export function buildMessages(
  slot: "morning" | "evening",
  sessions: Record<string, unknown>[],
  cases: Record<string, unknown>[],
  tasks: Record<string, unknown>[],
  targetDate: string,
): PushMessage[] {
  const when = slot === "evening" ? "غدًا" : "اليوم";
  const caseById = new Map(cases.map((k) => [String(k.id || ""), k]));
  const msgs: PushMessage[] = [];
  const daySessions = sessions
    .filter((s) => s && s.date === targetDate && !s.done && caseById.get(String(s.caseId || ""))?.status !== "منتهية")
    .sort((a, b) => String(a.caseId || "").localeCompare(String(b.caseId || "")));
  for (const s of daySessions) {
    const k = caseById.get(String(s.caseId || "")) || {};
    const no = [k.no, k.year].filter((x) => x !== undefined && x !== null && x !== "").join("/");
    const type = typeof k.type === "string" && k.type ? k.type : "";
    msgs.push({
      title: `⚖ جلسة ${when}${no ? ` — ${no}` : ""}`,
      body: [type, fmtDateAr(targetDate)].filter(Boolean).join(" · "),
      url: `./#case:${encodeURIComponent(String(s.caseId || ""))}`,
      tag: `kb-session-${String(s.id || `${s.caseId}-${targetDate}`)}`,
    });
  }
  const c = computeCounts(sessions, tasks, slot, targetDate, cases);
  if (c.tasks) {
    const dueToday = c.tasks - c.overdue;
    const body = slot === "evening"
      ? `${c.tasks} ${c.tasks === 1 ? "مهمة مستحقة" : "مهام مستحقة"}`
      : [dueToday ? `${dueToday} مستحقة اليوم` : "", c.overdue ? `${c.overdue} متأخرة` : ""]
        .filter(Boolean).join(" · ");
    msgs.push({
      title: `✔ مهام ${when}`,
      body,
      url: "./#tasks:due",
      tag: `kb-tasks-${targetDate}-${slot}`,
    });
  }
  return msgs;
}

// ---------- Web Push crypto (RFC 8291 aes128gcm + RFC 8292 VAPID) ----------
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt, info }, key, len * 8,
  );
  return new Uint8Array(bits);
}

export async function encryptPayload(
  sub: { p256dh: string; auth: string },
  payload: string,
): Promise<Uint8Array> {
  const uaPublic = b64uDecode(sub.p256dh); // 65-byte uncompressed point
  const authSecret = b64uDecode(sub.auth); // 16 bytes
  const asKeys = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"],
  );
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey(
    "raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, [],
  );
  const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "ECDH", public: uaKey }, asKeys.privateKey, 256,
  ));
  // RFC 8291 §3.3: IKM from auth secret + both public keys
  const keyInfo = concat(enc.encode("WebPush: info"), new Uint8Array([0]), uaPublic, asPublic);
  const ikm = await hkdf(authSecret, ecdhSecret, keyInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, concat(enc.encode("Content-Encoding: aes128gcm"), new Uint8Array([0])), 16);
  const nonce = await hkdf(salt, ikm, concat(enc.encode("Content-Encoding: nonce"), new Uint8Array([0])), 12);
  const aesKey = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  // single record: payload + 0x02 end-of-record delimiter (RFC 8188)
  const plaintext = concat(enc.encode(payload), new Uint8Array([2]));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: nonce, tagLength: 128 }, aesKey, plaintext,
  ));
  const header = new Uint8Array(16 + 4 + 1 + asPublic.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096); // record size
  header[20] = asPublic.length; // key id length
  header.set(asPublic, 21);
  return concat(header, ciphertext);
}

export async function vapidJwt(
  endpoint: string,
  privateJwk: JsonWebKey,
  subject: string,
): Promise<string> {
  const aud = new URL(endpoint).origin;
  const head = b64uEncode(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64uEncode(enc.encode(JSON.stringify({
    aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject,
  })));
  const unsigned = `${head}.${claims}`;
  const key = await crypto.subtle.importKey(
    "jwk", privateJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"],
  );
  const sig = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" }, key, enc.encode(unsigned),
  ); // WebCrypto returns raw r||s, exactly what JWS ES256 needs
  return `${unsigned}.${b64uEncode(sig)}`;
}

export async function generateVapid(): Promise<{ publicKey: string; privateJwk: JsonWebKey }> {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"],
  );
  const raw = await crypto.subtle.exportKey("raw", pair.publicKey);
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  return { publicKey: b64uEncode(raw), privateJwk: jwk };
}

// ---------- Supabase access ----------
async function adminClient() {
  // Dynamic import keeps the pure/crypto parts importable in local tests.
  const { createClient } = await import("npm:@supabase/supabase-js@2");
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY");
  if (!url || !key) throw new Error("SUPABASE_URL / service key env missing");
  return createClient(url, key, { auth: { persistSession: false } });
}

async function getVapid(admin: any): Promise<{ publicKey: string; privateJwk: JsonWebKey }> {
  const read = async () => {
    const { data, error } = await admin.from("push_config").select("value").eq("key", "vapid").maybeSingle();
    if (error) throw error;
    return data?.value || null;
  };
  const existing = await read();
  if (existing?.publicKey && existing?.privateJwk) return existing;
  const fresh = await generateVapid();
  // ignoreDuplicates: if a concurrent call won the race, keep theirs.
  const { error } = await admin.from("push_config")
    .upsert({ key: "vapid", value: fresh }, { onConflict: "key", ignoreDuplicates: true });
  if (error) throw error;
  const stored = await read();
  if (!stored?.publicKey) throw new Error("vapid config not stored");
  return stored;
}

async function fetchDataRows(admin: any, table: string): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin.from(table).select("id,data").order("id").range(from, from + 999);
    if (error) throw error;
    for (const r of data || []) {
      if (r.data && typeof r.data === "object") rows.push({ ...r.data, id: r.data.id || r.id });
    }
    if (!data || data.length < 1000) break;
  }
  return rows;
}

async function sendPush(
  admin: any,
  vapid: { publicKey: string; privateJwk: JsonWebKey },
  subRow: any,
  payloadObj: unknown,
): Promise<"sent" | "gone" | "failed"> {
  try {
    const subject = Deno.env.get("VAPID_SUBJECT") || "https://karm-law-site.pages.dev/";
    const jwt = await vapidJwt(subRow.endpoint, vapid.privateJwk, subject);
    const body = await encryptPayload(
      { p256dh: subRow.p256dh, auth: subRow.auth }, JSON.stringify(payloadObj),
    );
    const res = await fetch(subRow.endpoint, {
      method: "POST",
      headers: {
        "content-encoding": "aes128gcm",
        "content-type": "application/octet-stream",
        ttl: "43200",
        urgency: "high",
        authorization: `vapid t=${jwt}, k=${vapid.publicKey}`,
      },
      body,
    });
    if (res.status === 404 || res.status === 410) {
      await admin.from("push_subscriptions").delete().eq("id", subRow.id);
      return "gone";
    }
    if (res.ok || res.status === 201) {
      await admin.from("push_subscriptions")
        .update({ last_success_at: new Date().toISOString(), last_error: null })
        .eq("id", subRow.id);
      return "sent";
    }
    await admin.from("push_subscriptions")
      .update({ last_error: `push service HTTP ${res.status}` }).eq("id", subRow.id);
    return "failed";
  } catch (e) {
    try {
      await admin.from("push_subscriptions")
        .update({ last_error: String((e as Error)?.message || e).slice(0, 200) }).eq("id", subRow.id);
    } catch { /* best effort */ }
    return "failed";
  }
}

function timingSafeEq(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function requireUser(admin: any, req: Request) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  let body: any;
  try { body = await req.json(); } catch { return json({ ok: false, error: "invalid JSON" }, 400); }
  const action = body?.action;

  try {
    const admin = await adminClient();

    if (action === "public-key") {
      const vapid = await getVapid(admin);
      return json({ ok: true, publicKey: vapid.publicKey });
    }

    if (action === "subscribe") {
      const user = await requireUser(admin, req);
      if (!user) return json({ ok: false, error: "unauthorized" }, 401);
      const sub = body.subscription || {};
      const endpoint = String(sub.endpoint || "");
      const p256dh = String(sub.keys?.p256dh || "");
      const auth = String(sub.keys?.auth || "");
      let ok = false;
      try {
        ok = new URL(endpoint).protocol === "https:" &&
          b64uDecode(p256dh).length === 65 && b64uDecode(auth).length === 16;
      } catch { ok = false; }
      if (!ok) return json({ ok: false, error: "invalid subscription" }, 400);
      const { error } = await admin.from("push_subscriptions").upsert({
        user_id: user.id,
        endpoint,
        p256dh,
        auth,
        user_agent: String(body.userAgent || "").slice(0, 300) || null,
        updated_at: new Date().toISOString(),
      }, { onConflict: "endpoint" });
      if (error) throw error;
      return json({ ok: true, subscribed: true });
    }

    if (action === "test") {
      const user = await requireUser(admin, req);
      if (!user) return json({ ok: false, error: "unauthorized" }, 401);
      let q = admin.from("push_subscriptions").select("*").eq("user_id", user.id);
      if (body.endpoint) q = q.eq("endpoint", String(body.endpoint));
      const { data: subs, error } = await q;
      if (error) throw error;
      if (!subs?.length) return json({ ok: false, error: "no subscription for this device" }, 404);
      const vapid = await getVapid(admin);
      const results = [];
      for (const s of subs) {
        results.push(await sendPush(admin, vapid, s, {
          title: "✔ إشعارات المكتب مفعّلة",
          body: "الجلسات والمهام ستصلك هنا.",
          url: "./#alerts",
          tag: "kb-push-test",
        }));
      }
      return json({ ok: results.includes("sent"), results });
    }

    if (action === "run") {
      const secret = Deno.env.get("PUSH_CRON_SECRET") || "";
      if (!timingSafeEq(req.headers.get("x-cron-secret") || "", secret)) {
        return json({ ok: false, error: "unauthorized" }, 401);
      }
      const { date, hour } = cairoParts();
      let slot: "morning" | "evening" | null =
        hour === 9 ? "morning" : hour === 19 ? "evening" : null;
      const force = body.force === true;
      if (!slot && force && (body.slot === "morning" || body.slot === "evening")) slot = body.slot;
      if (!slot) return json({ ok: true, skipped: true, reason: "outside 09:00/19:00 Africa/Cairo", cairo: { date, hour } });

      const targetDate = force && /^\d{4}-\d{2}-\d{2}$/.test(body.date || "")
        ? body.date
        : slot === "evening" ? addDays(date, 1) : date;
      const slotKey = force
        ? `${targetDate}:${slot}:force:${Date.now()}`
        : `${targetDate}:${slot}`;

      // Claim the slot first: unique slot_key makes duplicate runs no-ops.
      const { error: logErr } = await admin.from("push_log").insert({
        slot_key: slotKey, slot, target_date: targetDate,
      });
      if (logErr) {
        if (logErr.code === "23505") return json({ ok: true, skipped: true, reason: "already sent", slot, targetDate });
        throw logErr;
      }

      const [sessions, cases, tasks] = await Promise.all([
        fetchDataRows(admin, "sessions"),
        fetchDataRows(admin, "cases"),
        fetchDataRows(admin, "tasks"),
      ]);
      const counts = computeCounts(sessions, tasks, slot, targetDate, cases);
      const messages = buildMessages(slot, sessions, cases, tasks, targetDate);

      let sent = 0, failed = 0, gone = 0;
      if (messages.length) {
        const { data: subs, error } = await admin.from("push_subscriptions").select("*");
        if (error) throw error;
        const vapid = await getVapid(admin);
        for (const s of subs || []) {
          for (const msg of messages) {
            const r = await sendPush(admin, vapid, s, msg);
            if (r === "sent") sent++;
            else if (r === "gone") { gone++; break; }
            else failed++;
          }
        }
      }
      await admin.from("push_log").update({
        sessions_count: counts.sessions,
        tasks_count: counts.tasks,
        overdue_count: counts.overdue,
        sent, failed, gone,
      }).eq("slot_key", slotKey);
      return json({ ok: true, slot, targetDate, counts, notifications: messages.length, sent, failed, gone });
    }

    return json({ ok: false, error: `unknown action: ${action}` }, 400);
  } catch (e) {
    return json({ ok: false, error: String((e as Error)?.message || e) }, 500);
  }
}

// @ts-ignore Deno global exists only in the Edge runtime
if (typeof Deno !== "undefined" && import.meta.main) {
  // @ts-ignore Deno global exists only in the Edge runtime
  Deno.serve(handler);
}
