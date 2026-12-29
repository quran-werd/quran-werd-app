// Seeds the LOCAL in-memory backend (http://127.0.0.1:3100 only) for the mock user.
// Usage: node seed-local.js memorizations   -> add saved ranges (no plan)
//        node seed-local.js plan           -> also generate a revision plan
//        node seed-local.js status         -> print counts only
const BASE = "http://127.0.0.1:3100";
const mode = process.argv[2] || "status";

async function api(method, p, token, body) {
  const res = await fetch(BASE + p, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

(async () => {
  const h = await api("GET", "/health");
  console.log("[seed] health", h.status, JSON.stringify(h.json));
  if (h.status !== 200) process.exit(1);
  const idToken = "mock:" + Buffer.from(JSON.stringify({ googleId: "dev-1", email: "dev@example.com", name: "Dev User" })).toString("base64");
  const login = await api("POST", "/auth/google", null, { idToken });
  const token = login.json && login.json.data && login.json.data.token;
  console.log("[seed] mock login status", login.status, token ? "(token received)" : "(no token)");
  if (!token) process.exit(1);

  if (mode === "memorizations" || mode === "plan") {
    const ranges = [
      { surah: 1, from: 1, to: 7 },
      { surah: 112, from: 1, to: 4 },
      { surah: 113, from: 1, to: 5 },
      { surah: 114, from: 1, to: 6 },
      { surah: 67, from: 1, to: 30 },
      { surah: 78, from: 1, to: 40 },
      { surah: 36, from: 1, to: 83 },
    ];
    const add = await api("POST", "/memorizations/ranges", token, { ranges });
    console.log("[seed] add ranges status", add.status);
  }
  if (mode === "plan") {
    const gen = await api("POST", "/revision-plan/generate", token, { dailyCapacity: 2 });
    console.log("[seed] generate plan status", gen.status);
  }
  const mem = await api("GET", "/memorizations", token);
  const plan = await api("GET", "/revision-plan", token);
  const cur = await api("GET", "/revision-plan/current", token);
  const rangesObj = mem.json && mem.json.data && mem.json.data.ranges;
  console.log("[seed] memorizations status", mem.status, "surahs:", rangesObj ? Object.keys(rangesObj).length : "?");
  console.log("[seed] plan status", plan.status, JSON.stringify(plan.json).slice(0, 300));
  console.log("[seed] current werd status", cur.status, JSON.stringify(cur.json).slice(0, 400));
})().catch((e) => { console.error("[seed] error", e); process.exit(1); });
