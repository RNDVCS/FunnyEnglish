#!/usr/bin/env node
/*
 * Kiểm tra dữ liệu trong data/.
 *   node tools/validate.js          -> kiểm tra mọi cấp độ
 *   node tools/validate.js b1       -> chỉ kiểm tra cấp B1
 * Có tools/cambridge/levels.json (tạo bằng tools/cambridge/fetch.py) thì kiểm tra thêm cấp độ theo Cambridge.
 * Thoát với mã 1 nếu có lỗi (ERROR). Cảnh báo (WARN) không làm hỏng build.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const CATALOG = require('../assets/js/catalog.js');
const CAM = require('./cambridge.js');

const ROOT = path.join(__dirname, '..');
const only = process.argv[2] ? process.argv[2].toLowerCase() : null;
const levels = CATALOG.levels.map(l => l.id).filter(l => !only || l === only);
if (!levels.length) { console.error('Cấp độ không hợp lệ: ' + only); process.exit(2); }

const POS = Object.keys(CATALOG.pos);
const WORD_RE = /^[A-Za-z](?:[A-Za-z'\- ]*[A-Za-z])?$/;
const TOKEN_RE = /^[A-Za-z](?:[A-Za-z'\-]*[A-Za-z])?$/;
const EX_LIMITS = { a1: [3, 9], a2: [4, 10], b1: [5, 12], b2: [5, 12], c1: [6, 14], c2: [6, 14] };
const DIALOGUE = ['conversation', 'interview', 'enquiry', 'discussion'];
const TAG_RE = /(^|\s)([A-Z]):\s+/g;
const PASSAGE_WORDS = { a1: [40, 100], a2: [50, 120], b1: [70, 150], b2: [90, 170], c1: [100, 190], c2: [110, 200] };
// Số từ mỗi file chủ đề: tối thiểu (mục tiêu: A1 28, A2 32, B1–C2 44, IELTS 32)
const MIN_WORDS = { a1: 16, a2: 24, b1: 32, b2: 32, c1: 32, c2: 32 };
const MIN_WORDS_IELTS = 28, MAX_WORDS = 300;
const MIN_PASSAGES = 4, MIN_PASSAGES_IELTS = 3;
const GENRES = Object.keys(CATALOG.genres);

let errors = 0, warnings = 0;
const err = (f, m) => { errors++; console.log('ERROR ' + f + ': ' + m); };
const warn = (f, m) => { warnings++; console.log('WARN  ' + f + ': ' + m); };

function readJSON(file) {
  if (!fs.existsSync(file)) { err(rel(file), 'thiếu file'); return null; }
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { err(rel(file), 'JSON lỗi: ' + e.message); return null; }
}
const rel = f => path.relative(ROOT, f);

function checkExample(f, label, text, lv, isTranslation) {
  if (typeof text !== 'string' || !text.trim()) { err(f, label + ': thiếu câu'); return; }
  if (isTranslation) return;
  if (!/^[A-Z]/.test(text)) err(f, label + ': câu phải bắt đầu bằng chữ in hoa: ' + text);
  if (!/[.?!]$/.test(text)) err(f, label + ': câu phải kết thúc bằng . ? hoặc !: ' + text);
  if (/[;:"“”()\[\]\d…—–]/.test(text)) err(f, label + ': câu chứa ký tự không cho phép (; : " ( ) [ ] số, gạch dài): ' + text);
  if (/\b[A-Za-z]\.[A-Za-z]/.test(text) || /\b(Mr|Mrs|Ms|Dr|St|etc)\./.test(text)) err(f, label + ': không dùng chữ viết tắt có dấu chấm: ' + text);
  const tokens = text.replace(/[.?!,]/g, ' ').split(/\s+/).filter(Boolean);
  for (const t of tokens) if (!TOKEN_RE.test(t)) err(f, label + ': token lạ "' + t + '" trong: ' + text);
  const [mn, mx] = EX_LIMITS[lv];
  if (tokens.length < mn || tokens.length > mx) err(f, label + ': câu có ' + tokens.length + ' từ (cho phép ' + mn + '–' + mx + '): ' + text);
  if ((text.match(/[.?!]/g) || []).length > 1) err(f, label + ': chỉ được 1 câu: ' + text);
}

// "g": nghĩa theo ngữ cảnh của từng chỗ trống, đúng thứ tự: [{"p": "v", "i": "/ˈoʊpənd/", "m": "khai trương"}, ...]
function checkGloss(f, L, g, blanks) {
  if (!Array.isArray(g)) { err(f, L + ': thiếu "g" (nghĩa của ' + blanks.length + ' chỗ trống)'); return; }
  if (g.length !== blanks.length) { err(f, L + ': "g" có ' + g.length + ' mục nhưng có ' + blanks.length + ' chỗ trống'); return; }
  g.forEach((x, i) => {
    const B = L + ' g[' + i + '] (' + blanks[i] + ')';
    if (!x || typeof x !== 'object') { err(f, B + ': phải là {p, i, m}'); return; }
    const keys = Object.keys(x).sort().join(',');
    if (keys !== 'i,m,p') err(f, B + ': khóa phải đúng là p,i,m (đang có ' + keys + ')');
    if (!POS.includes(x.p)) err(f, B + ': "p" phải là một trong ' + POS.join(', '));
    if (typeof x.i !== 'string' || !/^\/[^/]+\/$/.test(x.i)) err(f, B + ': "i" phải là IPA trong dấu /.../');
    if (typeof x.m !== 'string' || !x.m.trim()) err(f, B + ': thiếu nghĩa "m"');
    else if (x.m.length > 40) warn(f, B + ': nghĩa hơi dài (' + x.m.length + ' ký tự), nên ≤ 40');
  });
}

const allWordsByLevel = {};

for (const lv of levels) {
  const seen = new Map();
  allWordsByLevel[lv] = seen;
  for (const tp of CATALOG.topics) {
    if (!CATALOG.hasLevel(tp, lv)) continue;
    const ielts = tp.group === 'ielts', grp = !!tp.group;
    // ---------- Từ vựng ----------
    const vf = path.join(ROOT, 'data', 'vocab', lv, tp.id + '.json');
    const vocab = readJSON(vf);
    if (vocab) {
      const f = rel(vf);
      if (!Array.isArray(vocab)) err(f, 'phải là một mảng');
      else {
        const minW = grp ? MIN_WORDS_IELTS : MIN_WORDS[lv];
        if (vocab.length < minW) err(f, 'cần ít nhất ' + minW + ' từ, hiện có ' + vocab.length);
        if (vocab.length > MAX_WORDS) err(f, 'tối đa ' + MAX_WORDS + ' từ, hiện có ' + vocab.length);
        // thuật ngữ chuyên ngành (nhóm AI) phần lớn là cụm từ ghép nên được phép nhiều cụm hơn
        const maxPhr = tp.group === 'ai' ? Math.max(10, Math.ceil(vocab.length * 0.5)) : ielts ? Math.max(8, Math.ceil(vocab.length * 0.3)) : Math.max(4, Math.ceil(vocab.length * 0.15));
        let phrCount = 0;
        vocab.forEach((it, idx) => {
          const L = '#' + idx + ' ' + (it && it.w);
          if (!it || typeof it !== 'object') { err(f, L + ': phần tử không hợp lệ'); return; }
          const keys = Object.keys(it).sort().join(',');
          if (keys !== 'e,i,m,p,t,w') err(f, L + ': khóa phải đúng là w,p,i,m,e,t (đang có ' + keys + ')');
          if (typeof it.w !== 'string' || !WORD_RE.test(it.w)) err(f, L + ': "w" chỉ gồm chữ cái, dấu nháy, gạch nối, khoảng trắng');
          else {
            if (it.w.split(' ').length > 3) err(f, L + ': cụm từ tối đa 3 chữ');
            if (it.w.includes(' ')) phrCount++;
            if (it.w !== it.w.toLowerCase() && !/^[A-Z][a-z]+$/.test(it.w)) warn(f, L + ': nên viết thường');
            const key = it.w.toLowerCase();
            if (seen.has(key)) err(f, L + ': trùng với từ trong ' + seen.get(key));
            else seen.set(key, tp.id);
          }
          if (!POS.includes(it.p)) err(f, L + ': "p" phải là một trong ' + POS.join(', '));
          else if (CAM.available && typeof it.w === 'string') {
            const c = CAM.check(it.w, it.p, lv, ielts);
            if (!c.ok) err(f, L + ': ' + c.why + (c.to ? ' → chuyển sang data/vocab/' + c.to + '/' + tp.id + '.json hoặc thay từ khác' : ' → thay từ khác'));
          }
          if (typeof it.i !== 'string' || !/^\/[^/]+\/$/.test(it.i)) err(f, L + ': "i" phải là IPA trong dấu /.../');
          if (typeof it.m !== 'string' || !it.m.trim()) err(f, L + ': thiếu nghĩa "m"');
          else if (it.m.length > 45) warn(f, L + ': nghĩa hơi dài (' + it.m.length + ' ký tự), nên ≤ 45');
          checkExample(f, L + ' "e"', it.e, lv, false);
          checkExample(f, L + ' "t"', it.t, lv, true);
          if (typeof it.e === 'string' && typeof it.w === 'string') {
            const stem = it.w.toLowerCase().split(' ')[0].replace(/e$|y$/, '').slice(0, Math.max(3, Math.min(5, it.w.length - 1)));
            if (!it.e.toLowerCase().includes(stem)) warn(f, L + ': câu ví dụ có vẻ không chứa từ: ' + it.e);
          }
        });
        if (phrCount > maxPhr) warn(f, 'có ' + phrCount + ' cụm nhiều chữ, nên ≤ ' + maxPhr);
      }
    }

    // ---------- Bài nghe ----------
    const lf = path.join(ROOT, 'data', 'listen', lv, tp.id + '.json');
    const listen = readJSON(lf);
    if (listen) {
      const f = rel(lf);
      if (!Array.isArray(listen)) err(f, 'phải là một mảng');
      else {
        const minP = grp ? MIN_PASSAGES_IELTS : MIN_PASSAGES;
        if (listen.length < minP) err(f, 'cần ít nhất ' + minP + ' bài nghe, hiện có ' + listen.length);
        const titles = new Set();
        listen.forEach((p, idx) => {
          const L = '#' + idx;
          if (!p || typeof p !== 'object') { err(f, L + ': phần tử không hợp lệ'); return; }
          for (const k of ['title', 'vi', 'text', 'tr']) if (typeof p[k] !== 'string' || !p[k].trim()) err(f, L + ': thiếu "' + k + '"');
          if (!GENRES.includes(p.type)) err(f, L + ': "type" (dạng bài) phải là một trong ' + GENRES.join(', '));
          if (titles.has(p.title)) err(f, L + ': trùng tiêu đề "' + p.title + '"'); titles.add(p.title);
          if (p.yt != null) {
            if (typeof p.yt !== 'object' || typeof p.yt.id !== 'string') err(f, L + ': "yt" phải dạng {"id": "...", "start": giây, "end": giây}');
          }
          if (typeof p.text !== 'string') return;
          // Hội thoại: "sp" 2–3 nhân vật, lời mở đầu bằng "A: ", "B: "…; bài khác không được có nhãn người nói
          const tags = [...p.text.matchAll(TAG_RE)].map(m => m[2]);
          if (DIALOGUE.includes(p.type)) {
            if (!Array.isArray(p.sp) || p.sp.length < 2 || p.sp.length > 3) err(f, L + ': hội thoại cần "sp" gồm 2–3 nhân vật [{"n": tên, "g": "f"|"m"}]');
            else p.sp.forEach((x, i) => {
              if (!x || typeof x.n !== 'string' || !x.n.trim() || x.n.length > 24) err(f, L + ': sp[' + i + '].n phải là tên ngắn (≤ 24 ký tự)');
              if (!x || !['f', 'm'].includes(x.g)) err(f, L + ': sp[' + i + '].g phải là "f" hoặc "m"');
            });
            if (!/^A:\s/.test(p.text)) err(f, L + ': hội thoại phải bắt đầu bằng "A: "');
            const n = Array.isArray(p.sp) ? p.sp.length : 2;
            if (tags.some(t => t.charCodeAt(0) - 65 >= n)) err(f, L + ': nhãn người nói vượt quá số nhân vật trong "sp"');
            if (tags.length < 4) err(f, L + ': hội thoại cần ít nhất 4 lượt lời');
            if (new Set(tags).size < 2) err(f, L + ': hội thoại cần ít nhất 2 người nói');
            if (/(^|\s)[A-Z]:\s+(?=[A-Z]:|$)/.test(p.text)) err(f, L + ': có lượt lời rỗng');
            if (typeof p.tr === 'string' && !/^A:\s/.test(p.tr)) err(f, L + ': bản dịch hội thoại cũng phải chia lượt "A: … B: …"');
          } else {
            if (p.sp != null) err(f, L + ': chỉ bài hội thoại (' + DIALOGUE.join(', ') + ') mới có "sp"');
            if (tags.length) err(f, L + ': bài không phải hội thoại nhưng có nhãn người nói "' + tags[0] + ':"');
          }
          const blanks = [...p.text.matchAll(/\[([^\]]*)\]/g)].map(m => m[1]);
          if (blanks.length < 5 || blanks.length > 10) err(f, L + ': cần 5–10 chỗ trống [..], đang có ' + blanks.length);
          for (const b of blanks) if (!TOKEN_RE.test(b)) err(f, L + ': chỗ trống phải là MỘT từ: [' + b + ']');
          checkGloss(f, L, p.g, blanks);
          if (/\]\s*\[/.test(p.text)) err(f, L + ': hai chỗ trống không được đứng liền nhau');
          if (/[\[\]]/.test(p.text.replace(/\[[^\]]*\]/g, ''))) err(f, L + ': ngoặc vuông không cân');
          if (/[;"“”()…]/.test(p.text)) err(f, L + ': không dùng ; " ( ) …');
          if (/\b[A-Za-z]\.[A-Za-z]/.test(p.text) || /\b(Mr|Mrs|Ms|Dr|St|etc)\./.test(p.text) || /\d\.\d/.test(p.text)) err(f, L + ': không dùng viết tắt có dấu chấm hoặc số thập phân');
          const plain = p.text.replace(TAG_RE, '$1').replace(/[\[\]]/g, '');
          const nWords = plain.split(/\s+/).filter(Boolean).length;
          const [mn, mx] = PASSAGE_WORDS[lv];
          if (nWords < mn || nWords > mx) err(f, L + ': bài dài ' + nWords + ' từ (cho phép ' + mn + '–' + mx + ')');
          const sentences = plain.split(/(?<=[.!?])\s+/);
          const perSentence = p.text.split(/(?<=[.!?])\s+/).map(s => (s.match(/\[/g) || []).length);
          if (perSentence.some(c => c > 2)) err(f, L + ': mỗi câu tối đa 2 chỗ trống');
          if (sentences.length < 3) warn(f, L + ': nên có ít nhất 3 câu');
        });
      }
    }
  }
}

// ---------- Bản ghi âm thật: data/news/clips.json ----------
const NEWS_FILE = path.join(ROOT, 'data', 'news', 'clips.json');
if (fs.existsSync(NEWS_FILE)) {
  const clips = readJSON(NEWS_FILE) || [];
  const f = rel(NEWS_FILE), ids = new Set();
  const TOPICS = CATALOG.topics.map(t => t.id);
  clips.forEach((c, idx) => {
    const L = '#' + idx + ' ' + (c && c.id);
    if (!c || typeof c !== 'object') { err(f, L + ': phần tử không hợp lệ'); return; }
    if (only && c.level !== only) return;
    if (!/^[a-z0-9-]+$/.test(c.id || '')) err(f, L + ': "id" chỉ gồm a-z 0-9 -');
    if (ids.has(c.id)) err(f, L + ': trùng id'); ids.add(c.id);
    if (!CATALOG.levels.some(l => l.id === c.level)) err(f, L + ': "level" không hợp lệ');
    if (!TOPICS.includes(c.topic)) err(f, L + ': "topic" không hợp lệ: ' + c.topic);
    if (!['news', 'conf'].includes(c.kind)) err(f, L + ': "kind" phải là news hoặc conf');
    if (c.fmt !== undefined && !(CATALOG.clipFmts || {})[c.fmt]) err(f, L + ': "fmt" phải là một trong ' + Object.keys(CATALOG.clipFmts || {}).join(', '));
    for (const k of ['title', 'vi', 'tr', 'audio']) if (typeof c[k] !== 'string' || !c[k].trim()) err(f, L + ': thiếu "' + k + '"');
    if (!c.src || typeof c.src.name !== 'string' || typeof c.src.url !== 'string' || typeof c.src.license !== 'string') err(f, L + ': "src" cần name, url, license');
    if (typeof c.audio === 'string' && !fs.existsSync(path.join(ROOT, c.audio))) err(f, L + ': không thấy file ' + c.audio);
    if (!Array.isArray(c.sents) || c.sents.length < 2) { err(f, L + ': "sents" phải là mảng ≥ 2 câu'); return; }
    if (!Array.isArray(c.times) || c.times.length !== c.sents.length) { err(f, L + ': "times" phải có đúng ' + c.sents.length + ' cặp [bắt đầu, kết thúc]'); return; }
    let prev = -1;
    c.times.forEach((t, i) => {
      if (!Array.isArray(t) || t.length !== 2 || !(t[0] >= 0) || !(t[1] > t[0])) err(f, L + ': times[' + i + '] sai');
      else { if (t[0] < prev - 0.01) err(f, L + ': times[' + i + '] bắt đầu trước câu trước'); prev = t[0]; }
      if (c.dur && t[1] > c.dur + 0.5) err(f, L + ': times[' + i + '] vượt quá độ dài file');
    });
    const text = c.sents.join(' ');
    const blanks = [...text.matchAll(/\[([^\]]*)\]/g)].map(m => m[1]);
    if (blanks.length < 5 || blanks.length > 10) err(f, L + ': cần 5–10 chỗ trống, đang có ' + blanks.length);
    for (const b of blanks) if (!TOKEN_RE.test(b)) err(f, L + ': chỗ trống phải là MỘT từ: [' + b + ']');
    checkGloss(f, L, c.g, blanks);
    if (/\]\s*\[/.test(text)) err(f, L + ': hai chỗ trống không được đứng liền nhau');
    if (c.sents.some(s => (s.match(/\[/g) || []).length > 2)) err(f, L + ': mỗi câu tối đa 2 chỗ trống');
  });
  if (!only) {
    const by = {};
    clips.forEach(c => { by[c.level] = (by[c.level] || 0) + 1; });
    console.log('Giọng thật: ' + clips.length + ' bài (' + CATALOG.levels.map(l => l.name + ' ' + (by[l.id] || 0)).join(', ') + ')');
  }
}

// Trùng lặp giữa các cấp (chỉ cảnh báo)
if (!only) {
  const owner = new Map();
  for (const lv of levels) for (const [w] of allWordsByLevel[lv]) {
    if (owner.has(w)) warn('data/vocab', '"' + w + '" xuất hiện ở cả ' + owner.get(w) + ' và ' + lv);
    else owner.set(w, lv);
  }
}

if (!CAM.available) console.log('(Chưa có tools/cambridge/levels.json — bỏ qua kiểm tra cấp độ Cambridge. Tạo bằng: python3 tools/cambridge/fetch.py)');
console.log('\n' + (errors ? '✗' : '✓') + ' ' + errors + ' lỗi, ' + warnings + ' cảnh báo' + (only ? ' (cấp ' + only.toUpperCase() + ')' : ''));
process.exit(errors ? 1 : 0);
