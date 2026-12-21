/*
 * Kiểm tra cấp độ từ vựng theo danh sách chính thức của Cambridge English
 * (Pre A1 Starters + A1 Movers = A1, A2 Flyers + A2 Key = A2, B1 Preliminary = B1).
 * Cần file tools/cambridge/levels.json — tạo bằng:  python3 tools/cambridge/fetch.py
 * Không có file đó thì mọi kiểm tra Cambridge được bỏ qua.
 *
 * Quy tắc (chủ đề chung):
 *   A1  : từ Starters/Movers, hoặc từ A2 rất thông dụng (Zipf ≥ 4.8, vd money, office)
 *   A2  : từ Flyers / A2 Key
 *   B1  : từ B1 Preliminary, hoặc từ thông dụng mà danh sách bỏ sót (Zipf ≥ 4.0, vd promise)
 *   Từ phái sinh / từ ghép của từ có trong danh sách (rain → rainy, sun + light) xếp cao hơn gốc 1 bậc.
 *   B2+ : không được là từ đã có ở A1–B1 (quá dễ)
 *   Cụm từ không có trong danh sách: chỉ chặn "quá khó" (thành phần khó hơn cấp).
 * Chủ đề IELTS (B1–C2): chỉ chặn "quá dễ" (từ A1/A2; từ B1 chỉ được ở IELTS B1).
 * Từ được xét theo loại từ: "address" (n) là A1 nhưng "address" (v) thì không.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'cambridge', 'levels.json');
let LV = null, FREQ = {};
try { LV = JSON.parse(fs.readFileSync(FILE, 'utf8')); FREQ = LV._freq || {}; delete LV._freq; } catch (e) { LV = null; }

const ORDER = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
const RANK = { a1: 0, a2: 1, b1: 2, b2: 3, c1: 4, c2: 5 };
const COMMON_A2 = 4.8;
const COMMON_UNLISTED = 4.0;
const FUNC = new Set(('a an the of to in on at for with by from up out off down over into about as per one ones ' +
  "one's someone something sb sth be get have make do take go well and or not no").split(' '));
const SPECIAL = {
  gray: 'grey', program: 'programme', airplane: 'aeroplane', jewelry: 'jewellery', mom: 'mum', math: 'maths',
  pajamas: 'pyjamas', tire: 'tyre', aluminum: 'aluminium', practice: 'practise', mold: 'mould', cozy: 'cosy',
  donut: 'doughnut', catalog: 'catalogue', dialog: 'dialogue', check: 'cheque', license: 'licence', defense: 'defence',
  offense: 'offence', skillful: 'skilful', fulfill: 'fulfil', enroll: 'enrol', aging: 'ageing', judgment: 'judgement',
  mustache: 'moustache', analog: 'analogue', sulfur: 'sulphur', 'e-mail': 'email', soccer: 'football'
};
const RULES = [[/or$/, 'our'], [/or(s|ed|ing|ful|ite|able|ably)$/, 'our$1'], [/er$/, 're'], [/ers$/, 'res'], [/ize/, 'ise'],
  [/yze/, 'yse'], [/ization/, 'isation'], [/og$/, 'ogue'], [/eled$/, 'elled'], [/eling$/, 'elling'], [/eler$/, 'eller'],
  [/ense$/, 'ence'], [/ior$/, 'iour']];

function variants(w) {
  const out = new Set([w]);
  if (SPECIAL[w]) out.add(SPECIAL[w]);
  for (const [a, b] of RULES) { const v = w.replace(a, b); if (v !== w) out.add(v); }
  return out;
}

// gộp mục của mọi biến thể chính tả: { a1: Set, a2: Set, b1: Set, f }
function lookup(w) {
  w = w.toLowerCase().trim();
  let e = null;
  for (const v of variants(w)) {
    const x = LV[v];
    if (!x) continue;
    e = e || { f: 0 };
    for (const k of ['a1', 'a2', 'b1']) if (x[k]) { e[k] = e[k] || new Set(); x[k].split(' ').forEach(p => e[k].add(p)); }
    e.f = Math.max(e.f, x.f || 0);
  }
  return e;
}
const freq = w => { const e = lookup(w); return e && e.f ? e.f : (FREQ[w.toLowerCase()] || 0); };

function posOk(set, pos) {
  if (!set) return false;
  if (pos === 'phr' || set.has('*') || set.has(pos)) return true;
  if (pos === 'num') return set.has('det') || set.has('n') || set.has('adj') || set.has('pron');
  if (pos === 'det') return set.has('pron');
  if (pos === 'pron') return set.has('det');
  return false;
}

/* Cấp Cambridge của một từ/cụm theo loại từ: 'a1' | 'a2' | 'b1' | null (ngoài danh sách).
   Có trong danh sách nhưng khác loại từ -> lấy cấp kế tiếp sau cấp thấp nhất. */
function listed(w, pos) {
  const e = lookup(w);
  if (!e) return null;
  for (const k of ['a1', 'a2', 'b1']) if (posOk(e[k], pos)) return k;
  const low = ['a1', 'a2', 'b1'].find(k => e[k]);
  return low === 'a1' ? 'a2' : low === 'a2' ? 'b1' : null;
}

