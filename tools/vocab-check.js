#!/usr/bin/env node
/*
 * Tra nhanh từ định thêm vào kho:
 *   node tools/vocab-check.js <cấp> [ielts] <loại-từ>:<từ> ...
 *   vd: node tools/vocab-check.js b2 n:drought v:"carry out" adj:sustainable
 * Với mỗi từ in ra: hợp lệ theo Cambridge ở cấp đó không, tần suất (Zipf) và từ đã có ở file nào chưa.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const CAT = require('../assets/js/catalog.js');
const CAM = require('./cambridge.js');

const args = process.argv.slice(2);
const lv = (args.shift() || '').toLowerCase();
if (!CAT.levels.some(l => l.id === lv)) { console.error('Cách dùng: node tools/vocab-check.js <a1..c2> [ielts] <loại-từ>:<từ> ...'); process.exit(2); }
const ielts = args[0] === 'ielts' ? !!args.shift() : false;
if (!CAM.available) console.log('(Chưa có tools/cambridge/levels.json — chạy python3 tools/cambridge/fetch.py để kiểm tra theo Cambridge)');

const where = new Map();
const dir = path.join(__dirname, '..', 'data', 'vocab');
for (const l of fs.readdirSync(dir)) for (const f of fs.readdirSync(path.join(dir, l))) {
  for (const it of JSON.parse(fs.readFileSync(path.join(dir, l, f), 'utf8'))) where.set(it.w.toLowerCase(), l + '/' + f.replace('.json', ''));
}
for (const a of args) {
  const i = a.indexOf(':');
  const pos = i > 0 ? a.slice(0, i) : 'n', w = (i > 0 ? a.slice(i + 1) : a).trim();
  const c = CAM.check(w, pos, lv, ielts);
  const used = where.get(w.toLowerCase());
  console.log((c.ok && !used ? '✓ ' : '✗ ') + w + ' (' + pos + ')' +
    ' · Cambridge: ' + (c.skipped ? '?' : (c.cam ? c.cam.toUpperCase() : 'ngoài danh sách')) +
    ' · Zipf ' + CAM.freq(w).toFixed(1) +
    (c.ok ? '' : ' · ' + c.why + (c.to ? ' (nên ở ' + c.to.toUpperCase() + ')' : '')) +
    (used ? ' · ĐÃ CÓ ở ' + used : ''));
}
