const express = require("express"), fs = require("fs"), path = require("path");
const app = express();
app.use(express.json({ limit: "300kb" }));
const DIR = process.env.DATA_DIR || path.join(__dirname, "data");
fs.mkdirSync(DIR, { recursive: true });
const F = path.join(DIR, "db.json");
let db = { test: null, results: [] };
try { db = JSON.parse(fs.readFileSync(F, "utf8")); } catch {}
const save = () => fs.writeFile(F, JSON.stringify(db), () => {});
const PASS = process.env.TEACHER_PASSWORD || "teacher123";
if (!process.env.TEACHER_PASSWORD) console.warn("TEACHER_PASSWORD тохируулаагүй байна! Түр нууц үг: teacher123");
const auth = (q, s, n) => (q.get("x-pass") === PASS ? n() : s.status(401).json({ error: "auth" }));
const num = x => Math.max(0, Math.min(1000, +x || 0));

app.post("/api/login", auth, (q, s) => s.json({ ok: 1 }));
app.get("/api/test", (q, s) => s.json(db.test || {}));
app.put("/api/test", auth, (q, s) => {
  const { title, qs } = q.body || {};
  if (typeof qs !== "string") return s.sendStatus(400);
  db.test = { title: String(title || "").slice(0, 120), qs, at: new Date().toISOString() };
  save(); s.json({ ok: 1 });
});
app.post("/api/results", (q, s) => {
  const b = q.body || {};
  const r = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: String(b.name || "").slice(0, 60), cls: String(b.cls || "").slice(0, 20),
    title: String(b.title || "").slice(0, 120),
    score: num(b.score), total: num(b.total), secs: num(b.secs), by: {},
    weak: (Array.isArray(b.weak) ? b.weak : []).slice(0, 20).map(x => String(x).slice(0, 40)),
    at: new Date().toISOString()
  };
  const by = b.by && typeof b.by === "object" ? b.by : {};
  for (const [k, v] of Object.entries(by).slice(0, 20)) r.by[k.slice(0, 40)] = { c: num(v && v.c), n: num(v && v.n) };
  db.results.push(r);
  if (db.results.length > 5000) db.results.shift();
  save(); s.json({ ok: 1 });
});
app.get("/api/results", auth, (q, s) => s.json(db.results));
app.use(express.static(path.join(__dirname, "public")));
app.listen(process.env.PORT || 3000, () => console.log("Ажиллаж байна"));
