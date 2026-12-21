#!/usr/bin/env node
/*
 * Sinh ra một trang tĩnh cho MỖI tổ hợp  chế độ × cấp độ × chủ đề:
 *     play/<mode>/<level>/<topic>/index.html
 * Mỗi trang nhúng sẵn đúng phần dữ liệu nó cần (không tải thêm JSON),
 * còn JS/CSS dùng chung được trình duyệt cache => tải nhẹ và nhanh.
 *
 *   node tools/build.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const CATALOG = require('../assets/js/catalog.js');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'play');
const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// JSON an toàn khi nhúng vào <script>
const inlineJSON = v => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

fs.rmSync(OUT, { recursive: true, force: true });

const counts = { vocab: {}, listen: {}, news: {} };
// Bản ghi âm thật (giọng thật): data/news/clips.json — mỗi phần tử có level + topic riêng
const NEWS_FILE = path.join(ROOT, 'data', 'news', 'clips.json');
const news = fs.existsSync(NEWS_FILE) ? readJSON(NEWS_FILE) : [];
let pages = 0, bytes = 0;
const BASE = '../../../../';
const SCRIPTS = ['catalog.js', 'common.js', 'ocean.js', 'fish.js', 'game.js'];

for (const lv of CATALOG.levels) {
  const vocab = {}, listen = {};
  counts.vocab[lv.id] = {}; counts.listen[lv.id] = {}; counts.news[lv.id] = {};
  const here = CATALOG.topics.filter(tp => {
    if (!CATALOG.hasLevel(tp, lv.id)) return false;
    const ok = ['vocab', 'listen'].every(k => fs.existsSync(path.join(ROOT, 'data', k, lv.id, tp.id + '.json')));
    if (!ok) console.warn('⚠ bỏ qua ' + lv.id + '/' + tp.id + ': thiếu dữ liệu');
    return ok;
  });
  for (const tp of here) {
    const v = readJSON(path.join(ROOT, 'data', 'vocab', lv.id, tp.id + '.json'));
    const l = readJSON(path.join(ROOT, 'data', 'listen', lv.id, tp.id + '.json'));
    vocab[tp.id] = v; listen[tp.id] = l;
    counts.vocab[lv.id][tp.id] = v.length;
    counts.listen[lv.id][tp.id] = l.length;
    const n = news.filter(c => c.level === lv.id && c.topic === tp.id).length;
    if (n) counts.news[lv.id][tp.id] = n;
  }
  // chủ đề gộp: "mixed" (mọi chủ đề của cấp) và "ielts" (mọi chủ đề IELTS, chỉ B1–C2)
  const mixes = CATALOG.mixes.filter(m => CATALOG.hasLevel(m, lv.id));
  for (const m of mixes) {
    const mem = CATALOG.members(m.id, lv.id).filter(tp => vocab[tp.id]);
    vocab[m.id] = mem.flatMap(tp => vocab[tp.id]);
    listen[m.id] = mem.flatMap(tp => listen[tp.id]);
  }

  for (const mode of CATALOG.modes) {
    for (const tp of here.concat(mixes)) {
      let items, extra;
      if (mode.source === 'news') {
        const ids = tp.id === 'mixed' || tp.id === 'ielts' ? CATALOG.members(tp.id, lv.id).map(t => t.id) : [tp.id];
        items = news.filter(c => c.level === lv.id && ids.includes(c.topic))
          .map(c => { const o = Object.assign({}, c); delete o.level; delete o.dur; return o; });
        if (!items.length) continue; // chỉ sinh trang cho tổ hợp có bài
        extra = [...new Set(vocab[tp.id].map(x => x.w).filter(w => !w.includes(' ')))];
      } else if (mode.source === 'listen') {
        items = listen[tp.id];
        // từ gây nhiễu cho chế độ nghe: các từ đơn cùng cấp/chủ đề
        extra = [...new Set(vocab[tp.id].map(x => x.w).filter(w => !w.includes(' ')))];
      } else {
        items = vocab[tp.id];
      }
      const game = { mode: mode.id, level: lv.id, topic: tp.id, base: BASE, items };
      if (extra) game.extra = extra;

      const tname = (tp.group === 'ielts' && tp.id !== 'ielts' ? 'IELTS ' : '') + tp.name;
      const title = `${mode.name} · ${lv.name} · ${tname} — Bắn Cá Tiếng Anh`;
      const desc = `${mode.desc} Cấp ${lv.name} (${lv.desc}), chủ đề ${tname}.`;
      const html = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#063a6b">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E🐠%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="${BASE}assets/css/style.css">
</head>
<body class="game-page">
<canvas id="scene"></canvas>
<div id="ui"></div>
<noscript><p style="color:#fff;padding:20px">Cần bật JavaScript để chơi.</p></noscript>
<script>window.GAME=${inlineJSON(game)};</script>
${SCRIPTS.map(s => `<script src="${BASE}assets/js/${s}"></script>`).join('\n')}
</body>
</html>
`;
      const dir = path.join(OUT, mode.id, lv.id, tp.id);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), html);
      pages++; bytes += Buffer.byteLength(html);
    }
  }
}

// /play/ -> về trang chủ
fs.writeFileSync(path.join(OUT, 'index.html'),
  '<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=../"><a href="../">Về trang chủ</a>\n');

// kiểm tra file âm thanh tồn tại
for (const c of news) if (!fs.existsSync(path.join(ROOT, c.audio))) console.warn('⚠ thiếu file âm thanh: ' + c.audio);

fs.writeFileSync(path.join(ROOT, 'assets', 'js', 'counts.js'),
  '/* Tự sinh bởi tools/build.js — đừng sửa tay. */\nwindow.COUNTS=' + JSON.stringify(counts) + ';\n');

console.log(`✓ Đã tạo ${pages} trang trong play/ (trung bình ${(bytes / pages / 1024).toFixed(1)} KB/trang chưa nén)`);
