const VERIFY_PATH = "/google87a2585a7264fc7b.html";
const VERIFY_BODY = "google-site-verification: google87a2585a7264fc7b.html";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_PLAYERS = 4;
const MAX_QIDS = 30;
const MAX_AGE = 6 * 60 * 60 * 1000;
const ROUND_MS = 20000;
const BAD = ["kanker", "kut", "hoer", "slet", "eikel", "klootzak", "mongool", "flikker", "idioot", "debiel", "achterlijk", "porno", "fuck", "shit", "bitch", "cunt", "nazi", "neuk", "klere", "godver", "trut", "sukkel", "lul", "seks", "penis", "anus", "homo", "poep", "reet", "kont"];

let schema = null;

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
function fail(code, status = 400) {
  return json({ error: code }, status);
}
function userKey(raw) {
  return String(raw == null ? "" : raw)
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}
function cleanName(raw) {
  if (typeof raw !== "string") return null;
  const name = raw.normalize("NFKC").replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f\ufeff<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);
  if (!name) return null;
  const leet = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", "@": "a", $: "s", "!": "i", "|": "i" };
  const flat = name.toLowerCase().replace(/[0-9@$!|]/g, (c) => leet[c] || c).replace(/[^a-z]/g, "");
  if (!flat) return null;
  for (const word of BAD) if (flat.includes(word)) return null;
  return name;
}
function b64(bytes) {
  let text = "";
  for (const byte of new Uint8Array(bytes)) text += String.fromCharCode(byte);
  return btoa(text);
}
function unb64(text) {
  const raw = atob(text);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
function sameText(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function hashPass(pass, saltText) {
  const salt = saltText ? unb64(saltText) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 30000, hash: "SHA-256" }, key, 256);
  return b64(salt) + "$" + b64(bits);
}
async function checkPass(pass, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  return sameText(await hashPass(pass, parts[0]), stored);
}
const SESSION_AGE = 90 * 24 * 60 * 60 * 1000;
async function makeSession(env, uid) {
  const token = b64(crypto.getRandomValues(new Uint8Array(24))).replace(/[+/=]/g, "").slice(0, 40);
  await env.DB.prepare("INSERT INTO sessions (token, uid, created, seen) VALUES (?,?,?,?)").bind(token, uid, Date.now(), Date.now()).run();
  return token;
}
async function userOf(env, token) {
  if (typeof token !== "string" || token.length < 20 || token.length > 60) return null;
  const row = await env.DB.prepare("SELECT u.id, u.name, u.avatar, s.created FROM sessions s JOIN users u ON u.id = s.uid WHERE s.token = ?").bind(token).first();
  if (!row) return null;
  if (Date.now() - Number(row.created) > SESSION_AGE) {
    await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
    return null;
  }
  const now = Date.now();
  try { await env.DB.prepare("UPDATE sessions SET seen = ? WHERE token = ? AND seen < ?").bind(now, token, now - 30000).run(); } catch {}
  return { id: row.id, name: row.name, avatar: row.avatar || null };
}
function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  let code = "";
  for (const byte of bytes) code += ALPHABET[byte % ALPHABET.length];
  return code;
}
function validCode(value) {
  return typeof value === "string" && /^[A-Z2-9]{5}$/.test(value);
}
async function retry(fn, times) {
  let last = null;
  for (let i = 0; i < times; i++) {
    try { return await fn(); } catch (e) { last = e; await new Promise((r) => setTimeout(r, 150 + i * 150)); }
  }
  throw last;
}
const SCHEMA_VERSION = "14";
function ready(env) {
  if (!schema) {
    schema = (async () => {
      try {
        const done = await env.DB.prepare("SELECT v FROM meta WHERE k = 'schema'").first();
        if (done && done.v === SCHEMA_VERSION) return true;
      } catch {}
      await retry(() => env.DB.batch([
      env.DB.prepare("CREATE TABLE IF NOT EXISTS battles (code TEXT PRIMARY KEY, subject TEXT NOT NULL, qids TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL, rnd INTEGER NOT NULL DEFAULT 0, revealed INTEGER NOT NULL DEFAULT 0, mode TEXT NOT NULL DEFAULT 'quiz', rstart INTEGER NOT NULL DEFAULT 0)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS bplayers (code TEXT NOT NULL, pid TEXT NOT NULL, name TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY (code,pid))"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS banswers (code TEXT NOT NULL, pid TEXT NOT NULL, qi INTEGER NOT NULL, ok INTEGER NOT NULL, at INTEGER NOT NULL DEFAULT 0, pts INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (code,pid,qi))"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, uname TEXT NOT NULL UNIQUE, pass TEXT NOT NULL, created INTEGER NOT NULL)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, uid TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS friends (a TEXT NOT NULL, b TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (a,b))"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS friendreq (from_uid TEXT NOT NULL, to_uid TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (from_uid,to_uid))"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, pair TEXT NOT NULL, from_uid TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0)"),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS msg_pair ON messages (pair, created)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS groups (id TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT NOT NULL, created INTEGER NOT NULL)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS gmembers (gid TEXT NOT NULL, uid TEXT NOT NULL, joined INTEGER NOT NULL, PRIMARY KEY (gid,uid))"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS gmessages (id TEXT PRIMARY KEY, gid TEXT NOT NULL, from_uid TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS greads (gid TEXT NOT NULL, uid TEXT NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (gid,uid))"),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS gmsg_idx ON gmessages (gid, created)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, data TEXT NOT NULL, created INTEGER NOT NULL)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS calls (id TEXT PRIMARY KEY, a TEXT NOT NULL, b TEXT NOT NULL, kind TEXT NOT NULL, offer TEXT, answer TEXT, ice_a TEXT, ice_b TEXT, status TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL, gid TEXT)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS gcalls (gid TEXT PRIMARY KEY, kind TEXT NOT NULL, host TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL, status TEXT NOT NULL)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS gcall_members (gid TEXT NOT NULL, uid TEXT NOT NULL, joined INTEGER NOT NULL, PRIMARY KEY (gid,uid))"),
    ]), 3);
      for (const sql of ["ALTER TABLE battles ADD COLUMN rnd INTEGER NOT NULL DEFAULT 0", "ALTER TABLE battles ADD COLUMN revealed INTEGER NOT NULL DEFAULT 0", "ALTER TABLE battles ADD COLUMN mode TEXT NOT NULL DEFAULT 'quiz'", "ALTER TABLE banswers ADD COLUMN at INTEGER NOT NULL DEFAULT 0", "ALTER TABLE banswers ADD COLUMN pts INTEGER NOT NULL DEFAULT 0", "ALTER TABLE messages ADD COLUMN photo TEXT", "ALTER TABLE gmessages ADD COLUMN photo TEXT", "ALTER TABLE calls ADD COLUMN gid TEXT", "ALTER TABLE battles ADD COLUMN rstart INTEGER NOT NULL DEFAULT 0", "ALTER TABLE users ADD COLUMN avatar TEXT"]) {
        try { await env.DB.prepare(sql).run(); } catch {}
      }
      try {
        const done = await env.DB.prepare("SELECT v FROM meta WHERE k = 'uname2'").first();
        if (!done) {
          const users = await env.DB.prepare("SELECT id, name FROM users").all();
          for (const user of users.results || []) {
            const key = userKey(user.name);
            if (!key) continue;
            try { await env.DB.prepare("UPDATE users SET uname = ? WHERE id = ?").bind(key, user.id).run(); } catch {}
          }
          await env.DB.prepare("INSERT OR REPLACE INTO meta (k, v) VALUES ('uname2','1')").run();
        }
      } catch {}
      try { await env.DB.prepare("INSERT OR REPLACE INTO meta (k, v) VALUES ('schema', ?)").bind(SCHEMA_VERSION).run(); } catch {}
      return true;
    })();
    schema.catch(() => { schema = null; });
  }
  return schema;
}
async function readBody(request, limit = 4000) {
  if (!(request.headers.get("content-type") || "").includes("application/json")) return null;
  const text = await request.text();
  if (text.length > limit) return null;
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}
async function getState(env, code, pid) {
  const battle = await env.DB.prepare("SELECT code, subject, qids, status, rnd, revealed, mode, rstart FROM battles WHERE code = ?").bind(code).first();
  if (!battle) return null;
  const round = Number(battle.rnd) || 0;
  const rstart = Number(battle.rstart) || 0;
  const ends = battle.status === "playing" && rstart ? rstart + ROUND_MS : 0;
  if (battle.status === "playing" && Number(battle.revealed) !== 1 && ends && Date.now() >= ends) {
    await env.DB.prepare("UPDATE battles SET revealed = 1 WHERE code = ? AND status = 'playing' AND revealed = 0").bind(code).run();
    battle.revealed = 1;
  }
  const rows = await env.DB.prepare(
    "SELECT p.pid, p.name, (SELECT COALESCE(SUM(a.pts),0) FROM banswers a WHERE a.code = p.code AND a.pid = p.pid) AS score, (SELECT COUNT(*) FROM banswers a WHERE a.code = p.code AND a.pid = p.pid AND a.qi = ?) AS answered, (SELECT a.ok FROM banswers a WHERE a.code = p.code AND a.pid = p.pid AND a.qi = ?) AS ok, (SELECT a.at FROM banswers a WHERE a.code = p.code AND a.pid = p.pid AND a.qi = ?) AS at, (SELECT a.pts FROM banswers a WHERE a.code = p.code AND a.pid = p.pid AND a.qi = ?) AS pts FROM bplayers p WHERE p.code = ? ORDER BY p.rowid"
  ).bind(round, round, round, round, code).all();
  const revealed = Number(battle.revealed) === 1;
  const players = (rows.results || []).map((r) => {
    const player = { pid: r.pid, name: r.name, score: Number(r.score) || 0, answered: Number(r.answered) || 0 };
    if (revealed) {
      player.ok = Number(r.ok) === 1;
      player.at = Number(r.at) || 0;
      player.pts = Number(r.pts) || 0;
    }
    return player;
  });
  let fastest;
  if (battle.status === "done") {
    const answers = await env.DB.prepare("SELECT pid, qi, at FROM banswers WHERE code = ?").bind(code).all();
    const firsts = new Map();
    for (const row of answers.results || []) {
      const time = Number(row.at) || 0;
      if (!firsts.has(row.qi) || time < firsts.get(row.qi)) firsts.set(row.qi, time);
    }
    const gaps = new Map();
    for (const row of answers.results || []) {
      const gap = Math.max(0, (Number(row.at) || 0) - (firsts.get(row.qi) || 0));
      if (!gaps.has(row.pid)) gaps.set(row.pid, []);
      gaps.get(row.pid).push(gap);
    }
    fastest = players
      .map((p) => {
        const list = gaps.get(p.pid) || [];
        const ms = list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0;
        return { pid: p.pid, name: p.name, ms };
      })
      .sort((a, b) => a.ms - b.ms)
      .slice(0, 3);
  }
  return {
    code: battle.code,
    subject: battle.subject,
    qids: JSON.parse(battle.qids),
    status: battle.status,
    round: Number(battle.rnd) || 0,
    revealed,
    ends,
    mode: battle.mode === "type" ? "type" : "quiz",
    players,
    fastest,
    me: pid || null,
  };
}
async function create(env, body) {
  const name = cleanName(body.name);
  const subject = typeof body.subject === "string" ? body.subject.slice(0, 12) : "";
  if (!name || !/^[a-z]{2,4}$/.test(subject)) return fail("invalid");
  if (!Array.isArray(body.qids) || !body.qids.length || body.qids.length > MAX_QIDS) return fail("invalid");
  const qids = [];
  for (const qid of body.qids) {
    if (typeof qid !== "string" || !/^[a-z]{2,4}:\d{1,3}$/.test(qid)) return fail("invalid");
    qids.push(qid);
  }
  const now = Date.now();
  let code = null;
  for (let i = 0; i < 6 && !code; i++) {
    const candidate = newCode();
    const taken = await env.DB.prepare("SELECT code FROM battles WHERE code = ?").bind(candidate).first();
    if (!taken) code = candidate;
  }
  if (!code) return fail("busy", 503);
  const pid = crypto.randomUUID();
  const mode = body.mode === "type" ? "type" : "quiz";
  await env.DB.batch([
    env.DB.prepare("DELETE FROM battles WHERE created < ?").bind(now - MAX_AGE),
    env.DB.prepare("INSERT INTO battles (code, subject, qids, status, created, mode) VALUES (?,?,?,?,?,?)").bind(code, subject, JSON.stringify(qids), "lobby", now, mode),
    env.DB.prepare("INSERT INTO bplayers (code, pid, name, seen) VALUES (?,?,?,?)").bind(code, pid, name, now),
  ]);
  return json({ pid, state: await getState(env, code, pid) });
}
async function join(env, body) {
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!validCode(code)) return fail("invalid");
  const battle = await env.DB.prepare("SELECT status FROM battles WHERE code = ?").bind(code).first();
  if (!battle) return fail("not_found", 404);
  if (typeof body.pid === "string") {
    const mine = await env.DB.prepare("SELECT pid FROM bplayers WHERE code = ? AND pid = ?").bind(code, body.pid).first();
    if (mine) return json({ pid: mine.pid, state: await getState(env, code, mine.pid) });
  }
  const name = cleanName(body.name);
  if (!name) return fail("invalid_name");
  if (battle.status !== "lobby") return fail("started", 409);
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM bplayers WHERE code = ?").bind(code).first();
  if ((Number(count.n) || 0) >= MAX_PLAYERS) return fail("full", 409);
  const pid = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO bplayers (code, pid, name, seen) VALUES (?,?,?,?)").bind(code, pid, name, Date.now()).run();
  return json({ pid, state: await getState(env, code, pid) });
}
async function start(env, body) {
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const pid = typeof body.pid === "string" ? body.pid : "";
  if (!validCode(code) || !pid) return fail("invalid");
  const battle = await env.DB.prepare("SELECT status FROM battles WHERE code = ?").bind(code).first();
  if (!battle) return fail("not_found", 404);
  const host = await env.DB.prepare("SELECT pid FROM bplayers WHERE code = ? ORDER BY rowid LIMIT 1").bind(code).first();
  if (!host || host.pid !== pid) return fail("not_host", 403);
  if (battle.status === "lobby") {
    await env.DB.prepare("UPDATE battles SET status = 'playing', rnd = 0, revealed = 0, rstart = ? WHERE code = ?").bind(Date.now(), code).run();
    await env.DB.prepare("UPDATE bplayers SET seen = ? WHERE code = ?").bind(Date.now(), code).run();
  }
  return json({ state: await getState(env, code, pid) });
}
async function answer(env, body) {
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const pid = typeof body.pid === "string" ? body.pid : "";
  const ok = body.ok === 1 || body.ok === true ? 1 : 0;
  if (!validCode(code) || !pid) return fail("invalid");
  const battle = await env.DB.prepare("SELECT qids, status, rnd, revealed, rstart FROM battles WHERE code = ?").bind(code).first();
  if (!battle) return fail("not_found", 404);
  if (battle.status !== "playing" || Number(battle.revealed) === 1) return fail("not_playing", 409);
  const round = Number(battle.rnd) || 0;
  if (round >= JSON.parse(battle.qids).length) return fail("not_playing", 409);
  const member = await env.DB.prepare("SELECT pid FROM bplayers WHERE code = ? AND pid = ?").bind(code, pid).first();
  if (!member) return fail("not_member", 403);
  const now = Date.now();
  if (Number(battle.rstart) && now - Number(battle.rstart) > ROUND_MS) return fail("time", 409);
  await env.DB.batch([
    env.DB.prepare("INSERT OR IGNORE INTO banswers (code, pid, qi, ok, at, pts) VALUES (?,?,?,?,?,0)").bind(code, pid, round, ok, now),
    env.DB.prepare("UPDATE bplayers SET seen = ? WHERE code = ? AND pid = ?").bind(now, code, pid),
  ]);
  const mine = await env.DB.prepare("SELECT at FROM banswers WHERE code = ? AND pid = ? AND qi = ?").bind(code, pid, round).first();
  const first = await env.DB.prepare("SELECT MIN(at) AS f FROM banswers WHERE code = ? AND qi = ?").bind(code, round).first();
  let pts = 0;
  if (ok) {
    const gap = Math.max(0, (Number(mine.at) || now) - (Number(first.f) || now));
    pts = Math.max(3, 10 - Math.floor(gap / 1000));
  }
  await env.DB.prepare("UPDATE banswers SET pts = ? WHERE code = ? AND pid = ? AND qi = ?").bind(pts, code, pid, round).run();
  const total = await env.DB.prepare("SELECT COUNT(*) AS n FROM bplayers WHERE code = ?").bind(code).first();
  const answered = await env.DB.prepare("SELECT COUNT(DISTINCT pid) AS n FROM banswers WHERE code = ? AND qi = ?").bind(code, round).first();
  if ((Number(answered.n) || 0) >= (Number(total.n) || 0)) {
    await env.DB.prepare("UPDATE battles SET revealed = 1 WHERE code = ? AND status = 'playing'").bind(code).run();
  }
  return json({ state: await getState(env, code, pid) });
}
async function setMode(env, body) {
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const pid = typeof body.pid === "string" ? body.pid : "";
  const mode = body.mode === "type" ? "type" : "quiz";
  if (!validCode(code) || !pid) return fail("invalid");
  const battle = await env.DB.prepare("SELECT status FROM battles WHERE code = ?").bind(code).first();
  if (!battle) return fail("not_found", 404);
  if (battle.status !== "lobby") return fail("started", 409);
  const host = await env.DB.prepare("SELECT pid FROM bplayers WHERE code = ? ORDER BY rowid LIMIT 1").bind(code).first();
  if (!host || host.pid !== pid) return fail("not_host", 403);
  await env.DB.prepare("UPDATE battles SET mode = ? WHERE code = ?").bind(mode, code).run();
  return json({ state: await getState(env, code, pid) });
}
async function kick(env, body) {
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const pid = typeof body.pid === "string" ? body.pid : "";
  const target = typeof body.target === "string" ? body.target : "";
  if (!validCode(code) || !pid || !target || target === pid) return fail("invalid");
  const battle = await env.DB.prepare("SELECT status FROM battles WHERE code = ?").bind(code).first();
  if (!battle) return fail("not_found", 404);
  if (battle.status !== "lobby") return fail("started", 409);
  const host = await env.DB.prepare("SELECT pid FROM bplayers WHERE code = ? ORDER BY rowid LIMIT 1").bind(code).first();
  if (!host || host.pid !== pid) return fail("not_host", 403);
  const member = await env.DB.prepare("SELECT pid FROM bplayers WHERE code = ? AND pid = ?").bind(code, target).first();
  if (!member) return fail("not_found", 404);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM bplayers WHERE code = ? AND pid = ?").bind(code, target),
    env.DB.prepare("DELETE FROM banswers WHERE code = ? AND pid = ?").bind(code, target),
  ]);
  return json({ state: await getState(env, code, pid) });
}
async function next(env, body) {
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const pid = typeof body.pid === "string" ? body.pid : "";
  if (!validCode(code) || !pid) return fail("invalid");
  const battle = await env.DB.prepare("SELECT qids, status, rnd, revealed FROM battles WHERE code = ?").bind(code).first();
  if (!battle) return fail("not_found", 404);
  const host = await env.DB.prepare("SELECT pid FROM bplayers WHERE code = ? ORDER BY rowid LIMIT 1").bind(code).first();
  if (!host || host.pid !== pid) return fail("not_host", 403);
  if (battle.status !== "playing") return fail("not_playing", 409);
  if (Number(battle.revealed) !== 1) return fail("not_revealed", 409);
  const total = JSON.parse(battle.qids).length;
  const round = (Number(battle.rnd) || 0) + 1;
  const now = Date.now();
  if (round >= total) {
    await env.DB.prepare("UPDATE battles SET status = 'done', rnd = ?, revealed = 0, rstart = 0 WHERE code = ?").bind(round, code).run();
  } else {
    await env.DB.prepare("UPDATE battles SET rnd = ?, revealed = 0, rstart = ? WHERE code = ?").bind(round, now, code).run();
  }
  return json({ state: await getState(env, code, pid) });
}
function pairOf(a, b) {
  return a < b ? a + "|" + b : b + "|" + a;
}
async function socialUser(env, request) {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  return userOf(env, token);
}
async function areFriends(env, me, other) {
  if (typeof other !== "string" || !other || other === me) return false;
  const [a, b] = me < other ? [me, other] : [other, me];
  const row = await env.DB.prepare("SELECT 1 AS ok FROM friends WHERE a = ? AND b = ?").bind(a, b).first();
  return !!row;
}
async function groupsOf(env, me) {
  const rows = await env.DB.prepare(
    "SELECT g.id, g.name, (SELECT COUNT(*) FROM gmembers m WHERE m.gid = g.id) AS n, (SELECT COUNT(*) FROM gmessages x WHERE x.gid = g.id AND x.from_uid <> ? AND x.created > COALESCE((SELECT r.last FROM greads r WHERE r.gid = g.id AND r.uid = ?),0)) AS unread FROM groups g JOIN gmembers m ON m.gid = g.id AND m.uid = ? ORDER BY g.created DESC"
  ).bind(me.id, me.id, me.id).all();
  return (rows.results || []).map((r) => ({ id: r.id, name: r.name, count: Number(r.n) || 0, unread: Number(r.unread) || 0 }));
}
async function groupCreate(env, me, body) {
  let name = typeof body.name === "string" ? body.name.normalize("NFKC").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 30) : "";
  if (!name) name = "Groep";
  const raw = Array.isArray(body.members) ? body.members.slice(0, 30) : [];
  const ids = [];
  for (const entry of raw) {
    const key = userKey(entry);
    if (!key) continue;
    const user = await env.DB.prepare("SELECT id FROM users WHERE uname = ?").bind(key).first();
    if (!user) return json({ error: "user_not_found", name: String(entry).slice(0, 20) }, 404);
    if (!ids.includes(user.id)) ids.push(user.id);
  }
  const others = ids.filter((id) => id !== me.id).slice(0, 14);
  if (!others.length) return fail("empty_group", 409);
  const gid = crypto.randomUUID();
  const statements = [
    env.DB.prepare("INSERT INTO groups (id, name, owner, created) VALUES (?,?,?,?)").bind(gid, name, me.id, Date.now()),
    ...others.map((uid) => env.DB.prepare("INSERT INTO gmembers (gid, uid, joined) VALUES (?,?,?)").bind(gid, uid, Date.now())),
    env.DB.prepare("INSERT INTO gmembers (gid, uid, joined) VALUES (?,?,?)").bind(gid, me.id, Date.now()),
  ];
  await env.DB.batch(statements);
  return json({ group: { id: gid, name } });
}
async function groupAdd(env, me, body) {
  const gid = typeof body.gid === "string" ? body.gid : "";
  if (!gid) return fail("invalid");
  const member = await env.DB.prepare("SELECT 1 AS ok FROM gmembers WHERE gid = ? AND uid = ?").bind(gid, me.id).first();
  if (!member) return fail("not_member", 403);
  const key = userKey(typeof body.name === "string" ? body.name : "");
  if (!key) return fail("invalid");
  const user = await env.DB.prepare("SELECT id FROM users WHERE uname = ?").bind(key).first();
  if (!user) return fail("user_not_found", 404);
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM gmembers WHERE gid = ?").bind(gid).first();
  if ((Number(count.n) || 0) >= 15) return fail("full", 409);
  await env.DB.prepare("INSERT OR IGNORE INTO gmembers (gid, uid, joined) VALUES (?,?,?)").bind(gid, user.id, Date.now()).run();
  return json({ ok: true });
}
async function groupChat(env, me, gid) {
  if (!gid) return fail("invalid");
  const member = await env.DB.prepare("SELECT 1 AS ok FROM gmembers WHERE gid = ? AND uid = ?").bind(gid, me.id).first();
  if (!member) return fail("not_member", 403);
  const group = await env.DB.prepare("SELECT id, name FROM groups WHERE id = ?").bind(gid).first();
  if (!group) return fail("not_found", 404);
  const members = await env.DB.prepare(
    "SELECT u.id, u.name FROM gmembers m JOIN users u ON u.id = m.uid WHERE m.gid = ? ORDER BY u.name COLLATE NOCASE"
  ).bind(gid).all();
  const readsRows = await env.DB.prepare("SELECT uid, last FROM greads WHERE gid = ?").bind(gid).all();
  const reads = new Map((readsRows.results || []).map((r) => [r.uid, Number(r.last) || 0]));
  const rows = await env.DB.prepare(
    "SELECT m.from_uid, m.body, m.created, m.photo, u.name, u.avatar FROM gmessages m JOIN users u ON u.id = m.from_uid WHERE m.gid = ? ORDER BY m.created DESC LIMIT 80"
  ).bind(gid).all();
  await env.DB.prepare("INSERT OR REPLACE INTO greads (gid, uid, last) VALUES (?,?,?)").bind(gid, me.id, Date.now()).run();
  const memberList = (members.results || []).map((r) => ({ id: r.id, name: r.name }));
  return json({
    id: group.id,
    name: group.name,
    members: memberList,
    messages: (rows.results || []).reverse().map((r) => {
      const created = Number(r.created) || 0;
      let seenBy = 0;
      const seenNames = [];
      if (r.from_uid === me.id) {
        for (const member of memberList) if (member.id !== me.id && (reads.get(member.id) || 0) >= created) { seenBy++; seenNames.push(member.name); }
      }
      return { mine: r.from_uid === me.id, name: r.name, avatar: r.avatar || null, body: r.body, created, seenBy, seenNames, photo: r.photo || null };
    }),
  });
}
async function groupSend(env, me, body) {
  const gid = typeof body.gid === "string" ? body.gid : "";
  const text = typeof body.body === "string" ? body.body.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, 500) : "";
  const image = typeof body.image === "string" ? body.image : "";
  if (!gid || (!text && !image)) return fail("invalid");
  const member = await env.DB.prepare("SELECT 1 AS ok FROM gmembers WHERE gid = ? AND uid = ?").bind(gid, me.id).first();
  if (!member) return fail("not_member", 403);
  let photo = null;
  if (image) {
    photo = await savePhoto(env, image);
    if (photo === "bad") return fail("bad_image", 400);
  }
  await env.DB.prepare("INSERT INTO gmessages (id, gid, from_uid, body, created, photo) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(), gid, me.id, text, Date.now(), photo).run();
  await env.DB.prepare("INSERT OR REPLACE INTO greads (gid, uid, last) VALUES (?,?,?)").bind(gid, me.id, Date.now()).run();
  return json({ ok: true });
}
const CALL_TTL = 90 * 1000;
async function groupMember(env, gid, uid) {
  if (gid === "public") return !!(await env.DB.prepare("SELECT 1 AS ok FROM users WHERE id = ?").bind(uid).first());
  return !!(await env.DB.prepare("SELECT 1 AS ok FROM gmembers WHERE gid = ? AND uid = ?").bind(gid, uid).first());
}
async function callRow(env, me, id) {
  if (!id) return null;
  return (await env.DB.prepare("SELECT * FROM calls WHERE id = ? AND (a = ? OR b = ?)").bind(id, me.id, me.id).first()) || null;
}
async function callStart(env, me, body) {
  const to = typeof body.to === "string" ? body.to : "";
  const kind = body.kind === "video" ? "video" : "audio";
  const offer = typeof body.offer === "string" ? body.offer.slice(0, 20000) : "";
  const gid = typeof body.gid === "string" ? body.gid : "";
  if (!to || !offer) return fail("invalid");
  if (gid) {
    if (!(await groupMember(env, gid, me.id)) || !(await groupMember(env, gid, to))) return fail("not_member", 403);
  } else if (!(await areFriends(env, me.id, to))) return fail("not_friend", 403);
  const now = Date.now();
  if (gid) {
    await env.DB.prepare("UPDATE calls SET status = 'end', updated = ? WHERE gid = ? AND status <> 'end' AND ((a = ? AND b = ?) OR (a = ? AND b = ?))").bind(now, gid, me.id, to, to, me.id).run();
  } else {
    await env.DB.prepare("UPDATE calls SET status = 'end', updated = ? WHERE gid IS NULL AND status <> 'end' AND (a = ? OR b = ? OR a = ? OR b = ?)").bind(now, me.id, me.id, to, to).run();
  }
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO calls (id, a, b, kind, offer, answer, ice_a, ice_b, status, created, updated, gid) VALUES (?,?,?,?,?,NULL,'[]','[]','ring',?,?,?)").bind(id, me.id, to, kind, offer, now, now, gid || null).run();
  return json({ id, name: me.name });
}
async function callAccept(env, me, body) {
  const row = await callRow(env, me, typeof body.id === "string" ? body.id : "");
  if (!row || row.b !== me.id) return fail("not_found", 404);
  if (row.status !== "ring") return json({ ok: true });
  const answer = typeof body.answer === "string" ? body.answer.slice(0, 20000) : "";
  if (!answer) return fail("invalid");
  await env.DB.prepare("UPDATE calls SET answer = ?, status = 'live', updated = ? WHERE id = ?").bind(answer, Date.now(), row.id).run();
  return json({ ok: true });
}
async function callIce(env, me, body) {
  const row = await callRow(env, me, typeof body.id === "string" ? body.id : "");
  if (!row) return fail("not_found", 404);
  const ice = typeof body.ice === "string" ? body.ice.slice(0, 4000) : "";
  if (!ice) return fail("invalid");
  const col = row.a === me.id ? "ice_a" : "ice_b";
  let list = [];
  try { list = JSON.parse(row[col] || "[]"); } catch { list = []; }
  if (!Array.isArray(list)) list = [];
  if (list.length > 80) return json({ ok: true });
  list.push(ice);
  await env.DB.prepare("UPDATE calls SET " + col + " = ?, updated = ? WHERE id = ?").bind(JSON.stringify(list), Date.now(), row.id).run();
  return json({ ok: true });
}
async function callHang(env, me, body) {
  const row = await callRow(env, me, typeof body.id === "string" ? body.id : "");
  if (!row) return json({ ok: true });
  await env.DB.prepare("UPDATE calls SET status = 'end', updated = ? WHERE id = ?").bind(Date.now(), row.id).run();
  return json({ ok: true });
}
async function callGet(env, me) {
  const now = Date.now();
  const [rows, grows] = await Promise.all([
    env.DB.prepare("SELECT c.*, u.name AS from_name FROM calls c JOIN users u ON u.id = c.a WHERE (c.a = ? OR c.b = ?) AND c.status <> 'end' AND c.updated > ? ORDER BY c.created").bind(me.id, me.id, now - CALL_TTL).all(),
    env.DB.prepare("SELECT c.gid, c.kind, c.host, c.status, c.updated, COALESCE(g.name, 'Public chat') AS gname, u.name AS host_name, (SELECT COUNT(*) FROM gcall_members x WHERE x.gid = c.gid) AS n, (SELECT 1 FROM gcall_members x WHERE x.gid = c.gid AND x.uid = ?) AS joined FROM gcalls c LEFT JOIN groups g ON g.id = c.gid JOIN users u ON u.id = c.host WHERE c.status <> 'end' AND c.updated > ? AND (c.gid = 'public' OR EXISTS (SELECT 1 FROM gmembers m WHERE m.gid = c.gid AND m.uid = ?))").bind(me.id, now - CALL_TTL, me.id).all(),
  ]);
  const calls = [];
  for (const row of rows.results || []) {
    if (now - Number(row.updated) > 4000) await env.DB.prepare("UPDATE calls SET updated = ? WHERE id = ?").bind(now, row.id).run();
    const mine = row.a === me.id;
    let ice = [];
    try { ice = JSON.parse((mine ? row.ice_b : row.ice_a) || "[]"); } catch { ice = []; }
    calls.push({
      id: row.id,
      gid: row.gid || null,
      kind: row.kind,
      status: row.status,
      incoming: !mine && row.status === "ring",
      mine,
      other: mine ? row.b : row.a,
      name: row.from_name,
      offer: mine ? null : row.offer,
      answer: mine ? row.answer : null,
      ice: Array.isArray(ice) ? ice : [],
    });
  }
  const groups = [];
  const gids = (grows.results || []).map((g) => g.gid);
  let memRows = [];
  if (gids.length) {
    const mem = await env.DB.prepare("SELECT m.gid, m.uid, u.name FROM gcall_members m JOIN users u ON u.id = m.uid WHERE m.gid IN (" + gids.map(() => "?").join(",") + ")").bind(...gids).all();
    memRows = mem.results || [];
  }
  for (const g of grows.results || []) {
    if (now - Number(g.updated) > 4000) await env.DB.prepare("UPDATE gcalls SET updated = ? WHERE gid = ?").bind(now, g.gid).run();
    const mem = { results: memRows.filter((m) => m.gid === g.gid) };
    groups.push({
      gid: g.gid,
      kind: g.kind,
      host: g.host,
      hostName: g.host_name || "",
      name: g.gname || "",
      status: g.status,
      joined: Number(g.joined) === 1,
      count: Number(g.n) || 0,
      members: (mem.results || []).map((m) => ({ id: m.uid, name: m.name })),
    });
  }
  return json({ calls, groups });
}
async function groupCallStart(env, me, body) {
  const gid = typeof body.gid === "string" ? body.gid : "";
  const kind = body.kind === "video" ? "video" : "audio";
  if (!gid) return fail("invalid");
  if (!(await groupMember(env, gid, me.id))) return fail("not_member", 403);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM gcall_members WHERE gid = ?").bind(gid),
    env.DB.prepare("DELETE FROM gcalls WHERE gid = ?").bind(gid),
    env.DB.prepare("UPDATE calls SET status = 'end', updated = ? WHERE gid = ?").bind(now, gid),
  ]);
  await env.DB.prepare("INSERT INTO gcalls (gid, kind, host, created, updated, status) VALUES (?,?,?,?,?,'ring')").bind(gid, kind, me.id, now, now).run();
  await env.DB.prepare("INSERT INTO gcall_members (gid, uid, joined) VALUES (?,?,?)").bind(gid, me.id, now).run();
  return json({ ok: true, gid });
}
async function groupCallJoin(env, me, body) {
  const gid = typeof body.gid === "string" ? body.gid : "";
  if (!gid) return fail("invalid");
  if (!(await groupMember(env, gid, me.id))) return fail("not_member", 403);
  const call = await env.DB.prepare("SELECT gid FROM gcalls WHERE gid = ? AND status <> 'end'").bind(gid).first();
  if (!call) return fail("not_found", 404);
  const now = Date.now();
  await env.DB.prepare("INSERT OR IGNORE INTO gcall_members (gid, uid, joined) VALUES (?,?,?)").bind(gid, me.id, now).run();
  await env.DB.prepare("UPDATE gcalls SET status = 'live', updated = ? WHERE gid = ?").bind(now, gid).run();
  return json({ ok: true });
}
async function groupCallLeave(env, me, body) {
  const gid = typeof body.gid === "string" ? body.gid : "";
  if (!gid) return fail("invalid");
  const now = Date.now();
  await env.DB.prepare("DELETE FROM gcall_members WHERE gid = ? AND uid = ?").bind(gid, me.id).run();
  await env.DB.prepare("UPDATE calls SET status = 'end', updated = ? WHERE gid = ? AND (a = ? OR b = ?)").bind(now, gid, me.id, me.id).run();
  const left = await env.DB.prepare("SELECT COUNT(*) AS n FROM gcall_members WHERE gid = ?").bind(gid).first();
  if (!left || Number(left.n) === 0) await env.DB.prepare("DELETE FROM gcalls WHERE gid = ?").bind(gid).run();
  return json({ ok: true });
}
async function socialState(env, me) {
  const friends = await env.DB.prepare(
    "SELECT u.id, u.name, u.avatar, EXISTS(SELECT 1 FROM sessions s WHERE s.uid = u.id AND s.seen > ?) AS online FROM friends f JOIN users u ON (u.id = f.a OR u.id = f.b) WHERE (f.a = ? OR f.b = ?) AND u.id <> ? ORDER BY u.name COLLATE NOCASE"
  ).bind(Date.now() - 90000, me.id, me.id, me.id).all();
  const unread = await env.DB.prepare("SELECT from_uid AS who, COUNT(*) AS n FROM messages WHERE seen = 0 AND from_uid <> ? GROUP BY from_uid").bind(me.id).all();
  const counts = new Map((unread.results || []).map((r) => [r.who, Number(r.n) || 0]));
  const list = (friends.results || []).map((f) => ({ id: f.id, name: f.name, avatar: f.avatar || null, unread: counts.get(f.id) || 0, online: Number(f.online) === 1 }));
  const requests = await env.DB.prepare(
    "SELECT u.id, u.name, u.avatar FROM friendreq r JOIN users u ON u.id = r.from_uid WHERE r.to_uid = ? ORDER BY r.created"
  ).bind(me.id).all();
  const sent = await env.DB.prepare(
    "SELECT u.name FROM friendreq r JOIN users u ON u.id = r.to_uid WHERE r.from_uid = ? ORDER BY r.created"
  ).bind(me.id).all();
  return json({
    me: { id: me.id, name: me.name, avatar: me.avatar || null },
    friends: list,
    requests: (requests.results || []).map((r) => ({ id: r.id, name: r.name, avatar: r.avatar || null })),
    sent: (sent.results || []).map((r) => r.name),
    groups: await groupsOf(env, me),
  });
}
async function socialAsk(env, me, body) {
  const raw = typeof body.name === "string" ? body.name.trim().slice(0, 20) : "";
  if (!raw) return fail("invalid");
  const target = await env.DB.prepare("SELECT id, name FROM users WHERE uname = ?").bind(userKey(raw)).first();
  if (!target) return fail("user_not_found", 404);
  if (target.id === me.id) return fail("self", 409);
  const [a, b] = me.id < target.id ? [me.id, target.id] : [target.id, me.id];
  const friend = await env.DB.prepare("SELECT 1 AS ok FROM friends WHERE a = ? AND b = ?").bind(a, b).first();
  if (friend) return fail("already", 409);
  const back = await env.DB.prepare("SELECT 1 AS ok FROM friendreq WHERE from_uid = ? AND to_uid = ?").bind(target.id, me.id).first();
  if (back) {
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO friends (a, b, created) VALUES (?,?,?)").bind(a, b, Date.now()),
      env.DB.prepare("DELETE FROM friendreq WHERE (from_uid = ? AND to_uid = ?) OR (from_uid = ? AND to_uid = ?)").bind(me.id, target.id, target.id, me.id),
    ]);
    return json({ ok: true, now: true });
  }
  await env.DB.prepare("INSERT OR IGNORE INTO friendreq (from_uid, to_uid, created) VALUES (?,?,?)").bind(me.id, target.id, Date.now()).run();
  return json({ ok: true, sent: target.name });
}
async function socialReply(env, me, body) {
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return fail("invalid");
  const ask = await env.DB.prepare("SELECT from_uid FROM friendreq WHERE from_uid = ? AND to_uid = ?").bind(id, me.id).first();
  if (!ask) return fail("not_found", 404);
  await env.DB.prepare("DELETE FROM friendreq WHERE from_uid = ? AND to_uid = ?").bind(id, me.id).run();
  if (body.accept === true) {
    const [a, b] = me.id < id ? [me.id, id] : [id, me.id];
    await env.DB.prepare("INSERT OR IGNORE INTO friends (a, b, created) VALUES (?,?,?)").bind(a, b, Date.now()).run();
  }
  return json({ ok: true });
}
async function savePhoto(env, image) {
  if (typeof image !== "string" || !image) return null;
  if (image.indexOf("data:image/") !== 0 || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > 400000) return "bad";
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO photos (id, data, created) VALUES (?,?,?)").bind(id, image, Date.now()).run();
  return id;
}
async function profileAvatar(env, me, body) {
  const image = typeof body.image === "string" ? body.image : "";
  if (!image) {
    const old = await env.DB.prepare("SELECT avatar FROM users WHERE id = ?").bind(me.id).first();
    await env.DB.prepare("UPDATE users SET avatar = NULL WHERE id = ?").bind(me.id).run();
    if (old && old.avatar) { try { await env.DB.prepare("DELETE FROM photos WHERE id = ?").bind(old.avatar).run(); } catch {} }
    return json({ ok: true, avatar: null });
  }
  const id = await savePhoto(env, image);
  if (id === "bad") return fail("bad_image", 400);
  const old = await env.DB.prepare("SELECT avatar FROM users WHERE id = ?").bind(me.id).first();
  await env.DB.prepare("UPDATE users SET avatar = ? WHERE id = ?").bind(id, me.id).run();
  if (old && old.avatar) { try { await env.DB.prepare("DELETE FROM photos WHERE id = ?").bind(old.avatar).run(); } catch {} }
  return json({ ok: true, avatar: id });
}
async function socialPhoto(env, id) {
  if (!id) return fail("invalid");
  const row = await env.DB.prepare("SELECT data FROM photos WHERE id = ?").bind(id).first();
  if (!row) return fail("not_found", 404);
  const m = String(row.data).match(/^data:(image\/[a-z+]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return fail("invalid", 500);
  const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
  return new Response(bytes, { headers: { "content-type": m[1], "cache-control": "private, max-age=3600" } });
}
async function socialSend(env, me, body) {
  const to = typeof body.to === "string" ? body.to : "";
  const text = typeof body.body === "string" ? body.body.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, 500) : "";
  const image = typeof body.image === "string" ? body.image : "";
  if (!to || (!text && !image)) return fail("invalid");
  if (!(await areFriends(env, me.id, to))) return fail("not_friend", 403);
  let photo = null;
  if (image) {
    photo = await savePhoto(env, image);
    if (photo === "bad") return fail("bad_image", 400);
  }
  await env.DB.prepare("INSERT INTO messages (id, pair, from_uid, body, created, seen, photo) VALUES (?,?,?,?,?,0,?)")
    .bind(crypto.randomUUID(), pairOf(me.id, to), me.id, text, Date.now(), photo).run();
  return json({ ok: true });
}
async function socialClear(env, me, body) {
  const withId = typeof body.with === "string" ? body.with : "";
  if (!withId || !(await areFriends(env, me.id, withId))) return fail("not_friend", 403);
  await env.DB.prepare("DELETE FROM messages WHERE pair = ?").bind(pairOf(me.id, withId)).run();
  return json({ ok: true });
}
async function publicChat(env, me) {
  const rows = await env.DB.prepare("SELECT m.from_uid, m.body, m.created, m.photo, u.name, u.avatar FROM gmessages m JOIN users u ON u.id = m.from_uid WHERE m.gid = 'public' ORDER BY m.created DESC LIMIT 80").all();
  return json({
    messages: (rows.results || []).reverse().map((r) => ({ mine: r.from_uid === me.id, name: r.name, avatar: r.avatar || null, body: r.body, created: Number(r.created) || 0, photo: r.photo || null })),
  });
}
async function publicSend(env, me, body) {
  const text = typeof body.body === "string" ? body.body.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, 500) : "";
  const image = typeof body.image === "string" ? body.image : "";
  if (!text && !image) return fail("invalid");
  let photo = null;
  if (image) {
    photo = await savePhoto(env, image);
    if (photo === "bad") return fail("bad_image", 400);
  }
  await env.DB.prepare("INSERT INTO gmessages (id, gid, from_uid, body, created, photo) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(), "public", me.id, text, Date.now(), photo).run();
  return json({ ok: true });
}
async function groupClear(env, me, body) {
  const gid = typeof body.gid === "string" ? body.gid : "";
  if (!gid) return fail("invalid");
  const member = await env.DB.prepare("SELECT 1 AS ok FROM gmembers WHERE gid = ? AND uid = ?").bind(gid, me.id).first();
  if (!member) return fail("not_member", 403);
  await env.DB.prepare("DELETE FROM gmessages WHERE gid = ?").bind(gid).run();
  await env.DB.prepare("DELETE FROM greads WHERE gid = ?").bind(gid).run();
  await env.DB.prepare("INSERT OR REPLACE INTO greads (gid, uid, last) VALUES (?,?,?)").bind(gid, me.id, Date.now()).run();
  return json({ ok: true });
}
async function groupLeave(env, me, body) {
  const gid = typeof body.gid === "string" ? body.gid : "";
  if (!gid) return fail("invalid");
  const member = await env.DB.prepare("SELECT 1 AS ok FROM gmembers WHERE gid = ? AND uid = ?").bind(gid, me.id).first();
  if (!member) return fail("not_member", 403);
  await env.DB.prepare("DELETE FROM gmembers WHERE gid = ? AND uid = ?").bind(gid, me.id).run();
  await env.DB.prepare("DELETE FROM greads WHERE gid = ? AND uid = ?").bind(gid, me.id).run();
  const left = await env.DB.prepare("SELECT COUNT(*) AS n FROM gmembers WHERE gid = ?").bind(gid).first();
  if (!left || Number(left.n) === 0) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM gmessages WHERE gid = ?").bind(gid),
      env.DB.prepare("DELETE FROM greads WHERE gid = ?").bind(gid),
      env.DB.prepare("DELETE FROM groups WHERE id = ?").bind(gid),
    ]);
  }
  return json({ ok: true });
}
async function socialChat(env, me, withId) {
  if (!withId || !(await areFriends(env, me.id, withId))) return fail("not_friend", 403);
  const pair = pairOf(me.id, withId);
  const rows = await env.DB.prepare("SELECT from_uid, body, created, seen, photo FROM messages WHERE pair = ? ORDER BY created DESC LIMIT 60").bind(pair).all();
  await env.DB.prepare("UPDATE messages SET seen = 1 WHERE pair = ? AND from_uid <> ? AND seen = 0").bind(pair, me.id).run();
  const messages = (rows.results || []).reverse().map((r) => ({ mine: r.from_uid === me.id, body: r.body, created: Number(r.created) || 0, seen: Number(r.seen) === 1, photo: r.photo || null }));
  const other = await env.DB.prepare("SELECT name, avatar FROM users WHERE id = ?").bind(withId).first();
  return json({ messages, name: other ? other.name : "", avatar: other ? other.avatar || null : null });
}
async function register(env, body) {
  const name = cleanName(body.name);
  const pass = typeof body.pass === "string" ? body.pass : "";
  if (!name || name.length < 2) return fail("invalid_name");
  if (pass.length < 6 || pass.length > 100) return fail("weak_pass");
  const uname = userKey(name);
  if (!uname) return fail("invalid_name");
  const taken = await env.DB.prepare("SELECT id FROM users WHERE uname = ?").bind(uname).first();
  if (taken) return fail("name_taken", 409);
  const id = crypto.randomUUID();
  const hash = await hashPass(pass);
  try {
    await env.DB.prepare("INSERT INTO users (id, name, uname, pass, created) VALUES (?,?,?,?,?)").bind(id, name, uname, hash, Date.now()).run();
  } catch {
    return fail("name_taken", 409);
  }
  const token = await makeSession(env, id);
  return json({ token, user: { id, name, avatar: null } });
}
async function login(env, body) {
  const name = userKey(typeof body.name === "string" ? body.name : "");
  const pass = typeof body.pass === "string" ? body.pass : "";
  if (!name || !pass) return fail("invalid");
  const row = await env.DB.prepare("SELECT id, name, pass, avatar FROM users WHERE uname = ?").bind(name).first();
  if (!row || !(await checkPass(pass, row.pass))) return fail("wrong_login", 401);
  const token = await makeSession(env, row.id);
  return json({ token, user: { id: row.id, name: row.name, avatar: row.avatar || null } });
}
async function logout(env, body) {
  const token = typeof body.token === "string" ? body.token : "";
  if (token) await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
  return json({ ok: true });
}
async function api(request, env) {
  const url = new URL(request.url);
  const isAuth = url.pathname.startsWith("/api/auth/");
  const isPub = url.pathname.startsWith("/api/public/");
  const isSocial = url.pathname.startsWith("/api/social/") || url.pathname.startsWith("/api/group/") || url.pathname.startsWith("/api/profile/") || isPub;
  const isGroup = url.pathname.startsWith("/api/group/");
  const isCall = url.pathname.startsWith("/api/call/");
  const isState = url.pathname === "/api/battle/state";
  if (!isState && !isAuth && !isSocial && !isCall && !url.pathname.startsWith("/api/battle/")) return null;
  if (isCall) {
    if (request.method === "POST") {
      const origin = request.headers.get("origin");
      if (origin && origin !== url.origin) return fail("origin", 403);
    }
    await ready(env);
    const me = await socialUser(env, request);
    if (!me) return fail("login", 401);
    if (request.method === "GET") {
      if (url.pathname === "/api/call/state") return callGet(env, me);
      return fail("not_found", 404);
    }
    if (request.method !== "POST") return fail("method", 405);
    const cbody = await readBody(request, 60000);
    if (!cbody) return fail("invalid");
    if (url.pathname === "/api/call/group/start") return groupCallStart(env, me, cbody);
    if (url.pathname === "/api/call/group/join") return groupCallJoin(env, me, cbody);
    if (url.pathname === "/api/call/group/leave") return groupCallLeave(env, me, cbody);
    if (url.pathname === "/api/call/start") return callStart(env, me, cbody);
    if (url.pathname === "/api/call/accept") return callAccept(env, me, cbody);
    if (url.pathname === "/api/call/ice") return callIce(env, me, cbody);
    if (url.pathname === "/api/call/end") return callHang(env, me, cbody);
    return fail("not_found", 404);
  }
  if (isSocial) {
    if (request.method === "POST") {
      const origin = request.headers.get("origin");
      if (origin && origin !== url.origin) return fail("origin", 403);
    }
    await ready(env);
    const me = await socialUser(env, request);
    if (!me) return fail("login", 401);
    if (isPub) {
      if (request.method === "GET") {
        if (url.pathname === "/api/public/chat") return publicChat(env, me);
        return fail("not_found", 404);
      }
      if (request.method !== "POST") return fail("method", 405);
      const pbody = await readBody(request, 600000);
      if (!pbody) return fail("invalid");
      if (url.pathname === "/api/public/send") return publicSend(env, me, pbody);
      return fail("not_found", 404);
    }
    if (isGroup) {
      if (request.method === "GET") {
        if (url.pathname === "/api/group/chat") return groupChat(env, me, url.searchParams.get("gid") || "");
        return fail("not_found", 404);
      }
      if (request.method !== "POST") return fail("method", 405);
      const gbody = await readBody(request, 600000);
      if (!gbody) return fail("invalid");
      if (url.pathname === "/api/group/create") return groupCreate(env, me, gbody);
      if (url.pathname === "/api/group/add") return groupAdd(env, me, gbody);
      if (url.pathname === "/api/group/send") return groupSend(env, me, gbody);
      if (url.pathname === "/api/group/leave") return groupLeave(env, me, gbody);
      if (url.pathname === "/api/group/clear") return groupClear(env, me, gbody);
      return fail("not_found", 404);
    }
    if (request.method === "GET") {
      if (url.pathname === "/api/social/state") return socialState(env, me);
      if (url.pathname === "/api/social/chat") return socialChat(env, me, url.searchParams.get("with") || "");
      if (url.pathname === "/api/social/photo") return socialPhoto(env, url.searchParams.get("id") || "");
      return fail("not_found", 404);
    }
    if (request.method !== "POST") return fail("method", 405);
    const sbody = await readBody(request, 600000);
    if (!sbody) return fail("invalid");
    if (url.pathname === "/api/profile/avatar") return profileAvatar(env, me, sbody);
    if (url.pathname === "/api/social/ask") return socialAsk(env, me, sbody);
    if (url.pathname === "/api/social/reply") return socialReply(env, me, sbody);
    if (url.pathname === "/api/social/send") return socialSend(env, me, sbody);
    if (url.pathname === "/api/social/clear") return socialClear(env, me, sbody);
    return fail("not_found", 404);
  }
  if (isAuth) {
    if (url.pathname === "/api/auth/me") {
      if (request.method !== "GET") return fail("method", 405);
      await ready(env);
      const user = await userOf(env, url.searchParams.get("token") || "");
      return user ? json({ user }) : fail("login", 401);
    }
    if (request.method !== "POST") return fail("method", 405);
    const origin = request.headers.get("origin");
    if (origin && origin !== url.origin) return fail("origin", 403);
    const body = await readBody(request);
    if (!body) return fail("invalid");
    await ready(env);
    if (url.pathname === "/api/auth/register") return register(env, body);
    if (url.pathname === "/api/auth/login") return login(env, body);
    if (url.pathname === "/api/auth/logout") return logout(env, body);
    return fail("not_found", 404);
  }
  if (isState) {
    if (request.method !== "GET") return fail("method", 405);
    const code = (url.searchParams.get("code") || "").trim().toUpperCase();
    if (!validCode(code)) return fail("invalid");
    await ready(env);
    const state = await getState(env, code, url.searchParams.get("pid") || null);
    return state ? json(state) : fail("not_found", 404);
  }
  if (request.method !== "POST") return fail("method", 405);
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return fail("origin", 403);
  const body = await readBody(request);
  if (!body) return fail("invalid");
  await ready(env);
  if (url.pathname === "/api/battle/create") return create(env, body);
  if (url.pathname === "/api/battle/join") return join(env, body);
  if (url.pathname === "/api/battle/start") return start(env, body);
  if (url.pathname === "/api/battle/answer") return answer(env, body);
  if (url.pathname === "/api/battle/next") return next(env, body);
  if (url.pathname === "/api/battle/mode") return setMode(env, body);
  if (url.pathname === "/api/battle/kick") return kick(env, body);
  return fail("not_found", 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === VERIFY_PATH) {
      return new Response(VERIFY_BODY, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=600",
        },
      });
    }
    if (url.pathname.startsWith("/api/battle/") || url.pathname.startsWith("/api/auth/") || url.pathname.startsWith("/api/social/") || url.pathname.startsWith("/api/group/") || url.pathname.startsWith("/api/public/") || url.pathname.startsWith("/api/call/")) {
      try {
        const response = await api(request, env);
        if (response) return response;
      } catch {
        return fail("server", 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
