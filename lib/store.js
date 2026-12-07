// 저장소: Supabase 환경변수가 있으면 Supabase, 없으면 데모용 메모리 저장소.
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

export const TABLES = ['students', 'attendance', 'plans', 'sessions', 'notices', 'questions', 'question_images', 'guards', 'curriculum', 'settings'];

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_KEY; // publishable(anon) 키. 데이터는 app_q 함수로만 접근
const secret = process.env.APP_DB_SECRET; // DB의 private.app_secret 해시와 맞아야 함
export const DEMO = !(url && key && secret);

function supa() {
  if (!globalThis.__supa) {
    globalThis.__supa = createClient(url, key, { auth: { persistSession: false } });
  }
  return globalThis.__supa;
}

async function rpc(op, table, { filter = {}, row = null, id = null } = {}) {
  const { data, error } = await supa().rpc('app_q', {
    p_secret: secret, p_op: op, p_table: table, p_filter: filter, p_row: row, p_id: id,
  });
  if (error) throw new Error(`${table}: ${error.message}`);
  return data;
}

function mem() {
  if (!globalThis.__mem) {
    globalThis.__mem = Object.fromEntries(TABLES.map((t) => [t, []]));
    globalThis.__memSeeded = false;
  }
  return globalThis.__mem;
}

function match(row, q = {}) {
  for (const [k, v] of Object.entries(q.eq || {})) if (row[k] !== v) return false;
  for (const [k, v] of Object.entries(q.gte || {})) if (!(row[k] >= v)) return false;
  for (const [k, v] of Object.entries(q.lte || {})) if (!(row[k] <= v)) return false;
  for (const [k, v] of Object.entries(q.isNull || {})) if ((row[k] == null) !== v) return false;
  return true;
}

export async function list(table, q = {}) {
  if (DEMO) {
    await seedIfNeeded();
    let rows = mem()[table].filter((r) => match(r, q)).map((r) => ({ ...r }));
    if (q.order) {
      const [col, dir] = q.order;
      rows.sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (dir === 'desc' ? -1 : 1));
    }
    if (q.limit) rows = rows.slice(0, q.limit);
    return rows;
  }
  return (await rpc('list', table, { filter: q })) || [];
}

export async function one(table, q) {
  const rows = await list(table, { ...q, limit: 1 });
  return rows[0] || null;
}

export async function insert(table, row) {
  if (DEMO) {
    await seedIfNeeded();
    const r = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...row };
    mem()[table].push(r);
    return { ...r };
  }
  return rpc('insert', table, { row });
}

export async function update(table, id, patch) {
  if (DEMO) {
    const r = mem()[table].find((x) => x.id === id);
    if (!r) return null;
    Object.assign(r, patch);
    return { ...r };
  }
  return rpc('update', table, { row: patch, id });
}

// ---- 데모 데이터 ----
async function seedIfNeeded() {
  mem();
  if (globalThis.__memSeeded) return;
  globalThis.__memSeeded = true;
  const { seedDemo } = await import('./demo.js');
  seedDemo(mem());
  // 로컬 화면 점검용: 실제 DB에서 내보낸 학생 기록 JSON을 데모에 얹음 (DEMO_IMPORT=파일 경로, PIN은 1234)
  if (process.env.DEMO_IMPORT) {
    const fs = await import('fs');
    const { hashPin } = await import('./auth.js');
    const j = JSON.parse(fs.readFileSync(process.env.DEMO_IMPORT, 'utf8'));
    for (const [t, rows] of Object.entries(j)) for (const r of rows || []) mem()[t].push(t === 'students' ? { ...r, pin_hash: hashPin('1234'), seat: 0 } : r);
  }
}