// bậc (0=A1,1=A2,2=B1) của từ có trong danh sách, không xét loại từ
function baseRank(w) {
  const e = lookup(w);
  if (!e) return -1;
  if (e.a1) return 0;
  if (e.a2) return e.f >= COMMON_A2 ? 0 : 1;
  return e.b1 ? 2 : -1;
}
// từ phái sinh của từ có trong danh sách (rain -> rainy, sell -> seller, correct -> correctly): cao hơn gốc 1 bậc
const SUFFIX = [['ily', 'y'], ['ly', ''], ['ly', 'le'], ['ness', ''], ['iness', 'y'], ['ful', ''], ['less', ''], ['ment', ''],
  ['ing', ''], ['ing', 'e'], ['er', ''], ['er', 'e'], ['ier', 'y'], ['or', ''], ['or', 'e'], ['y', ''], ['y', 'e'],
  ['ies', 'y'], ['es', ''], ['s', ''], ['ed', ''], ['ed', 'e'], ['ied', 'y'], ['ist', ''], ['ian', ''], ['ery', 'e'], ['ery', ''], ['al', ''], ['ous', '']];
function derivedRank(w) {
  let best = 9;
  for (const [suf, add] of SUFFIX) {
    if (!w.endsWith(suf) || w.length - suf.length < 3) continue;
    let b = w.slice(0, -suf.length);
    const cands = [b + add];
    if (!add && /([b-df-hj-np-tv-z])\1$/.test(b)) cands.push(b.slice(0, -1)); // sunny -> sun
    for (const c of cands) { const r = baseRank(c); if (r >= 0) best = Math.min(best, r + 1); }
  }
  // từ ghép: sunlight = sun + light, shopkeeper = shop + keeper
  for (let i = 3; i <= w.length - 3; i++) {
    const a = baseRank(w.slice(0, i)), b = baseRank(w.slice(i));
    if (a >= 0 && b >= 0) best = Math.min(best, Math.max(a, b) + 1);
  }
  return best;
}
// bậc hiệu dụng của từ đơn NGOÀI danh sách: 2 (B1) nếu thông dụng hoặc là phái sinh dễ, ngược lại 3 (B2+)
function unlistedRank(w) {
  const d = derivedRank(w);
  const f = (FREQ[w] || 0) >= COMMON_UNLISTED ? 2 : 3;
  return Math.min(d, f, 3);
}
// bậc hiệu dụng thấp nhất của một từ đơn (để xét thành phần cụm từ)
function wordRank(w) {
  const r = baseRank(w);
  return r >= 0 ? r : unlistedRank(w);
}

/*
 * check(w, pos, lv, ielts) -> { ok, cam, to, why }
 *   cam: cấp Cambridge ('a1'|'a2'|'b1'|null)
 *   to : cấp nên chuyển tới (khi !ok); null = nên bỏ/thay từ khác
 */
function check(w, pos, lv, ielts) {
  if (!LV) return { ok: true, skipped: true };
  const word = w.toLowerCase().trim();
  const phrase = /[ \-]/.test(word);
  const cam = listed(word, pos);
  const r = RANK[lv];
  if (cam) {
    const common = cam === 'a2' && freq(word) >= COMMON_A2;
    if (ielts) {
      if (cam === 'a1' || cam === 'a2') return { ok: false, cam, to: null, why: 'quá dễ cho IELTS (Cambridge ' + cam.toUpperCase() + ')' };
      return lv === 'b1' ? { ok: true, cam } : { ok: false, cam, to: 'b1', why: 'quá dễ (Cambridge B1)' };
    }
    const allowed = lv === 'a1' ? (cam === 'a1' || common) : lv === 'a2' ? cam === 'a2' : lv === 'b1' ? cam === 'b1' : false;
    if (allowed) return { ok: true, cam };
    const to = cam;
    return { ok: false, cam, to, why: (RANK[to] < r ? 'quá dễ' : 'quá khó') + ' — Cambridge xếp ở ' + to.toUpperCase() };
  }
  if (ielts) return { ok: true, cam: null };
  if (!phrase) {
    const u = unlistedRank(word);
    if (r >= 3 || u <= r) return { ok: true, cam: null };
    return { ok: false, cam: null, to: ORDER[u], why: 'quá khó — không có trong danh sách Cambridge đến ' + lv.toUpperCase() + (u < 3 ? ' (phái sinh/ghép từ cấp thấp hơn → ' + ORDER[u].toUpperCase() + ')' : '') };
  }
  // cụm từ ngoài danh sách: xét thành phần
  let worst = 0;
  for (const p of word.split(/[ \-]/)) if (p && !FUNC.has(p)) worst = Math.max(worst, wordRank(p));
  if (worst <= r) return { ok: true, cam: null };
  return { ok: false, cam: null, to: ORDER[worst], why: 'quá khó — có thành phần ở cấp ' + ORDER[worst].toUpperCase() + (worst === 3 ? '+' : '') };
}

module.exports = { available: !!LV, check, listed, freq, lookup, wordRank, ORDER };
