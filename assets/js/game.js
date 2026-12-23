/* Lõi game Bắn Cá Tiếng Anh: vòng lặp, bắn, hiệu ứng và 4 chế độ chơi.
   Mỗi trang /play/<mode>/<level>/<topic>/ nhúng sẵn dữ liệu vào window.GAME. */
(function () {
  'use strict';
  var B = window.BCE, Settings = B.Settings, Progress = B.Progress, Speech = B.Speech, Sfx = B.Sfx, U = B.U, Store = B.Store;
  var CAT = window.CATALOG, G = window.GAME, FishArt = window.FishArt;
  var TAU = Math.PI * 2;

  var MODE = CAT.modes.find(function (m) { return m.id === G.mode; });
  var LEVEL = CAT.levels.find(function (l) { return l.id === G.level; });
  var TOPIC = CAT.topicById(G.topic) || CAT.mixed;
  if (TOPIC.group === 'ielts' && TOPIC.id !== 'ielts') TOPIC = { id: TOPIC.id, icon: TOPIC.icon, name: 'IELTS · ' + TOPIC.name };
  var PATH = G.mode + '/' + G.level + '/' + G.topic;
  var LP = LEVEL.points;
  var IS_TOUCH = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  var HOME = U.homeUrl(G.base);
  // thời gian tối đa mỗi lượt (giây); 0 = không giới hạn
  var LIMIT = Math.max(0, +Settings.limit || 0);

  Speech.init();

  /* =====================================================================
     Giao diện DOM (HUD, bảng, ô nhập, lớp phủ)
     ===================================================================== */
  var ui = document.getElementById('ui');
  ui.innerHTML =
    '<header class="hud">' +
      '<a class="hbtn" href="' + HOME + '" title="Về menu" aria-label="Về menu">⟵</a>' +
      '<div class="hud-tags"><span class="tag">' + MODE.icon + ' <span class="tx">' + MODE.name + '</span></span>' +
        '<span class="tag lv">' + LEVEL.name + '</span>' +
        '<span class="tag">' + TOPIC.icon + ' <span class="tx">' + TOPIC.name + '</span></span></div>' +
      '<div class="hud-score"><div class="score-main"><i class="coin"></i><b id="score">0</b></div>' +
        '<div class="score-sub">Tổng <span id="total">0</span></div></div>' +
      '<div class="hud-right"><span class="pill" id="prog" title="Tiến độ">0/0</span>' +
        '<span class="pill' + (LIMIT ? ' cd' : '') + '" id="timer" title="' + (LIMIT ? 'Thời gian còn lại' : 'Thời gian') + '">' + U.fmtTime(LIMIT) + '</span>' +
        '<button class="hbtn" id="bSound" title="Bật/tắt âm thanh" aria-label="Âm thanh">🔊</button>' +
        '<button class="hbtn" id="bPause" title="Tạm dừng" aria-label="Tạm dừng">⏸</button></div>' +
    '</header>' +
    '<div id="combo" class="combo"></div>' +
    '<section id="panel" class="panel hidden"></section>' +
    '<div id="cards" class="cards"></div>' +
    '<div id="cardsOk" class="cards ok"></div>' +
    '<div id="fishCards" class="fishcards"></div>' +
    '<div id="dock" class="dock">' +
      '<button class="dbtn" id="bHint" title="Gợi ý (Tab)" aria-label="Gợi ý">💡</button>' +
      // Gõ theo từ: chữ hiện trên ô là lớp #typerShow (chỉ phần chữ đã bắn), ô nhập thật bên dưới để chữ trong suốt
      '<div class="tw"><input id="typer" type="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="send" aria-label="Ô gõ chữ">' +
      '<div id="typerShow" class="typer-show" aria-hidden="true"></div></div>' +
      '<button class="dbtn" id="bFire" title="Bắn (Enter)" aria-label="Bắn">🎯</button>' +
    '</div>' +
    '<div id="toast" class="toast"></div>' +
    '<div id="overlay" class="overlay"></div>';

  var $ = function (s) { return document.querySelector(s); };
  var elScore = $('#score'), elTotal = $('#total'), elProg = $('#prog'), elTimer = $('#timer'), elCombo = $('#combo');
  var elPanel = $('#panel'), elCards = $('#cards'), elCardsOk = $('#cardsOk'), elDock = $('#dock'), typer = $('#typer'), typerShow = $('#typerShow');
  var elFishCards = $('#fishCards');
  var elOverlay = $('#overlay'), elToast = $('#toast'), bSound = $('#bSound'), bPause = $('#bPause'), bHint = $('#bHint'), bFire = $('#bFire');

  /* =====================================================================
     Canvas & trạng thái
     ===================================================================== */
  var canvas = document.getElementById('scene');
  var ctx = canvas.getContext('2d');
  var ocean = new window.Ocean();
  var W = 0, H = 0, DPR = 1;

  var S = {
    state: 'ready', t: 0, time: 0, score: 0, combo: 0, maxCombo: 0, right: 0, wrong: 0,
    fish: [], bullets: [], parts: [], timers: [], target: null, spawnCD: 0,
    aim: -Math.PI / 2, aimTo: -Math.PI / 2, recoil: 0, shake: 0,
    lanes: [], top: 80, bottom: 500, laneH: 76, scale: 1, small: false, hudT: 0, nextId: 1, finishing: false
  };
  var mode = null;

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    if (W * H * DPR * DPR > 3.2e6) DPR = Math.max(1, Math.sqrt(3.2e6 / (W * H)));
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    S.small = W < 640 || H < 560;
    S.scale = S.small ? 0.8 : 1;
    ocean.resize(W, H, DPR);
    layout();
  }

  /* Vùng bơi chia thành các "làn" để nhãn chữ không chồng lên nhau */
  function layout() {
    if (!mode) return;
    var hud = document.querySelector('.hud').getBoundingClientRect();
    var top = hud.bottom + 4;
    if (!elPanel.classList.contains('hidden')) top = Math.max(top, elPanel.getBoundingClientRect().bottom + 4);
    var bottom = H - (S.small ? 150 : 158);
    var laneH = mode.laneH * (S.small ? 0.86 : 1);
    var n = Math.max(1, Math.floor((bottom - top) / laneH));
    n = Math.min(n, mode.maxFish + 1); // ít làn hơn => cá to hơn
    if (n < 2 && bottom - top > laneH * 1.4) n = 2;
    var lh = (bottom - top) / n;
    S.top = top; S.bottom = bottom; S.laneH = lh;
    S.lanes = [];
    for (var i = 0; i < n; i++) S.lanes.push(top + lh * (i + 0.5));
    S.fish.forEach(function (f) { if (f.lane >= n) f.lane = n - 1; });
  }

  function laneY(f) { return S.lanes[Math.min(f.lane, S.lanes.length - 1)] - mode.labelH * 0.5 * S.scale; }
  function alive() { return S.fish.filter(function (f) { return f.state === 'swim'; }); }
  function onScreen(f) { return f.x > -f.L * 0.2 && f.x < W + f.L * 0.2; }
  function progressOf(f) { return f.dir > 0 ? f.x / W : (W - f.x) / W; }
  function freeLanes() {
    var used = {};
    S.fish.forEach(function (f) { if (f.state === 'swim') used[f.lane] = 1; });
    var out = [];
    for (var i = 0; i < S.lanes.length; i++) if (!used[i]) out.push(i);
    return out;
  }

  /* =====================================================================
     Cá
     ===================================================================== */
  var LABEL_FONT = '700 {s}px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  function font(px, w) { return LABEL_FONT.replace('700', w || '700').replace('{s}', Math.round(px)); }

  function spawn(req) {
    var lanes = freeLanes();
    if (!lanes.length) return null;
    var word = req.word;
    var sp = req.golden ? 'golden' : FishArt.pickSpecies(word.length);
    var s = FishArt.SPECIES[sp];
    var L = U.clamp(80 + Math.min(word.length, 14) * 4, 86, 150) * s.size * S.scale;
    var maxExt = (S.laneH - mode.labelH * S.scale - 6) / 2 * 1.35;
    L = Math.max(42, Math.min(L, maxExt / s.ext));
    var dir = Math.random() < 0.5 ? 1 : -1;
    var f = {
      id: S.nextId++, word: word, data: req.data, sp: sp, golden: !!req.golden, L: L, ext: s.ext * L,
      dir: dir, lane: U.pick(lanes), ph: Math.random() * TAU, seed: (Math.random() * 1e9) | 0,
      wag: U.rand(6, 9), bobF: U.rand(1.2, 2.2), bobA: U.rand(3, 7) * S.scale,
      t: 0, state: 'swim', typed: 0, revealed: 1, hints: 0, flash: 0, white: 0, hl: 0,
      pending: false, doomed: false, distractor: !!req.distractor
    };
    f.lw = labelWidth(f);
    f.margin = Math.max(L * 0.7, f.lw / 2) + 14;
    f.x = dir > 0 ? -f.margin : W + f.margin;
    f.baseY = laneY(f); f.y = f.baseY;
    var T = mode.crossTime(f) / (Settings.speed || 1);
    f.speed = (W + f.margin * 2) / T;
    S.fish.push(f);
    return f;
  }

  function hitFish(x, y) {
    var best = null, bd = 1e9;
    S.fish.forEach(function (f) {
      if (f.state !== 'swim') return;
      var dx = (x - f.x) / Math.max(30, f.L * 0.62), dy = (y - f.y) / Math.max(26, f.ext + 8);
      var d = dx * dx + dy * dy;
      var ly = f.y + f.ext + 4, lh = mode.labelH * S.scale;
      var inLabel = Math.abs(x - f.x) < f.lw / 2 + 6 && y > ly - 4 && y < ly + lh + 4;
      if (inLabel) d = Math.min(d, 0.5);
      if (d < 1.15 && d < bd) { bd = d; best = f; }
    });
    return best;
  }

  /* =====================================================================
     Nhãn chữ dưới con cá
     ===================================================================== */
  var POS_COLORS = { n: '#4fc3ff', v: '#ff7a8a', adj: '#6fe39a', adv: '#c59bff', phr: '#ffb44f', prep: '#9fb4c8', pron: '#9fb4c8', conj: '#9fb4c8', det: '#9fb4c8', num: '#9fb4c8', int: '#9fb4c8' };

  function labelLines(f) { return mode.label(f); }
  function measureParts(parts, px, weight) {
    ctx.font = font(px, weight);
    var w = 0;
    parts.forEach(function (p) { w += ctx.measureText(p[0]).width; });
    return w;
  }
  function labelSizes() {
    return { a: (S.small ? 15 : 18) , b: (S.small ? 11.5 : 13) };
  }
  function labelWidth(f) {
    var lb = labelLines(f), sz = labelSizes();
    var w = measureParts(lb.a, sz.a);
    if (lb.b) {
      var wb = measureParts(lb.b, sz.b, '600');
      if (lb.tag) { ctx.font = font(sz.b - 1, '700'); wb += ctx.measureText(lb.tag[0]).width + 14; }
      w = Math.max(w, wb);
    }
    return w + 22;
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawLabel(f) {
    var lb = labelLines(f), sz = labelSizes();
    var h = (lb.b ? sz.a + sz.b + 16 : sz.a + 11);
    var w = f.lw;
    var x = f.x - w / 2, y = f.y + f.ext + 4;
    var locked = S.target === f;
    ctx.save();
    roundRect(x, y, w, h, Math.min(12, h / 2));
    ctx.fillStyle = locked ? 'rgba(40,24,0,0.78)' : 'rgba(3,20,44,0.66)';
    ctx.fill();
    if (locked || f.golden || f.hl > 0) {
      ctx.lineWidth = locked ? 2.2 : 1.6;
      ctx.strokeStyle = f.hl > 0 ? 'rgba(90,240,255,' + (0.5 + 0.5 * Math.sin(S.t * 12)).toFixed(2) + ')' : '#ffd54a';
      ctx.shadowColor = f.hl > 0 ? '#5af0ff' : '#ffc400'; ctx.shadowBlur = 12;
    } else {
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(160,230,255,0.28)';
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.textBaseline = 'middle';
    // dòng 1
    ctx.font = font(sz.a);
    var wa = measureParts(lb.a, sz.a);
    var cx = f.x - wa / 2, cy = y + (lb.b ? sz.a / 2 + 6 : h / 2 + 0.5);
    ctx.font = font(sz.a);
    lb.a.forEach(function (p) {
      ctx.fillStyle = p[1];
      ctx.fillText(p[0], cx, cy);
      cx += ctx.measureText(p[0]).width;
    });
    // dòng 2: [loại từ] nghĩa
    if (lb.b) {
      var wb = measureParts(lb.b, sz.b, '600');
      var tagW = 0;
      if (lb.tag) { ctx.font = font(sz.b - 1, '700'); tagW = ctx.measureText(lb.tag[0]).width + 10; }
      var bx = f.x - (wb + tagW + (lb.tag ? 4 : 0)) / 2, by = y + sz.a + 8 + sz.b / 2 + 2;
      if (lb.tag) {
        roundRect(bx, by - sz.b / 2 - 2, tagW, sz.b + 4, 5);
        ctx.fillStyle = lb.tag[1]; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#04122a'; ctx.font = font(sz.b - 1, '700');
        ctx.fillText(lb.tag[0], bx + 5, by + 0.5);
        bx += tagW + 4;
      }
      ctx.font = font(sz.b, '600');
      lb.b.forEach(function (p) { ctx.fillStyle = p[1]; ctx.fillText(p[0], bx, by); bx += ctx.measureText(p[0]).width; });
    }
    ctx.restore();
  }

  /* =====================================================================
     Bắn & hiệu ứng
     ===================================================================== */
  function muzzle() {
    var cx = W / 2, cy = H - (S.small ? 70 : 76);
    return { cx: cx, cy: cy, x: cx + Math.cos(S.aim) * 66 * S.scale, y: cy + Math.sin(S.aim) * 66 * S.scale };
  }
  function aimAt(x, y) {
    var m = muzzle();
    S.aimTo = U.clamp(Math.atan2(y - m.cy, x - m.cx), -Math.PI + 0.12, -0.12);
  }
  function fire(f, kind) {
    aimAt(f.x, f.y);
    S.aim = S.aimTo;
    var m = muzzle();
    S.bullets.push({ x: m.x, y: m.y, f: f, kind: kind, sp: kind === 'big' ? 1250 : 1700, trail: [] });
    S.recoil = kind === 'big' ? 1 : 0.4;
    S.parts.push({ k: 'flash', x: m.x, y: m.y, life: 0.15, max: 0.15, r: kind === 'big' ? 34 : 18 });
    Sfx.play(kind === 'big' ? 'shoot' : 'key');
  }
  function fireAt(x, y) {
    aimAt(x, y); S.aim = S.aimTo;
    var m = muzzle();
    S.bullets.push({ x: m.x, y: m.y, tx: x, ty: y, kind: 'big', sp: 1250, trail: [] });
    S.recoil = 1;
    S.parts.push({ k: 'flash', x: m.x, y: m.y, life: 0.15, max: 0.15, r: 30 });
    Sfx.play('shoot');
  }

  function burst(x, y, n, cols, speed) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, v = U.rand(0.3, 1) * (speed || 260);
      S.parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: U.rand(0.4, 0.9), max: 0.9, size: U.rand(3, 7), col: U.pick(cols) });
    }
  }
  function floatText(x, y, text, col, size) {
    S.parts.push({ k: 'text', x: x, y: y, text: text, col: col || '#ffe066', life: 1.2, max: 1.2, size: size || 22 });
  }
  function coins(x, y, n) {
    var r = elScore.getBoundingClientRect();
    var tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    for (var i = 0; i < n; i++) {
      S.parts.push({ k: 'coin', x0: x + U.rand(-14, 14), y0: y + U.rand(-10, 10), x1: tx, y1: ty,
        cx: (x + tx) / 2 + U.rand(-120, 120), cy: Math.min(y, ty) - U.rand(40, 140), t: -i * 0.06, dur: U.rand(0.65, 0.9), life: 3, max: 3 });
    }
  }

  function comboMult() { return 1 + Math.min(Math.max(0, S.combo - 1), 20) * 0.1; }

  function addScore(n) {
    n = Math.round(n);
    if (n < 0) n = Math.max(n, -S.score);
    S.score += n;
    Progress.add(n);
    hud(true);
  }

  /* Bắn trúng & bắt được cá. Trả về số điểm. */
  function catchFish(f, base) {
    f.state = 'caught'; f.ct = 0;
    if (S.target === f) { S.target = null; syncTyper(); }
    S.combo++; S.right++;
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    var pts = Math.max(1, Math.round(base * comboMult()));
    addScore(pts);
    S.parts.push({ k: 'net', x: f.x, y: f.y, r: Math.max(46, f.L * 0.75), life: 0.8, max: 0.8 });
    S.parts.push({ k: 'ring', x: f.x, y: f.y, r0: 10, r1: f.L * 1.3, life: 0.5, max: 0.5, col: '120,240,255' });
    burst(f.x, f.y, f.golden ? 30 : 18, f.golden ? ['#ffe066', '#fff3b0', '#ffb300'] : ['#ffe066', '#7ff6ff', '#ff9ad5', '#ffffff']);
    coins(f.x, f.y, U.clamp(Math.round(pts / 8), 2, f.golden ? 12 : 7));
    floatText(f.x, f.y - f.ext - 10, '+' + pts, f.golden ? '#ffd54a' : '#fff1a8', f.golden ? 30 : 24);
    ocean.addBubble(f.x, f.y, 4, 0); ocean.addBubble(f.x + 6, f.y + 4, 3, 0.05);
    Sfx.play('hit');
    if (S.combo > 1 && S.combo % 5 === 0) {
      Sfx.play('combo');
      floatText(W / 2, S.top + 40, 'COMBO ×' + S.combo + '!', '#7ff6ff', 34);
    }
    return pts;
  }

  function wrong(f, penalty, msg) {
    S.combo = 0; S.wrong++;
    Sfx.play('wrong');
    if (f) { f.flash = 0.7; floatText(f.x, f.y - f.ext - 8, msg || '✗', '#ff7b8a', 22); }
    if (penalty) addScore(-penalty);
    elDock.classList.remove('shake'); void elDock.offsetWidth; elDock.classList.add('shake');
    S.shake = 0.18;
    hud(true);
  }

  function later(sec, fn) { S.timers.push({ t: sec, fn: fn }); }

  /* =====================================================================
     Thẻ từ vựng (nghĩa + phiên âm + ví dụ)
     ===================================================================== */
  function hiWord(text, w) {
    var esc = U.esc(text);
    var stem = w.toLowerCase().split(' ')[0];
    stem = stem.length > 4 ? stem.slice(0, stem.length - (stem.length > 6 ? 2 : 1)) : stem;
    try {
      return esc.replace(new RegExp('\\b(' + stem.replace(/[-'/\\^$*+?.()|[\]{}]/g, '\\$&') + "[a-z'-]*" + (w.indexOf(' ') > 0 ? '(?: [a-z]+){0,2}' : '') + ')', 'i'), '<mark>$1</mark>');
    } catch (e) { return esc; }
  }
  function posName(p) { return CAT.pos[p] || p; }
  function cardHTML(it, opts) {
    opts = opts || {};
    return '<div class="c-top"><b class="c-w">' + U.esc(it.w) + '</b><span class="c-ipa">' + U.esc(it.i || '') + '</span>' +
      (it.lv ? '<span class="c-lv" title="Từ của cấp ' + it.lv.toUpperCase() + '">' + it.lv.toUpperCase() + '</span>' : '') +
      '<button class="c-say" data-say="' + U.esc(it.w) + '" title="Nghe phát âm">🔊</button></div>' +
      '<div class="c-mid"><span class="pos" style="background:' + (POS_COLORS[it.p] || '#9fb4c8') + '">' + posName(it.p) + '</span> <span class="c-m">' + U.esc(it.m) + '</span></div>' +
      (it.e ? '<div class="c-ex"><span data-say="' + U.esc(it.e) + '" class="c-sent">' + hiWord(it.e, it.w) + ' <small>🔊</small></span><i>' + U.esc(it.t || '') + '</i></div>' : '') +
      (opts.note ? '<div class="c-note">' + opts.note + '</div>' : '');
  }
  /* Thẻ từ: bắn trúng -> thẻ xanh ngay chỗ con cá (showFishCard); lỡ mất -> thẻ đỏ bên trái; câu ghép xong -> thẻ vàng bên trái.
     Màn hình hẹp chỉ có chỗ cho một chồng thẻ nên thẻ mới sẽ dọn chồng bên kia. */
  function showCard(it, opts) {
    opts = opts || {};
    var ok = !opts.missed && !opts.cls;
    var box = ok ? elCardsOk : elCards, other = ok ? elCards : elCardsOk;
    if (W < 760) while (other.firstChild) other.removeChild(other.firstChild);
    var c = U.el('div', 'card' + (ok ? ' ok' : '') + (opts.missed ? ' missed' : '') + (opts.cls ? ' ' + opts.cls : ''), cardHTML(it, opts));
    box.insertBefore(c, box.firstChild);
    while (box.children.length > 3) box.removeChild(box.lastChild);
    var ttl = opts.ttl || (opts.missed ? 6500 : 5200);
    setTimeout(function () { c.classList.add('out'); setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 450); }, ttl);
  }
  /* Thẻ xanh hiện ngay chỗ con cá vừa bắn trúng (không che lẫn nhau, không lấn xuống ô gõ) — dùng cho Gõ theo từ, Đoán từ ẩn và các bài nghe */
  function showFishCard(it, f) {
    var c = U.el('div', 'card ok fc', cardHTML(it));
    var cw = Math.min(W < 760 ? 280 : 320, W - 16);
    c.style.width = cw + 'px'; c.style.visibility = 'hidden';
    elFishCards.appendChild(c);
    while (elFishCards.children.length > 3) elFishCards.removeChild(elFishCards.firstChild);
    var ch = c.offsetHeight;
    var minY = S.top, maxY = Math.max(minY, elDock.getBoundingClientRect().top - 8 - ch);
    var x = U.clamp(f.x - cw / 2, 8, W - cw - 8);
    var y0 = U.clamp(f.y - ch / 2, minY, maxY);
    var others = Array.prototype.filter.call(elFishCards.children, function (o) { return o !== c && !o.classList.contains('out'); })
      .map(function (o) { return { x: o.offsetLeft, y: o.offsetTop, w: o.offsetWidth, h: o.offsetHeight }; });
    function free(y) {
      return !others.some(function (o) { return x < o.x + o.w + 6 && o.x < x + cw + 6 && y < o.y + o.h + 6 && o.y < y + ch + 6; });
    }
    var y = y0, tries = [y0, y0 - ch - 10, y0 + ch + 10, minY, maxY];
    for (var i = 0; i < tries.length; i++) { var t = U.clamp(tries[i], minY, maxY); if (free(t)) { y = t; break; } }
    c.style.left = x + 'px'; c.style.top = y + 'px';
    c.style.transformOrigin = U.clamp(f.x - x, 0, cw) + 'px ' + U.clamp(f.y - y, 0, ch) + 'px';
    c.style.visibility = '';
    setTimeout(function () { c.classList.add('out'); setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 450); }, 4300);
  }
  function toast(msg, ms) {
    elToast.innerHTML = msg;
    elToast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { elToast.classList.remove('show'); }, ms || 2600);
  }

  /* =====================================================================
     Các chế độ chơi
     ===================================================================== */
  function pickItems(items, n) {
    var take = function (list, k) {
      var arr = U.shuffle(list.slice());
      arr.sort(function (a, b) { return Progress.known(a.w) - Progress.known(b.w); });
      return arr.slice(0, k);
    };
    // ±1 cấp: chia lượt theo trọng số — cấp của trang 2 phần, mỗi cấp bên cạnh 1 phần
    var groups = {};
    items.forEach(function (it) { (groups[it.lv || ''] = groups[it.lv || ''] || []).push(it); });
    var keys = Object.keys(groups);
    if (keys.length < 2 || n >= items.length) return take(items, n);
    var wt = function (k) { return k === '' ? 2 : 1; }, tot = 0, quota = {}, left = n;
    keys.forEach(function (k) { tot += wt(k); });
    keys.forEach(function (k) { quota[k] = Math.min(groups[k].length, Math.round(n * wt(k) / tot)); left -= quota[k]; });
    var byW = keys.slice().sort(function (a, b) { return wt(b) - wt(a); });
    for (var ki = 0; left > 0 && ki < n * 4; ki++) { var kk = byW[ki % byW.length]; if (quota[kk] < groups[kk].length) { quota[kk]++; left--; } } // chia đều phần còn thiếu
    while (left < 0) { var dn = byW.slice().reverse().filter(function (k) { return quota[k] > 0; })[0]; quota[dn]--; left++; }
    var out = [];
    keys.forEach(function (k) { out = out.concat(take(groups[k], quota[k])); });
    return U.shuffle(out);
  }
  /* ±1 cấp: trang chủ đề đơn có thêm từ của cấp liền dưới/liền trên (trường "lv"); Cài đặt "Đúng cấp" thì bỏ chúng */
  var POOL = Settings.range === 'exact' ? G.items.filter(function (it) { return !it.lv; }) : G.items;
  var NB_LV = POOL.reduce(function (o, it) { if (it.lv && o.indexOf(it.lv) < 0) o.push(it.lv); return o; }, []).sort();
  var RANGE = NB_LV.length ? ' <small>(' + LEVEL.name + ' ±1: có thêm từ ' + NB_LV.map(function (l) { return l.toUpperCase(); }).join(' và ') +
    ' cùng chủ đề — chọn <b>Đúng cấp</b> ở Cài đặt nếu chỉ muốn từ ' + LEVEL.name + ')</small>' : '';

  // "của chủ đề" / "của cấp B1" / "của IELTS tổng hợp" — dùng ở màn Bắt đầu
  var SCOPE = G.topic === 'mixed' ? 'cấp ' + LEVEL.name : CAT.groups[G.topic] ? CAT.topicById(G.topic).name : 'chủ đề';

  /* ---------- 1 & 2. Gõ theo từ / Đoán từ ẩn ---------- */
  function VocabMode(recall) {
    var N = Math.min(Settings.count, POOL.length);
    var queue = pickItems(POOL, N).map(function (it) { return { it: it, tries: 0 }; });
    var caught = [], missed = [];
    var prefix = '';
    function applyPrefix() {
      alive().forEach(function (f) {
        if (f !== S.target) f.typed = prefix && f.word.toLowerCase().indexOf(prefix) === 0 ? prefix.length : 0;
      });
    }
    var m = {
      kind: recall ? 'word' : 'char',
      laneH: recall ? 118 : 92, labelH: recall ? 47 : 29,
      maxFish: recall ? 3 : (G.level === 'a1' || G.level === 'a2' ? 5 : 4),
      gap: recall ? [2.6, 3.8] : [1.2, 2.2],
      crossTime: function (f) { return recall ? 25 + f.word.length * 0.45 : 13 + f.word.length * 0.55; },
      placeholder: recall ? 'Gõ từ tiếng Anh rồi Enter…' : 'Gõ chữ dưới con cá…',
      roundInfo: function () {
        return '🎲 Lượt này: <b>' + N + '</b> từ ngẫu nhiên trong <b>' + POOL.length + '</b> từ của ' + SCOPE + RANGE +
          (N < POOL.length ? ' <small>(đổi số từ mỗi lượt ở <b>Cài đặt</b> trang chủ — có mục <b>Tất cả</b>)</small>' : '');
      },
      tips: recall ? [
        'Đọc <b>chữ cái đầu + loại từ + nghĩa</b>, gõ cả từ rồi nhấn <kbd>Enter</kbd>.',
        '<kbd>Tab</kbd> hoặc 💡: hiện thêm 1 chữ cái cho con cá sắp bơi mất (giảm điểm từ đó).',
        'Cá bơi mất thì từ sẽ hiện ra và quay lại sau để bạn ôn.'
      ] : [
        'Gõ chữ cái đầu để <b>khóa mục tiêu</b>, gõ tiếp để bắn từng phát.',
        'Bắn trúng: <b style="color:var(--green)">thẻ xanh</b> hiện nghĩa + phiên âm ngay chỗ con cá và đọc to từ. Combo càng dài điểm càng cao.',
        '<kbd>Esc</kbd>: bỏ mục tiêu · bấm vào cá để chọn mục tiêu khác.'
      ],
      progressText: function () { return caught.length + '/' + N; },
      wantSpawn: function () {
        if (!queue.length) return null;
        var idx = 0;
        if (!recall) {
          var used = {};
          alive().forEach(function (f) { used[f.word[0].toLowerCase()] = 1; });
          for (var i = 0; i < queue.length; i++) if (!used[queue[i].it.w[0].toLowerCase()]) { idx = i; break; }
        }
        var q = queue.splice(idx, 1)[0];
        return { word: q.it.w, data: q, golden: Math.random() < 0.08 };
      },
      label: function (f) {
        var it = f.data.it;
        if (!recall) {
          return { a: [[f.word.slice(0, f.typed), '#ffd54a'], [f.word.slice(f.typed), '#ffffff']] };
        }
        var mask = '';
        for (var i = 0; i < f.word.length; i++) {
          var ch = f.word[i];
          if (ch === ' ') mask += '   ';
          else mask += (i < f.revealed || !/[a-z]/i.test(ch) ? ch : '_') + (i < f.word.length - 1 && f.word[i + 1] !== ' ' ? ' ' : '');
        }
        return {
          a: [[mask.charAt(0), '#7ff6ff'], [mask.slice(1), '#ffffff']],
          tag: [posName(it.p), POS_COLORS[it.p] || '#9fb4c8'],
          b: [[it.m, '#cfeaff']]
        };
      },
      // ----- gõ từng chữ (chế độ Gõ theo từ)
      // Khi nhiều cá cùng tiền tố, giữ "prefix" chung cho tới khi chỉ còn 1 con khớp.
      // Trả về true nếu chữ được nhận (để phím xóa chỉ gỡ đúng những chữ đã nhận).
      onChar: function (ch) {
        ch = ch.toLowerCase();
        if (!/[a-z'\- ]/.test(ch)) return false;
        var f = S.target;
        if (f && f.state !== 'swim') f = S.target = null;
        if (!f) {
          if (!prefix && !/[a-z]/.test(ch)) return false;
          if (ch === ' ' && m.confirm()) return true;
          var np = prefix + ch;
          var c = alive().filter(function (x) { return !x.doomed && x.word.toLowerCase().indexOf(np) === 0; });
          if (!c.length) { wrong(null, 0); return false; }
          prefix = np; applyPrefix();
          c.sort(function (a, b) { return progressOf(b) - progressOf(a); });
          if (c.length === 1) {
            S.target = c[0]; prefix = '';
            if (c[0].typed >= c[0].word.length) { c[0].doomed = true; S.target = null; fire(c[0], 'big'); return true; }
          }
          fire(c[0], 'pellet');
          return true;
        }
        var w = f.word.toLowerCase(), exp = w.charAt(f.typed);
        if (ch === exp) f.typed++;
        else if (!/[a-z]/.test(exp) && w.charAt(f.typed + 1) === ch) f.typed += 2;
        else if (!/[a-z]/.test(ch)) return false;
        else { wrong(f, 0); return false; }
        aimAt(f.x, f.y);
        if (f.typed >= w.length) {
          f.doomed = true; S.target = null;
          fire(f, 'big');
        } else {
          fire(f, 'pellet');
        }
        return true;
      },
      onBackspace: function () {
        var f = S.target;
        if (!f) { if (prefix) { prefix = prefix.slice(0, -1); applyPrefix(); } return; }
        f.typed = Math.max(0, f.typed - 1);
        if (!f.typed) S.target = null;
      },
      typedText: function () { return S.target ? S.target.word.slice(0, S.target.typed) : prefix; },
      release: function () { if (S.target) { S.target.typed = 0; S.target = null; } prefix = ''; applyPrefix(); },
      // Enter/Space khi tiền tố trùng khớp trọn một từ (vd "car" trong khi còn "card")
      confirm: function () {
        if (recall || !prefix) return false;
        var f = alive().find(function (x) { return !x.doomed && x.word.toLowerCase() === prefix; });
        if (!f) return false;
        prefix = ''; applyPrefix();
        f.typed = f.word.length; f.doomed = true;
        fire(f, 'big');
        syncTyper();
        return true;
      },
      // ----- gõ cả từ (chế độ Đoán từ ẩn)
      onSubmit: function (text) {
        var n = U.norm(text);
        if (!n) return;
        var c = alive().filter(function (f) { return !f.doomed && U.norm(f.word) === n; });
        if (c.length) {
          c.sort(function (a, b) { return progressOf(b) - progressOf(a); });
          c[0].doomed = true;
          fire(c[0], 'big');
          clearTyper();
        } else {
          wrong(null, Math.round(LP * 0.2));
          toast('✗ <b>' + U.esc(text) + '</b> chưa đúng — thử lại hoặc bấm 💡');
        }
      },
      onClickFish: function (f) {
        if (recall || !f || f.doomed) return;
        if (S.target && S.target !== f) S.target.typed = 0;
        prefix = ''; applyPrefix();
        S.target = f; f.typed = 0;
        aimAt(f.x, f.y);
        syncTyper();
      },
      hint: function () {
        var c = alive().filter(function (f) { return !f.doomed; });
        if (!c.length) return;
        c.sort(function (a, b) { return progressOf(b) - progressOf(a); });
        var f = c[0], r = f.revealed;
        while (r < f.word.length && !/[a-z]/i.test(f.word[r])) r++;
        if (r >= f.word.length - 1) { Speech.speak(f.word); f.hints++; f.hl = 1.5; return; }
        f.revealed = r + 1; f.hints++; f.hl = 1.5;
        f.lw = labelWidth(f);
        Sfx.play('hint');
      },
      onHit: function (f) {
        var it = f.data.it;
        var base = LP * (recall ? 1.5 * Math.max(0.3, 1 - 0.3 * f.hints) : 1) * (f.golden ? 2 : 1);
        catchFish(f, base);
        Progress.word(it.w, true);
        caught.push(it);
        showFishCard(it, f);
        Speech.speak(it.w);
      },
      onEscape: function (f) {
        var q = f.data;
        S.combo = 0;
        Progress.word(q.it.w, false);
        q.tries++;
        if (q.tries < 2) queue.splice(Math.min(queue.length, U.randInt(1, 3)), 0, q);
        else missed.push(q.it);
        showCard(q.it, { missed: true, note: q.tries < 2 ? 'Con cá này sẽ quay lại — nhớ từ nhé!' : '' });
        Sfx.play('miss');
        floatText(f.dir > 0 ? W - 70 : 70, f.y, 'Lỡ mất!', '#ff9aa6', 18);
        hud(true);
      },
      isDone: function () {
        return !queue.length && !S.fish.some(function (f) { return f.state === 'swim' || f.doomed && f.state !== 'caught'; }) && !S.bullets.length;
      },
      summary: function () {
        var row = function (it, ok) {
          return '<li class="' + (ok ? 'ok' : 'bad') + '"><button class="mini-say" data-say="' + U.esc(it.w) + '">🔊</button>' +
            '<b>' + U.esc(it.w) + '</b> <span class="ipa">' + U.esc(it.i) + '</span> <span class="pos" style="background:' + (POS_COLORS[it.p] || '#9fb4c8') + '">' + posName(it.p) + '</span> ' + U.esc(it.m) + '</li>';
        };
        var html = '';
        if (missed.length) html += '<h4>✗ Cần ôn lại (' + missed.length + ')</h4><ul class="wlist">' + missed.map(function (it) { return row(it, false); }).join('') + '</ul>';
        html += '<h4>✓ Đã bắn được (' + caught.length + ')</h4><ul class="wlist">' + caught.map(function (it) { return row(it, true); }).join('') + '</ul>';
        return html;
      }
    };
    if (!recall) { delete m.onSubmit; delete m.hint; }
    return m;
  }

  /* ---------- 3. Ghép câu ---------- */
  function tokenize(e) {
    return e.trim().split(/\s+/).map(function (raw, i) {
      var clean = raw.replace(/^[.,!?]+|[.,!?]+$/g, '');
      if (i === 0 && !/^I($|')/.test(clean)) clean = clean.charAt(0).toLowerCase() + clean.slice(1);
      return { raw: raw, clean: clean };
    });
  }

  function SentenceMode() {
    var withE = POOL.filter(function (it) { return it.e; });
    var nS = Settings.count >= 999 ? withE.length : U.clamp(Math.round(Settings.count / 3), 4, 12);
    var list = pickItems(withE, nS).map(function (it) {
      return { it: it, tokens: tokenize(it.e), idx: 0, got: {}, q: {}, mistakes: 0, hinted: false };
    });
    var extra = {};
    POOL.forEach(function (it) { if (it.e) tokenize(it.e).forEach(function (t) { if (t.clean.length > 1) extra[t.clean.toLowerCase()] = t.clean; }); });
    var extraWords = Object.keys(extra).map(function (k) { return extra[k]; });
    var si = 0, between = false, done = [];

    function cur() { return list[si]; }
    function render() {
      var c = cur();
      if (!c) return;
      document.getElementById('sVi').textContent = c.it.t;
      document.getElementById('sCount').textContent = 'Câu ' + (si + 1) + '/' + list.length;
      var fly = {};
      S.fish.forEach(function (f) { if (f.pending && f.seqIdx != null) fly[f.seqIdx] = 1; });
      var html = c.tokens.map(function (t, i) {
        if (i < c.idx || c.got[i]) return '<span class="slot done">' + U.esc(t.raw) + '</span>';
        if (c.q[i] || fly[i]) return '<span class="slot q" title="Sẽ tự bắn khi cá mang từ này bơi ra">' + U.esc(t.raw) + '</span>';
        var wch = Math.max(2, t.clean.length) * 0.62 + 0.6;
        return '<span class="slot' + (i === c.idx ? ' cur' : '') + '" style="min-width:' + wch.toFixed(1) + 'em"></span>';
      }).join(' ');
      document.getElementById('sSlots').innerHTML = html;
    }
    function needed() {
      var c = cur();
      if (!c || between) return [];
      var counts = {};
      alive().forEach(function (f) { if (!f.distractor) { var k = f.word.toLowerCase(); counts[k] = (counts[k] || 0) + 1; } });
      var need = [];
      for (var i = c.idx; i < c.tokens.length; i++) {
        if (c.got[i]) continue;
        var k = c.tokens[i].clean.toLowerCase();
        if (counts[k] > 0) counts[k]--; else need.push(i);
      }
      return need;
    }
    /* Vị trí từ kế tiếp chưa có ai "nhận": bỏ qua ô đã điền, ô đang có đạn bay tới
       (bắn theo chuỗi) và ô khớp với con cá vừa bấm mà đạn chưa tới. */
    function nextFree(c) {
      var p = c.idx;
      var flying = alive().filter(function (f) { return f.pending && f.seqIdx == null; }).map(function (f) { return U.norm(f.word); });
      while (p < c.tokens.length) {
        if (c.got[p] || c.q[p] || S.fish.some(function (f) { return f.pending && f.seqIdx === p; })) { p++; continue; }
        var j = flying.indexOf(U.norm(c.tokens[p].clean));
        if (j < 0) break;
        flying.splice(j, 1); p++;
      }
      return p;
    }
    function advance(c) {
      while (c.got[c.idx]) c.idx++;
      render();
      if (c.idx >= c.tokens.length) complete();
    }
    function skipTaken(c, p) {
      while (p < c.tokens.length && (c.got[p] || c.q[p])) p++;
      return p;
    }
    function shoot(f, p, delay) {
      f.pending = true; f.seqIdx = p;
      if (!delay) { fire(f, 'big'); return; }
      later(delay, function () { if (f.state === 'swim') fire(f, 'big'); else { f.pending = false; f.seqIdx = null; } });
    }
    function fishFor(w, visible) {
      return alive().filter(function (x) { return !x.pending && U.norm(x.word) === w && (!visible || x.x > 24 && x.x < W - 24); })
        .sort(function (a, b) { return (a.distractor ? 1 : 0) - (b.distractor ? 1 : 0); })[0];
    }
    /* Gõ nhiều từ cách nhau bằng dấu cách: kiểm tra lần lượt từng từ theo thứ tự câu.
       Từ đúng có cá trên màn hình → bắn ngay; chưa có cá → xếp hàng, tự bắn khi cá bơi ra.
       Gặp từ sai → dừng lại, giữ phần từ sai trở đi trong ô gõ để sửa. */
    var queuedTip = false;
    function submitMany(words, tail) {
      tail = tail || '';
      var c = cur();
      if (!c || between) return;
      var p = nextFree(c), fired = 0, queued = 0, k = 0, stop = '';
      for (; k < words.length; k++) {
        var w = U.norm(words[k]);
        if (p >= c.tokens.length) { stop = 'full'; break; }
        if (w !== U.norm(c.tokens[p].clean)) { stop = 'wrong'; break; }
        var f = fishFor(w);
        if (f) { shoot(f, p, fired * 0.09); fired++; }
        else { c.q[p] = w; queued++; }
        p = skipTaken(c, p + 1);
      }
      var ok = fired + queued;
      if (ok) render();
      if (stop === 'wrong') {
        // Từ sai có cá mang nó → tính là bắn nhầm (trừ điểm, mất combo), mỗi lỗi chỉ phạt một lần.
        // Không có cá nào mang từ đó (thường là gõ nhầm chính tả) → chỉ nhắc, không trừ điểm.
        var wf = fishFor(U.norm(words[k])), key = p + '|' + U.norm(words[k]);
        if (wf && c.lastWrong !== key) { c.mistakes++; wrong(wf, Math.round(LP * 0.3)); }
        else Sfx.play('wrong');
        c.lastWrong = key;
        toast('✗ <b>' + U.esc(words[k]) + '</b> chưa đúng' + (wf ? '' : ' (không có cá nào mang từ này)') +
          (ok ? ' — đã nhận ' + ok + ' từ đúng trước đó' : '') + '. Sửa rồi gõ tiếp.', 3400);
      } else if (stop === 'full') {
        toast('Câu đã đủ từ — phần thừa đã bỏ qua.');
      } else if (queued && !queuedTip) {
        queuedTip = true;
        toast('Từ đúng nhưng chưa có cá sẽ <b>tự bắn khi cá bơi ra</b> (ô chữ nghiêng).', 3000);
      }
      if (stop === 'wrong') {
        typer.value = words.slice(k).join(' ') + (tail ? ' ' + tail : '');
        if (!IS_TOUCH) { typer.focus(); typer.setSelectionRange(0, words[k].length); }
      } else typer.value = stop === 'full' ? '' : tail;
      buf = '';
    }
    /* Gõ dấu cách sau một từ = bắn từ đó (gõ liền cả câu cũng được). */
    function spaceFire(v) {
      var mm = /^\s*(.*\S)\s+(\S*)$/.exec(v);
      if (!mm) return;
      var words = mm[1].split(/\s+/).filter(function (w) { return U.norm(w); });
      if (words.length) submitMany(words, mm[2]);
    }
    var qT = 0;
    function runQueue(dt) {
      var c = cur();
      if (!c || between) return;
      if ((qT -= dt) > 0) return;
      qT = 0.12;
      var keys = Object.keys(c.q).map(Number).sort(function (a, b) { return a - b; });
      for (var i = 0; i < keys.length; i++) {
        var p = keys[i];
        if (p < c.idx || c.got[p]) { delete c.q[p]; continue; }
        var f = fishFor(c.q[p], true);
        if (f) { delete c.q[p]; shoot(f, p, 0); return; }   // mỗi nhịp bắn một con cho đẹp
      }
    }

    var m = {
      kind: 'word', laneH: 84, labelH: 29, maxFish: 6, gap: [0.55, 1.1],
      crossTime: function () { return 17; },
      placeholder: IS_TOUCH ? 'Chạm vào cá… hoặc gõ từ + dấu cách' : 'Bấm vào cá — hoặc gõ từ rồi Dấu cách / Enter',
      tips: [
        'Đọc câu tiếng Việt, <b>bắn các con cá theo đúng thứ tự từ</b> để ghép câu tiếng Anh.',
        'Bấm/chạm vào cá để bắn — hoặc gõ từ rồi <kbd>Dấu cách</kbd> / <kbd>Enter</kbd>.',
        'Gõ <b>liền cả câu</b> cũng được: mỗi từ đúng được bắn ngay, <b>dừng ở từ sai</b> để bạn sửa. Từ chưa có cá sẽ tự bắn khi cá bơi ra.',
        '🔊 nghe câu mẫu · 💡 chỉ ra con cá đúng (thưởng câu giảm một nửa).'
      ],
      progressText: function () { return Math.min(si + 1, list.length) + '/' + list.length + ' câu'; },
      roundInfo: function () {
        return '🎲 Lượt này: <b>' + list.length + '</b> câu ngẫu nhiên trong <b>' + withE.length + '</b> câu của ' + SCOPE + RANGE +
          (list.length < withE.length ? ' <small>(chọn <b>Tất cả</b> ở Cài đặt để ghép hết)</small>' : '');
      },
      update: runQueue,
      init: function () {
        showPanel('<div class="s-vi"><span class="flag">VI</span><span id="sVi"></span></div>' +
          '<div class="s-slots" id="sSlots"></div>' +
          '<div class="s-bar"><span id="sCount" class="pill"></span><button class="sbtn" id="sSay">🔊 Nghe câu</button><button class="sbtn" id="sHint">💡 Gợi ý</button></div>');
        document.getElementById('sSay').onclick = function () { var c = cur(); if (c) Speech.speak(c.it.e); };
        document.getElementById('sHint').onclick = function () { m.hint(); };
        render();
      },
      urgent: function () { var n = needed(); var c = cur(); return !!c && n.length > 0 && n[0] === c.idx; },
      isNeeded: function (f) { var c = cur(); return !!c && !f.distractor && c.tokens.slice(c.idx, c.idx + 3).some(function (t) { return t.clean.toLowerCase() === f.word.toLowerCase(); }); },
      wantSpawn: function () {
        var c = cur();
        if (!c || between) return null;
        var need = needed();
        if (need.length) {
          var pick = need[0] === c.idx ? need[0] : need[Math.floor(Math.random() * Math.min(3, need.length))];
          return { word: c.tokens[pick].clean };
        }
        var nd = alive().filter(function (f) { return f.distractor; }).length;
        if (nd >= 2) return null;
        var used = {};
        c.tokens.forEach(function (t) { used[t.clean.toLowerCase()] = 1; });
        alive().forEach(function (f) { used[f.word.toLowerCase()] = 1; });
        var cands = extraWords.filter(function (w) { return !used[w.toLowerCase()]; });
        if (!cands.length) return null;
        return { word: U.pick(cands), distractor: true };
      },
      label: function (f) { return { a: [[f.word, '#ffffff']] }; },
      onClickFish: function (f, x, y) {
        if (!f) { fireAt(x, y); return; }
        if (f.pending) return;
        f.pending = true; fire(f, 'big');
      },
      onSubmit: function (text) {
        var words = String(text).trim().split(/\s+/).filter(function (w) { return U.norm(w); });
        if (words.length) submitMany(words, '');
      },
      spaceFire: spaceFire,
      hint: function () {
        var c = cur();
        if (!c || between) return;
        var p = nextFree(c);
        if (p >= c.tokens.length) return;
        c.hinted = true;
        var want = c.tokens[p].clean.toLowerCase();
        var f = alive().find(function (x) { return x.word.toLowerCase() === want; });
        if (f) f.hl = 3;
        Sfx.play('hint');
      },
      onHit: function (f) {
        f.pending = false;
        var seq = f.seqIdx; f.seqIdx = null;
        var c = cur();
        if (!c || between || f.state !== 'swim') return;
        if (seq != null) {          // đạn của chuỗi gõ: thứ tự đã được kiểm tra lúc gõ
          catchFish(f, LP * 0.4);
          c.got[seq] = true;
          advance(c);
          return;
        }
        var t = c.tokens[c.idx];
        if (U.norm(f.word) === U.norm(t.clean)) {
          catchFish(f, LP * 0.4);
          c.idx++;
          advance(c);
        } else {
          c.mistakes++;
          wrong(f, Math.round(LP * 0.3));
        }
      },
      onEscape: function () { },
      isDone: function () { return si >= list.length; },
      summary: function () {
        return '<h4>Các câu đã ghép</h4><ul class="slist">' + done.map(function (c) {
          return '<li><button class="mini-say" data-say="' + U.esc(c.it.e) + '">🔊</button><div><b>' + hiWord(c.it.e, c.it.w) + '</b>' +
            '<i>' + U.esc(c.it.t) + '</i><small>' + U.esc(c.it.w) + ' ' + U.esc(c.it.i) + ' — ' + U.esc(c.it.m) + (c.mistakes ? ' · sai ' + c.mistakes + ' lần' : ' · hoàn hảo ✨') + '</small></div></li>';
        }).join('') + '</ul>';
      }
    };

    function complete() {
      var c = cur();
      between = true;
      var bonus = LP * 2 * (c.mistakes === 0 ? 1.5 : 1) * (c.hinted ? 0.5 : 1);
      addScore(bonus);
      floatText(W / 2, S.top + 50, (c.mistakes === 0 ? 'Hoàn hảo! ' : 'Hoàn thành! ') + '+' + Math.round(bonus), '#7ff6ff', 30);
      Sfx.play('combo');
      Speech.speak(c.it.e);
      showCard(c.it, { cls: 'sent', ttl: 6000 });
      alive().forEach(function (f) { f.state = 'flee'; });
      done.push(c);
      later(2.4, function () {
        si++; between = false;
        if (si < list.length) { render(); layout(); }
        hud(true);
      });
    }
    return m;
  }

  /* ---------- 4–5. Nghe bản tin (giọng máy) / Giọng thật (bản ghi âm) ---------- */
  function ListenMode() {
    var passages = G.items;
    var key = 'lp_' + PATH;
    var last = Store.get(key, null);
    var pi = last == null ? Math.floor(Math.random() * passages.length) : (last + 1) % passages.length;
    Store.set(key, pi);
    var P = passages[pi];
    // Hội thoại: "sp" = danh sách nhân vật [{n: tên, g: 'f'|'m'}], lời trong "text" mở đầu bằng "A: ", "B: ", "C: "
    var SP = Array.isArray(P.sp) && P.sp.length ? P.sp : null;
    function splitSents(t) {
      return (t.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [t]).map(function (s) { return s.trim(); }).filter(Boolean);
    }
    function splitTurns(t) {
      var out = [], re = /(^|\s)([A-C]):\s+/g, m, cur = null, pos = 0;
      while ((m = re.exec(t))) {
        if (cur) cur.text = t.slice(pos, m.index).trim();
        cur = { who: m[2].charCodeAt(0) - 65, text: '' }; out.push(cur);
        pos = re.lastIndex;
      }
      if (cur) cur.text = t.slice(pos).trim();
      return out;
    }
    function spName(k) { return (SP && SP[k] && SP[k].n) || String.fromCharCode(65 + k); }
    var turns = SP ? splitTurns(P.text) : null;
    var sents = [], sentWho = [];
    if (turns) turns.forEach(function (tu) { splitSents(tu.text).forEach(function (x) { sents.push(x); sentWho.push(tu.who); }); });
    else sents = P.sents ? P.sents.slice() : splitSents(P.text);
    var fullText = P.text || sents.join(' ');
    var blanks = [], plain = [];
    var sentHTML = sents.map(function (s, i) {
      plain.push(s.replace(/[\[\]]/g, ''));
      var body = U.esc(s).replace(/\[([^\]]+)\]/g, function (m0, w) {
        var id = blanks.length;
        blanks.push({ ans: w, sent: i });
        return '<span class="blank" data-b="' + id + '" style="min-width:' + (w.length * 0.6 + 1.2).toFixed(1) + 'em"></span>';
      });
      return '<span class="sent" data-s="' + i + '">' + body + '</span>';
    });
    var html;
    if (turns) {
      var si0 = 0;
      html = turns.map(function (tu) {
        var n = splitSents(tu.text).length, part = sentHTML.slice(si0, si0 + n).join(' ');
        si0 += n;
        return '<div class="turn sp' + tu.who + '"><b class="who">' + U.esc(spName(tu.who)) + ':</b> ' + part + '</div>';
      }).join('');
    } else html = sentHTML.join(' ');
    // giọng đọc cho từng nhân vật (chọn lúc phát vì danh sách giọng có thể tải muộn)
    var castCache = null;
    function voiceFor(i) {
      if (!SP) return null;
      if (!castCache) {
        castCache = SP.map(function (x) { return Speech.cast(x.g); });
        // hai nhân vật trùng giọng → đổi cao độ cho dễ phân biệt
        for (var a = 0; a < castCache.length; a++) for (var b = 0; b < a; b++) {
          if (castCache[a].voice === castCache[b].voice && Math.abs(castCache[a].pitch - castCache[b].pitch) < 0.1) castCache[a] = { voice: castCache[a].voice, pitch: castCache[b].pitch + (SP[a].g === 'f' ? 0.16 : -0.16) };
        }
      }
      return castCache[sentWho[i]] || null;
    }
    // bản dịch hội thoại: thay "A:" bằng tên nhân vật, mỗi lượt lời một dòng
    function trHTML() {
      var t = U.esc(P.tr || '');
      if (!SP) return t;
      return t.replace(/(^|\s)([A-C]):\s+/g, function (m0, pre, L) {
        return (pre ? '<br>' : '') + '<b class="who sp' + (L.charCodeAt(0) - 65) + '">' + U.esc(spName(L.charCodeAt(0) - 65)) + ':</b> ';
      });
    }
    var bi = 0, finished = false;
    var pool = {};
    (G.extra || []).forEach(function (w) { pool[w.toLowerCase()] = w; });
    var answers = blanks.map(function (b) { return b.ans; });
    // nghĩa theo ngữ cảnh của chỗ trống thứ k (trường "g" của bài)
    function gloss(k) {
      var g = P.g && P.g[k];
      return g && g.m ? { w: blanks[k].ans, p: g.p, i: g.i, m: g.m } : null;
    }
    var GENRE = P.type && CAT.genres && CAT.genres[P.type];
    var CFMT = (CAT.clipFmts && CAT.clipFmts[P.fmt || P.kind]) || ['📻', 'Bản tin'];

    // ----- phát âm thanh: file ghi âm thật ("audio" + "times"), clip YouTube ("yt") hoặc giọng đọc máy (TTS)
    var playTok = 0, played = -1, chainTo = -1, chainOn = false, yt = null, ytStop = null;
    var au = null, auStop = 0, auCur = -1, auReady = false;
    if (P.audio && P.times && window.Audio) {
      au = new Audio();
      au.preload = 'auto';
      au.addEventListener('canplay', function () { auReady = true; var st = document.getElementById('lLoad'); if (st) st.remove(); });
      au.addEventListener('error', function () {
        if (!au) return;
        au = null; chainOn = false;
        toast('⚠️ Không tải được bản ghi âm — tạm dùng giọng đọc của máy.', 5000);
        var st = document.getElementById('lLoad'); if (st) st.textContent = ' · giọng máy';
      });
      au.addEventListener('timeupdate', function () { auTick(); });
      au.src = (G.base || '') + P.audio;
    }
    function auRate() { if (au) { au.playbackRate = Settings.rate || 1; if ('preservesPitch' in au) au.preservesPitch = true; } }
    function auTick() {
      if (!au || !chainOn) return;
      var t = au.currentTime, tm = P.times, k = -1;
      for (var i = 0; i < tm.length; i++) if (t >= tm[i][0] - 0.12) k = i;
      if (k !== auCur) { auCur = k; setSpeaking(k); }
      if (k > 0) played = Math.max(played, k - 1);
      if (t >= auStop || au.ended) {
        au.pause(); chainOn = false; auCur = -1;
        played = Math.max(played, chainTo);
        setSpeaking(-1);
      }
    }
    function setSpeaking(i) {
      var els = elPanel.querySelectorAll('.sent');
      for (var k = 0; k < els.length; k++) els[k].classList.toggle('speaking', +els[k].getAttribute('data-s') === i);
      if (i >= 0 && els[i] && els[i].scrollIntoView) {
        var box = document.getElementById('lText');
        if (box) box.scrollTop = Math.max(0, els[i].offsetTop - box.offsetTop - 30);
      }
    }
    function playRange(from, to) {
      if (au) {
        to = Math.min(to, P.times.length - 1);
        playTok++;
        chainTo = to; chainOn = true; auCur = -1;
        auStop = P.times[to][1] + 0.2;
        auRate();
        try { au.currentTime = Math.max(0, P.times[from][0] - 0.05); } catch (e) { }
        var pr = au.play();
        if (pr && pr.catch) pr.catch(function () { chainOn = false; toast('Bấm <b>🔁 Câu này</b> để nghe.', 3000); });
        return;
      }
      if (P.yt) { ytPlay(from); return; }
      var tok = ++playTok;
      chainTo = to; chainOn = true;
      var step = function (i) {
        if (tok !== playTok) return;
        if (i > chainTo || i >= plain.length) { chainOn = false; setSpeaking(-1); return; }
        setSpeaking(i);
        var vc = voiceFor(i);
        Speech.speak(plain[i], { rate: Settings.rate, voice: vc && vc.voice, pitch: vc && vc.pitch, onend: function () {
          if (tok !== playTok) return;
          played = Math.max(played, i);
          setTimeout(function () { step(i + 1); }, 220);
        } });
      };
      step(from);
    }
    function playUpTo(s) {
      if (P.yt && !au) { if (P.yt.times) ytPlay(s); return; }
      if (chainOn) {
        chainTo = Math.max(chainTo, s);
        if (au) auStop = P.times[Math.min(chainTo, P.times.length - 1)][1] + 0.2;
        return;
      }
      playRange(Math.min(played + 1, s), s);
    }
    function stopAudio() {
      playTok++; chainOn = false; auCur = -1;
      if (au) au.pause();
      Speech.stop(); setSpeaking(-1);
      if (yt && yt.pauseVideo) yt.pauseVideo();
    }
    function srcLine() {
      var c = P.src;
      if (!c) return '';
      return '<div class="l-src">' + CFMT[0] + ' Giọng thật · ' + (P.fmt ? U.esc(CFMT[1]) + ' · ' : '') +
        (c.url ? '<a href="' + U.esc(c.url) + '" target="_blank" rel="noopener">' + U.esc(c.name) + '</a>' : U.esc(c.name)) +
        (c.date ? ' · ' + U.esc(c.date) : '') + (au && !auReady ? '<span id="lLoad"> · đang tải…</span>' : '') + '</div>';
    }
    function ytPlay(s) {
      if (!yt || !yt.seekTo) return;
      var y = P.yt, times = y.times;
      var from = (times && s != null && times[s] != null) ? times[s] : (y.start || 0);
      ytStop = (times && s != null && times[s + 1] != null) ? times[s + 1] : (y.end || null);
      yt.seekTo(from, true); yt.playVideo();
    }
    function ytInit() {
      var box = document.getElementById('lYt');
      box.classList.remove('hidden');
      var mk = function () {
        yt = new window.YT.Player('lYtPlayer', {
          videoId: P.yt.id, width: 240, height: 135,
          playerVars: { start: P.yt.start || 0, end: P.yt.end || undefined, rel: 0, playsinline: 1, modestbranding: 1 }
        });
      };
      if (window.YT && window.YT.Player) mk();
      else {
        window.onYouTubeIframeAPIReady = mk;
        var sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(sc);
      }
    }

    var cdOn = false;
    function countdown(sec) {
      var ctl = elPanel.querySelector('.l-ctl');
      if (!ctl) { playUpTo(blanks[0].sent); return; }
      var chip = U.el('button', 'sbtn cd');
      chip.title = 'Phát ngay';
      ctl.insertBefore(chip, ctl.firstChild);
      cdOn = true;
      var go = function () { if (!cdOn) return; cdOn = false; chip.remove(); playUpTo(blanks[0].sent); };
      chip.onclick = go;
      var tick = function (n) {
        if (!cdOn) return;
        if (n <= 0) { go(); return; }
        chip.innerHTML = '🔊 Tự phát sau <b>' + n + '</b>s';
        later(1, function () { tick(n - 1); });
      };
      tick(sec);
    }
    function cancelCountdown() {
      if (!cdOn) return;
      cdOn = false;
      var c = elPanel.querySelector('.sbtn.cd'); if (c) c.remove();
    }

    function setCurrent() {
      var els = elPanel.querySelectorAll('.blank');
      for (var k = 0; k < els.length; k++) els[k].classList.toggle('cur', +els[k].getAttribute('data-b') === bi);
    }
    function distractor() {
      var a = blanks[bi].ans.toLowerCase();
      var used = {};
      alive().forEach(function (f) { used[f.word.toLowerCase()] = 1; });
      used[a] = 1;
      var others = answers.filter(function (w) { return !used[w.toLowerCase()]; });
      if (others.length && Math.random() < 0.45) return U.pick(others);
      var cands = Object.keys(pool).filter(function (k) { return !used[k]; }).map(function (k) { return pool[k]; });
      var suf = (a.match(/(ing|ed|ly|tion|ment|ness|ity|ous|ive|al|er|es|s)$/) || [])[0];
      var same = suf ? cands.filter(function (w) { return w.toLowerCase().slice(-suf.length) === suf; }) : [];
      if (same.length && Math.random() < 0.65) return U.pick(same);
      return cands.length ? U.pick(cands) : (others.length ? U.pick(others) : null);
    }
    function hasAnswerFish() {
      if (bi >= blanks.length) return true;
      var a = U.norm(blanks[bi].ans);
      return alive().some(function (f) { return U.norm(f.word) === a; });
    }

    var m = {
      kind: 'word', laneH: 80, labelH: 29, maxFish: 5, gap: [0.8, 1.5],
      crossTime: function () { return 21; },
      placeholder: IS_TOUCH ? 'Chạm vào cá… (hoặc gõ từ)' : 'Bấm vào cá — hoặc gõ từ rồi Enter',
      tips: [
        au ? 'Nghe <b>bản ghi âm thật</b> (' + U.esc((P.src && P.src.name) || '') + ') và <b>bắn con cá mang từ của ô trống đang sáng</b>.'
          : 'Nghe ' + (GENRE ? '<b>' + U.esc(GENRE[1].charAt(0).toLowerCase() + GENRE[1].slice(1)) + '</b>' : 'bài') + ' và <b>bắn con cá mang từ của ô trống đang sáng</b>.',
        '🔁 nghe lại câu hiện tại · ▶ nghe cả bài · ' + (au ? 'nghe chậm lại ở nút <b>1×</b> (0,7× – 1×).' : 'đổi tốc độ đọc ở nút <b>1×</b>.'),
        'Điền đúng sẽ hiện <b style="color:var(--green)">nghĩa của từ</b> (thẻ xanh) ngay chỗ con cá. Hết bài có danh sách từ kèm nghĩa và bản dịch.',
        IS_TOUCH ? 'Chạm vào cá để bắn — hoặc gõ từ rồi bấm 🎯.' : 'Có thể gõ từ rồi <kbd>Enter</kbd> thay cho bấm chuột.'
      ],
      progressText: function () { return Math.min(bi, blanks.length) + '/' + blanks.length + ' ô'; },
      roundInfo: function () {
        return '📄 Bài <b>' + (pi + 1) + '/' + passages.length + '</b> của ' + SCOPE +
          ' · <b>' + blanks.length + '</b> ô trống · bấm <b>Bài tiếp theo</b> ở cuối để sang bài khác';
      },
      init: function () {
        showPanel('<div class="l-head"><div class="l-title"><b>' + U.esc(P.title) + '</b><small>' +
          (GENRE ? '<span class="l-genre">' + GENRE[0] + ' ' + U.esc(GENRE[1]) + '</span>' : '') + U.esc(P.vi) + '</small></div>' +
          '<div class="l-ctl"><button class="sbtn" id="lAll" title="Nghe cả bài">▶ Cả bài</button>' +
          '<button class="sbtn" id="lSent" title="Nghe lại câu chứa ô trống">🔁 Câu này</button>' +
          '<button class="sbtn" id="lRate" title="Tốc độ đọc"></button></div></div>' +
          srcLine() +
          '<div class="l-yt hidden" id="lYt"><div id="lYtPlayer"></div></div>' +
          '<div class="l-text" id="lText">' + html + '</div>');
        var rateBtn = document.getElementById('lRate');
        var showRate = function () { rateBtn.textContent = (Settings.rate === 1 ? '1' : String(Settings.rate).replace('.', ',')) + '×'; };
        showRate();
        rateBtn.onclick = function () {
          var steps = [0.7, 0.85, 1];
          Settings.rate = steps[(steps.indexOf(Settings.rate) + 1) % steps.length] || 0.85;
          Settings.save(); showRate(); auRate();
        };
        document.getElementById('lAll').onclick = function () { cancelCountdown(); stopAudio(); played = -1; playRange(0, plain.length - 1); };
        document.getElementById('lSent').onclick = function () {
          cancelCountdown();
          var s = blanks[Math.min(bi, blanks.length - 1)].sent;
          stopAudio(); playRange(s, s);
          if (P.yt && !au) ytPlay(s);
        };
        if (P.yt && !au) ytInit();
        setCurrent();
        if (!Speech.supported && !P.yt && !au) toast('⚠️ Trình duyệt không hỗ trợ đọc tiếng Anh — hãy dùng Chrome, Edge hoặc Safari.', 6000);
      },
      start: function (how) {
        // iOS/Safari: "mở khóa" phần tử audio ngay trong cú bấm Bắt đầu
        if (au) {
          au.muted = true;
          var pr = au.play();
          var un = function () { if (!chainOn) au.pause(); au.muted = false; };
          if (pr && pr.then) pr.then(un, function () { au.muted = false; }); else un();
        }
        // Đã đếm ngược ở màn Bắt đầu → phát luôn; vào bài mới (Bài tiếp theo / Chơi lại) → đếm 3 giây rồi tự phát
        if (how === 'auto') later(0.4, function () { playUpTo(blanks[0].sent); });
        else if (how === 'restart') countdown(3);
        else later(0.6, function () { playUpTo(blanks[0].sent); });
      },
      autoStart: true,
      update: function () {
        auTick();
        if (yt && ytStop != null && yt.getCurrentTime && yt.getCurrentTime() >= ytStop) { yt.pauseVideo(); ytStop = null; }
      },
      urgent: function () { return !finished && !hasAnswerFish(); },
      isNeeded: function (f) { return bi < blanks.length && U.norm(f.word) === U.norm(blanks[bi].ans); },
      wantSpawn: function () {
        if (finished || bi >= blanks.length) return null;
        if (!hasAnswerFish()) return { word: blanks[bi].ans };
        var w = distractor();
        return w ? { word: w, distractor: true } : null;
      },
      label: function (f) { return { a: [[f.word, '#ffffff']] }; },
      onClickFish: function (f, x, y) {
        if (!f) { fireAt(x, y); return; }
        if (f.pending) return;
        f.pending = true; fire(f, 'big');
      },
      onSubmit: function (text) {
        var n = U.norm(text);
        if (!n) return;
        var c = alive().filter(function (f) { return !f.pending && U.norm(f.word) === n; });
        if (!c.length) { toast('Không có con cá nào mang từ <b>' + U.esc(text) + '</b>'); return; }
        c[0].pending = true; fire(c[0], 'big');
        clearTyper();
      },
      hint: function () {
        if (bi >= blanks.length) return;
        var a = U.norm(blanks[bi].ans);
        var f = alive().find(function (x) { return U.norm(x.word) === a; });
        if (f) f.hl = 3;
        addScore(-Math.round(LP * 0.3));
        Sfx.play('hint');
      },
      onHit: function (f) {
        f.pending = false;
        if (finished || f.state !== 'swim') return;
        var b = blanks[bi];
        if (U.norm(f.word) === U.norm(b.ans)) {
          catchFish(f, LP * 1.5);
          var el = elPanel.querySelector('.blank[data-b="' + bi + '"]');
          if (el) { el.textContent = b.ans; el.classList.add('filled'); el.classList.remove('cur'); }
          var gl = gloss(bi);
          if (gl) {
            showFishCard(gl, f);
            if (el) el.title = gl.m;
          }
          bi++;
          if (bi >= blanks.length) {
            finished = true;
            var bonus = LP * 3;
            addScore(bonus);
            floatText(W / 2, S.top + 50, 'Hoàn thành bài nghe! +' + bonus, '#7ff6ff', 30);
            alive().forEach(function (x) { x.state = 'flee'; });
            Sfx.play('combo');
          } else {
            setCurrent();
            if (blanks[bi].sent !== b.sent) later(0.4, function () { playUpTo(blanks[bi] ? blanks[bi].sent : b.sent); });
          }
          hud(true);
        } else {
          wrong(f, Math.round(LP * 0.3));
        }
      },
      onEscape: function () { },
      isDone: function () { return finished; },
      cleanup: function () { stopAudio(); },
      pauseAudio: function () { stopAudio(); },
      onResume: function () { if (bi < blanks.length) later(0.3, function () { var s = blanks[bi].sent; playRange(s, s); }); },
      summary: function () {
        // đoạn văn: từ đã điền được tô sáng, bấm để nghe, kèm nghĩa nhỏ màu xanh ngay sau
        var k = 0;
        var markUp = function (t) {
          return U.esc(t).replace(/\[([^\]]+)\]/g, function (m0, w) {
            var gl = gloss(k++);
            return '<mark data-say="' + w + '"' + (gl ? ' title="' + U.esc(gl.m) + '"' : '') + '>' + w + '</mark>' +
              (gl ? '<span class="gl">' + U.esc(gl.m) + '</span>' : '');
          });
        };
        var full = turns ? turns.map(function (tu) {
          return '<span class="turn sp' + tu.who + '"><b class="who">' + U.esc(spName(tu.who)) + ':</b> ' + markUp(tu.text) + '</span>';
        }).join('') : markUp(fullText);
        var c = P.src;
        var words = blanks.map(function (b, i) { return gloss(i); }).filter(Boolean);
        var wl = words.length ? '<h4>📝 Từ trong bài (' + words.length + ')</h4><ul class="wlist">' + words.map(function (it) {
          return '<li class="ok"><button class="mini-say" data-say="' + U.esc(it.w) + '">🔊</button><b>' + U.esc(it.w) + '</b> <span class="ipa">' + U.esc(it.i) + '</span> ' +
            '<span class="pos" style="background:' + (POS_COLORS[it.p] || '#9fb4c8') + '">' + posName(it.p) + '</span> <span class="wm">' + U.esc(it.m) + '</span></li>';
        }).join('') + '</ul>' : '';
        return '<h4>' + (P.src ? CFMT[0] + ' ' : GENRE ? GENRE[0] + ' ' : '📰 ') + U.esc(P.title) + '</h4>' +
          (GENRE ? '<p class="sum-genre">' + U.esc(GENRE[1]) + ' · ' + U.esc(P.vi || '') + '</p>' : '') +
          '<p class="sum-passage">' + full + '</p>' +
          '<p><button class="btn small" id="oReplay">▶ Nghe lại cả bài</button></p>' + wl +
          (P.tr ? '<details class="sum-tr"' + (W > 760 ? ' open' : '') + '><summary>🇻🇳 Bản dịch</summary><p>' + trHTML() + '</p></details>' : '') +
          (c ? '<p class="sum-src">Nguồn: ' + (c.url ? '<a href="' + U.esc(c.url) + '" target="_blank" rel="noopener">' + U.esc(c.name) + '</a>' : U.esc(c.name)) +
            (c.credit ? ' — ' + U.esc(c.credit) : '') + (c.license ? ' · ' + U.esc(c.license) : '') + '</p>' : '');
      },
      replayAll: function () { stopAudio(); played = -1; playRange(0, plain.length - 1); }
    };
    return m;
  }

  function createMode() {
    if (G.mode === 'type') return VocabMode(false);
    if (G.mode === 'recall') return VocabMode(true);
    if (G.mode === 'sentence') return SentenceMode();
    return ListenMode();
  }

  function showPanel(html) {
    elPanel.innerHTML = html;
    elPanel.classList.remove('hidden');
    elPanel.classList.add('mode-' + G.mode);
  }

  /* =====================================================================
     Nhập liệu
     ===================================================================== */
  // Chế độ gõ từng chữ: ô gõ hiển thị đúng phần chữ đã bắn (buf). Nhưng khi bàn phím đang "ghép chữ"
  // (bàn phím điện thoại như Gboard/Laban Key, bộ gõ tiếng Việt kiểu gạch chân…) thì KHÔNG được ghi đè ô gõ:
  // bàn phím sẽ chèn lại chữ cũ, tự khóa sang cá khác và không xóa được. Lúc đó chỉ đọc phần thay đổi so với
  // lần trước (seen), nhớ chữ nào đã được nhận (acc) để phím xóa gỡ đúng chữ đó.
  // Vì vậy chữ người chơi nhìn thấy là lớp #typerShow, luôn chỉ gồm phần chữ đã bắn (buf): vừa bắn trúng là trống,
  // chữ gõ sai không hiện — dù bàn phím vẫn còn giữ chữ cũ trong ô nhập thật (chữ trong suốt) cho tới khi chốt chữ.
  var buf = '', seen = '', acc = [], composing = false;
  var imeWarned = false;
  function showTyped() {
    if (!mode || mode.kind !== 'char') return;
    typerShow.innerHTML = buf ? U.esc(buf) + '<i class="cr"></i>' : '<i class="cr"></i><span class="ph">' + U.esc(typer.placeholder) + '</span>';
  }
  function syncTyper() {
    if (!mode || mode.kind !== 'char') return;
    buf = mode.typedText();
    showTyped();
    if (composing) return;
    if (typer.value !== buf) typer.value = buf;
    seen = typer.value;
    acc = seen.split('').map(function () { return true; });
  }
  function clearTyper() { buf = ''; seen = ''; acc = []; typer.value = ''; showTyped(); }
  function readChars() {
    var v = typer.value, i = 0;
    while (i < seen.length && i < v.length && seen[i] === v[i]) i++;
    var removed = seen.length - i, added = v.slice(i);
    seen = v;
    for (var k = 0; k < removed; k++) if (acc.pop()) mode.onBackspace();
    if (U.hasVi(added)) warnIME();
    for (k = 0; k < added.length; k++) {
      var ch = U.stripVi(added[k]);
      acc.push(!!ch && mode.onChar(ch) === true);
    }
  }
  function warnIME() {
    if (imeWarned) return;
    imeWarned = true;
    toast('⚠️ Có vẻ bộ gõ tiếng Việt đang bật. Hãy tắt Unikey/EVKey (chuyển sang <b>E</b>) để gõ tiếng Anh.', 6000);
  }

  function onTyper(type, fn) { typer.addEventListener(type, fn); }
  onTyper('input', function () {
    if (S.state !== 'playing') { seen = typer.value; acc = seen.split('').map(function () { return false; }); syncTyper(); return; }
    var v = typer.value;
    if (mode.kind === 'char') {
      readChars();
      syncTyper();
    } else {
      if (U.hasVi(v)) warnIME();
      if (mode.spaceFire && /\S\s/.test(v)) mode.spaceFire(v);
    }
  });
  onTyper('compositionstart', function () { composing = true; });
  onTyper('compositionend', function () {
    composing = false;
    // trình duyệt có thể cập nhật giá trị cuối cùng ngay sau sự kiện này
    setTimeout(function () {
      if (composing || !mode || mode.kind !== 'char') return;
      if (S.state === 'playing') readChars();
      syncTyper();
    }, 0);
  });
  onTyper('keydown', function (e) {
    if (e.isComposing) return; // Enter/Esc lúc đang ghép chữ là để bộ gõ chốt chữ
    if (e.key === 'Enter') {
      e.preventDefault();
      if (S.state !== 'playing') return;
      if (mode.onSubmit) mode.onSubmit(typer.value);
      else if (mode.confirm) mode.confirm();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (mode.release) { mode.release(); syncTyper(); }
      else clearTyper();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (S.state === 'playing' && mode.hint) mode.hint();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.target === typer || e.ctrlKey || e.metaKey || e.altKey) return;
    if (S.state === 'ready' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); startGame(); return; }
    if (S.state === 'playing' && e.key.length === 1 && !(e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName))) typer.focus();
  });

  canvas.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return;
    var f = hitFish(e.clientX, e.clientY);
    if (mode.onClickFish) mode.onClickFish(f, e.clientX, e.clientY);
    if (mode.kind === 'char' || mode.kind === 'word' && !IS_TOUCH) typer.focus();
  });

  bHint.addEventListener('click', function () { if (S.state === 'playing' && mode.hint) mode.hint(); if (!IS_TOUCH) typer.focus(); });
  bFire.addEventListener('click', function () { if (S.state === 'playing' && mode.onSubmit) mode.onSubmit(typer.value); if (!IS_TOUCH) typer.focus(); });
  bSound.addEventListener('click', function () {
    Settings.sound = !Settings.sound; Settings.save();
    bSound.textContent = Settings.sound ? '🔊' : '🔇';
    if (Settings.sound) Sfx.unlock();
  });
  bSound.textContent = Settings.sound ? '🔊' : '🔇';
  bPause.addEventListener('click', function () { if (S.state === 'playing') pause(); else if (S.state === 'paused') resume(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && S.state === 'playing') pause(); });

  // Bấm nút có data-say (thẻ từ, tổng kết) để nghe
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-say]');
    if (t) { e.preventDefault(); Speech.speak(t.getAttribute('data-say')); }
  });

  /* =====================================================================
     Lớp phủ: bắt đầu / tạm dừng / tổng kết
     ===================================================================== */
  function showOverlay(html) { elOverlay.innerHTML = html; elOverlay.classList.add('show'); }
  function hideOverlay() { elOverlay.classList.remove('show'); }

  function showStart() {
    var tips = mode.tips.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    if (mode.kind === 'char' || G.mode === 'recall') tips += '<li class="warn">Nhớ <b>tắt bộ gõ tiếng Việt</b> (Unikey/EVKey) trước khi chơi.</li>';
    if (!Speech.supported) tips += '<li class="warn">Trình duyệt này không đọc được tiếng Anh — nên dùng Chrome, Edge hoặc Safari.</li>';
    showOverlay('<div class="modal start">' +
      '<div class="st-icon">' + MODE.icon + '</div><h2>' + MODE.name + '</h2>' +
      '<div class="st-meta"><span class="tag lv">' + LEVEL.name + ' · ' + LEVEL.desc + '</span><span class="tag">' + TOPIC.icon + ' ' + TOPIC.name + '</span></div>' +
      '<ul class="st-tips">' + tips + '</ul>' +
      (mode.roundInfo ? '<div class="st-round">' + mode.roundInfo() + '</div>' : '') +
      '<button class="btn primary big" id="oStart">▶ Bắt đầu</button>' +
      (mode.autoStart ? '<div class="st-auto" id="oAuto"></div>' : '') +
      '<div class="st-best">🏆 Kỷ lục: <b>' + U.fmtNum(Progress.best(PATH)) + '</b> · 🪙 Tổng điểm: <b>' + U.fmtNum(Progress.d.total) + '</b></div>' +
      '</div>');
    document.getElementById('oStart').onclick = function () { startGame(); };
    if (mode.autoStart) autoCountdown(3);
  }

  /* Bài nghe: đếm ngược rồi tự bắt đầu và phát. Trình duyệt chỉ cho phát tiếng khi người dùng
     đã bấm vào trang (hoặc vừa bấm link từ trang chủ) — nếu bị chặn thì chờ người dùng bấm. */
  var SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA';
  function canAutoplay(cb) {
    try {
      if (navigator.getAutoplayPolicy) {
        var pol = navigator.getAutoplayPolicy('mediaelement');
        if (pol === 'allowed') return cb(true);
        if (pol === 'disallowed' || pol === 'allowed-muted') return cb(false);
      }
    } catch (e) { }
    var a, pr;
    try { a = new Audio(SILENT_WAV); a.volume = 0.01; pr = a.play(); } catch (e) { return cb(false); }
    if (!pr || !pr.then) return cb(true);
    pr.then(function () { a.pause(); cb(true); }, function (e) { cb(!(e && e.name === 'NotAllowedError')); });
  }
  function autoCountdown(sec) {
    var btn = document.getElementById('oStart'), note = document.getElementById('oAuto');
    if (!btn || !note) return;
    var n = sec;
    var show = function () { note.innerHTML = '⏳ Tự bắt đầu và phát bài nghe sau <b>' + n + '</b> giây…'; };
    show();
    var t = setInterval(function () {
      if (S.state !== 'ready' || !document.body.contains(note)) { clearInterval(t); return; }
      if (--n > 0) { show(); return; }
      clearInterval(t);
      canAutoplay(function (ok) {
        if (S.state !== 'ready') return;
        if (ok) { startGame('auto'); return; }
        note.innerHTML = '🔇 Trình duyệt chặn tự phát âm thanh khi mở thẳng đường dẫn — bấm <b>Bắt đầu</b> một lần là được.';
        btn.classList.add('pulse');
      });
    }, 1000);
  }

  function startGame(how) {
    if (S.state !== 'ready') return;
    Sfx.unlock();
    Sfx.play('start');
    hideOverlay();
    S.state = 'playing';
    S.spawnCD = 0.3;
    if (mode.start) mode.start(how);
    if (mode.kind === 'char' || G.mode === 'recall' || !IS_TOUCH) typer.focus();
  }

  function pause() {
    S.state = 'paused';
    if (mode.pauseAudio) mode.pauseAudio(); else Speech.stop();
    showOverlay('<div class="modal pause"><h2>⏸ Tạm dừng</h2>' +
      '<div class="row"><button class="btn primary" id="oResume">▶ Chơi tiếp</button>' +
      '<button class="btn" id="oRestart">🔁 Chơi lại</button><a class="btn" href="' + HOME + '">🏠 Menu</a></div></div>');
    document.getElementById('oResume').onclick = resume;
    document.getElementById('oRestart').onclick = function () { restart(true); };
  }
  function resume() {
    hideOverlay();
    S.state = 'playing';
    Sfx.unlock();
    if (mode.onResume) mode.onResume();
    if (mode.kind === 'char' || !IS_TOUCH) typer.focus();
  }

  function finish() {
    if (S.state === 'over') return;
    S.state = 'over';
    if (S.timeUp) { if (mode.pauseAudio) mode.pauseAudio(); else Speech.stop(); }
    var tot = S.right + S.wrong;
    var acc = tot ? Math.round(100 * S.right / tot) : 100;
    var isBest = Progress.finish(PATH, S.score, { acc: acc });
    Sfx.play('win');
    showOverlay('<div class="modal summary">' +
      (S.timeUp ? '<div class="sum-title">⏰ Hết giờ!</div><p class="sum-note">Lượt chơi tối đa ' + U.fmtTime(LIMIT) + ' — đổi trong ⚙️ Cài đặt ở menu.</p>' : '<div class="sum-title">🎉 Hoàn thành!</div>') +
      '<div class="sum-score"><i class="coin big"></i><b>' + U.fmtNum(S.score) + '</b>' + (isBest && S.score > 0 ? '<span class="badge">Kỷ lục mới!</span>' : '') + '</div>' +
      '<div class="sum-stats">' +
        '<div><b>' + acc + '%</b><small>Chính xác</small></div>' +
        '<div><b>×' + S.maxCombo + '</b><small>Combo cao nhất</small></div>' +
        '<div><b>' + U.fmtTime(S.time) + '</b><small>Thời gian</small></div>' +
        '<div><b>' + U.fmtNum(Progress.d.total) + '</b><small>Tổng điểm</small></div>' +
      '</div>' +
      '<div class="sum-list">' + mode.summary() + '</div>' +
      '<div class="row sum-actions"><button class="btn primary" id="oAgain">' + (MODE.source !== 'vocab' ? '➡ Bài tiếp theo' : '🔁 Lượt mới') + '</button>' +
      '<a class="btn" href="' + HOME + '">🏠 Menu</a></div>' +
      '</div>');
    document.getElementById('oAgain').onclick = function () { restart(true); };
    var rb = document.getElementById('oReplay');
    if (rb && mode.replayAll) rb.onclick = mode.replayAll;
  }

  function restart(autoStart) {
    if (mode && mode.cleanup) mode.cleanup();
    Speech.stop();
    S.fish = []; S.bullets = []; S.parts = []; S.timers = []; S.target = null;
    S.score = 0; S.combo = 0; S.maxCombo = 0; S.right = 0; S.wrong = 0; S.time = 0; S.spawnCD = 0.3; S.finishing = false; S.timeUp = false;
    elCards.innerHTML = ''; elCardsOk.innerHTML = ''; elFishCards.innerHTML = '';
    elPanel.className = 'panel hidden'; elPanel.innerHTML = '';
    clearTyper();
    mode = createMode();
    setupDock();
    if (mode.init) mode.init();
    layout();
    hud(true);
    if (autoStart) { S.state = 'ready'; startGame('restart'); }
  }

  function setupDock() {
    typer.placeholder = mode.placeholder;
    bHint.style.display = mode.hint ? '' : 'none';
    bFire.style.display = mode.onSubmit ? '' : 'none';
    elDock.className = 'dock dock-' + G.mode + (mode.kind === 'char' ? ' mask' : '');
    showTyped();
  }

  /* =====================================================================
     HUD
     ===================================================================== */
  var lastScore = -1;
  function hud(force) {
    if (S.score !== lastScore) {
      elScore.textContent = U.fmtNum(S.score);
      lastScore = S.score;
    }
    elTotal.textContent = U.fmtNum(Progress.d.total);
    elProg.textContent = mode ? mode.progressText() : '';
    if (LIMIT) {
      var left = Math.max(0, LIMIT - S.time);
      elTimer.textContent = '⏱ ' + U.fmtTime(Math.ceil(left));
      elTimer.classList.toggle('low', left <= 30);
    } else elTimer.textContent = U.fmtTime(S.time);
    if (S.combo >= 2) {
      elCombo.innerHTML = '🔥 Combo <b>' + S.combo + '</b> <span>×' + comboMult().toFixed(1) + '</span>';
      elCombo.classList.add('show');
    } else elCombo.classList.remove('show');
  }

  /* =====================================================================
     Cập nhật
     ===================================================================== */
  function update(dt) {
    S.time += dt;
    for (var i = S.timers.length - 1; i >= 0; i--) {
      S.timers[i].t -= dt;
      if (S.timers[i].t <= 0) { var fn = S.timers[i].fn; S.timers.splice(i, 1); fn(); }
    }
    if (mode.update) mode.update(dt);

    // Sinh cá
    S.spawnCD -= dt;
    var nAlive = alive().length;
    var urgent = mode.urgent ? mode.urgent() : false;
    var lanes = freeLanes().length;
    var maxF = Math.min(mode.maxFish, S.lanes.length);
    if (urgent && (nAlive >= maxF || !lanes)) {
      // Nhường chỗ cho con cá cần thiết: cho một con không cần thiết bơi đi
      var cand = alive().filter(function (f) { return !f.pending && !(mode.isNeeded && mode.isNeeded(f)); })
        .sort(function (a, b) { return progressOf(b) - progressOf(a); })[0];
      if (cand) cand.state = 'flee';
    } else if (lanes && nAlive < maxF && (S.spawnCD <= 0 || urgent)) {
      var req = mode.wantSpawn();
      if (req) { spawn(req); S.spawnCD = U.rand(mode.gap[0], mode.gap[1]); }
      else S.spawnCD = 0.3;
    }

    // Cá bơi
    for (i = S.fish.length - 1; i >= 0; i--) {
      var f = S.fish[i];
      f.t += dt;
      f.flash = Math.max(0, f.flash - dt); f.white = Math.max(0, f.white - dt * 3); f.hl = Math.max(0, f.hl - dt);
      if (f.state === 'caught') {
        f.ct += dt;
        if (f.ct > 0.75) S.fish.splice(i, 1);
        continue;
      }
      var sp = f.state === 'flee' ? Math.max(f.speed * 4, 300) : f.speed;
      if (f.state === 'flee' && f.fleeDir == null) f.fleeDir = f.x < W / 2 ? -1 : 1;
      var dir = f.state === 'flee' ? f.fleeDir : f.dir;
      f.dir = dir;
      f.x += dir * sp * dt;
      f.baseY += (laneY(f) - f.baseY) * Math.min(1, dt * 3);
      var bob = Math.sin(f.t * f.bobF + f.ph);
      f.y = f.baseY + bob * f.bobA;
      f.tilt = U.clamp(Math.atan2(Math.cos(f.t * f.bobF + f.ph) * f.bobA * f.bobF, sp), -0.2, 0.2);
      if ((dir > 0 && f.x > W + f.margin) || (dir < 0 && f.x < -f.margin)) {
        if (f.doomed || f.pending) continue; // đạn đang bay tới
        S.fish.splice(i, 1);
        if (S.target === f) { S.target = null; syncTyper(); }
        if (f.state === 'swim') mode.onEscape(f);
      }
    }

    // Đạn
    for (i = S.bullets.length - 1; i >= 0; i--) {
      var b = S.bullets[i];
      var tx = b.f ? b.f.x : b.tx, ty = b.f ? b.f.y : b.ty;
      var dx = tx - b.x, dy = ty - b.y, d = Math.sqrt(dx * dx + dy * dy), step = b.sp * dt;
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 10) b.trail.shift();
      if (d <= step + 10) {
        S.bullets.splice(i, 1);
        if (b.f) {
          if (b.kind === 'pellet') {
            b.f.white = 1;
            burst(tx, ty, 5, ['#fff1a8', '#7ff6ff'], 140);
          } else if (b.f.state === 'swim' || b.f.state === 'flee') {
            mode.onHit(b.f, b);
          } else { b.f.pending = false; }
        } else {
          for (var k = 0; k < 6; k++) ocean.addBubble(tx + U.rand(-10, 10), ty + U.rand(-10, 10), U.rand(2, 5), k * 0.03);
          S.parts.push({ k: 'ring', x: tx, y: ty, r0: 4, r1: 40, life: 0.4, max: 0.4, col: '200,240,255' });
        }
        continue;
      }
      b.x += dx / d * step; b.y += dy / d * step;
    }

    // Hạt hiệu ứng
    for (i = S.parts.length - 1; i >= 0; i--) {
      var p = S.parts[i];
      if (p.k === 'coin') {
        p.t += dt;
        if (p.t >= p.dur) {
          S.parts.splice(i, 1);
          elScore.parentNode.classList.remove('bump'); void elScore.offsetWidth; elScore.parentNode.classList.add('bump');
          var now = performance.now();
          if (!S.lastCoinSfx || now - S.lastCoinSfx > 70) { Sfx.play('coin'); S.lastCoinSfx = now; }
        }
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) { S.parts.splice(i, 1); continue; }
      if (p.k === 'spark') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy = p.vy * 0.94 + 30 * dt; }
      else if (p.k === 'text') p.y -= 38 * dt;
    }

    // Súng
    var tgt = S.target;
    if (tgt && tgt.state === 'swim') aimAt(tgt.x, tgt.y);
    S.aim += (S.aimTo - S.aim) * Math.min(1, dt * 10);
    S.recoil = Math.max(0, S.recoil - dt * 5);
    S.shake = Math.max(0, S.shake - dt);

    S.hudT -= dt;
    if (S.hudT <= 0) { S.hudT = 0.25; hud(); }

    if (!S.finishing && mode.isDone()) {
      S.finishing = true;
      later(1.3, finish);
    } else if (!S.finishing && LIMIT && S.time >= LIMIT) {
      S.finishing = true; S.timeUp = true;
      hud(true);
      if (mode.pauseAudio) mode.pauseAudio(); else Speech.stop();
      toast('⏰ <b>Hết giờ!</b>', 1500);
      later(1.2, finish);
    }
  }

  /* =====================================================================
     Vẽ
     ===================================================================== */
  function drawCannon() {
    var m = muzzle(), cx = m.cx, cy = m.cy, k = S.scale;
    var glow = Math.min(1, S.combo / 10);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var ag = ctx.createRadialGradient(cx, cy, 10, cx, cy, 90 * k);
    ag.addColorStop(0, 'rgba(90,220,255,' + (0.28 + glow * 0.3).toFixed(2) + ')');
    ag.addColorStop(1, 'rgba(90,220,255,0)');
    ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(cx, cy, 90 * k, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(140,240,255,' + (0.25 + 0.15 * Math.sin(S.t * 3)).toFixed(2) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, (52 + Math.sin(S.t * 3) * 3) * k, Math.PI, TAU); ctx.stroke();
    ctx.restore();

    // nòng súng
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(S.aim + Math.PI / 2); ctx.scale(k, k);
    var rc = S.recoil * 9;
    var bg = ctx.createLinearGradient(-13, 0, 13, 0);
    bg.addColorStop(0, '#7a4a00'); bg.addColorStop(0.35, '#ffe28a'); bg.addColorStop(0.6, '#e0a21a'); bg.addColorStop(1, '#6b3f00');
    ctx.fillStyle = bg;
    roundRect(-12, -64 + rc, 24, 64, 7); ctx.fill();
    ctx.fillStyle = '#a86a00';
    ctx.fillRect(-13, -48 + rc, 26, 5); ctx.fillRect(-13, -30 + rc, 26, 5);
    ctx.fillStyle = bg; roundRect(-16, -72 + rc, 32, 12, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(80,40,0,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    var gg = ctx.createRadialGradient(0, -18 + rc, 1, 0, -18 + rc, 9);
    gg.addColorStop(0, '#e9ffff'); gg.addColorStop(0.5, '#3fe0ff'); gg.addColorStop(1, '#0a5c8a');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, -18 + rc, 7, 0, TAU); ctx.fill();
    ctx.restore();

    // đế súng
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(k, k);
    var dg = ctx.createRadialGradient(-10, -16, 4, 0, 0, 44);
    dg.addColorStop(0, '#fff2b0'); dg.addColorStop(0.45, '#f0b429'); dg.addColorStop(1, '#7a4a00');
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.arc(0, 8, 38, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a3500'; ctx.lineWidth = 2; ctx.stroke();
    var gems = ['#ff5d8f', '#3fe0ff', '#7dff9a'];
    for (var i = 0; i < 3; i++) {
      var a = Math.PI + (i + 1) * Math.PI / 4;
      ctx.fillStyle = gems[i];
      ctx.beginPath(); ctx.arc(Math.cos(a) * 26, 8 + Math.sin(a) * 26, 4, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(Math.cos(a) * 26 - 1.3, 6.7 + Math.sin(a) * 26, 1.3, 0, TAU); ctx.fill();
    }
    var pg = ctx.createLinearGradient(0, 6, 0, 22);
    pg.addColorStop(0, '#1d4f86'); pg.addColorStop(1, '#0a2347');
    ctx.fillStyle = pg; roundRect(-66, 8, 132, 14, 7); ctx.fill();
    ctx.strokeStyle = '#f0b429'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }

  function drawBullet(b) {
    var big = b.kind === 'big';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < b.trail.length; i++) {
      var q = i / b.trail.length;
      ctx.fillStyle = big ? 'rgba(255,210,90,' + (q * 0.45).toFixed(3) + ')' : 'rgba(120,240,255,' + (q * 0.4).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(b.trail[i].x, b.trail[i].y, (big ? 7 : 4) * q + 1, 0, TAU); ctx.fill();
    }
    var r = big ? 15 : 8;
    var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, big ? 'rgba(255,220,100,0.95)' : 'rgba(130,245,255,0.95)');
    g.addColorStop(1, 'rgba(255,160,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawPart(p) {
    var q = p.life / p.max;
    switch (p.k) {
      case 'spark':
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = q;
        ctx.fillStyle = p.col;
        var s = p.size * (0.5 + q * 0.5);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s * 0.25, p.y - s * 0.25); ctx.lineTo(p.x + s, p.y);
        ctx.lineTo(p.x + s * 0.25, p.y + s * 0.25); ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s * 0.25, p.y + s * 0.25);
        ctx.lineTo(p.x - s, p.y); ctx.lineTo(p.x - s * 0.25, p.y - s * 0.25); ctx.closePath(); ctx.fill();
        ctx.restore();
        break;
      case 'text':
        ctx.save();
        var pop = q > 0.85 ? 1 + (q - 0.85) * 3 : 1;
        ctx.globalAlpha = Math.min(1, q * 2);
        ctx.font = '800 ' + Math.round(p.size * pop) + 'px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(2,14,34,0.85)'; ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.col; ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
        break;
      case 'ring':
        ctx.save();
        var r = p.r0 + (p.r1 - p.r0) * (1 - q);
        ctx.strokeStyle = 'rgba(' + p.col + ',' + (q * 0.8).toFixed(3) + ')'; ctx.lineWidth = 3 * q + 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke();
        ctx.restore();
        break;
      case 'net':
        var pr = 1 - q;
        var rr = p.r * (1 - Math.pow(1 - Math.min(1, pr * 2.4), 3));
        var al = pr < 0.55 ? 1 : 1 - (pr - 0.55) / 0.45;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,214,110,' + (al * 0.85).toFixed(3) + ')'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (var a = 0; a < TAU - 0.01; a += TAU / 14) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr); }
        ctx.stroke();
        for (var j = 1; j <= 3; j++) { ctx.beginPath(); ctx.arc(p.x, p.y, rr * j / 3, 0, TAU); ctx.stroke(); }
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,190,60,' + al.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, TAU); ctx.stroke();
        ctx.restore();
        break;
      case 'flash':
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var fg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        fg.addColorStop(0, 'rgba(255,255,220,' + q.toFixed(3) + ')'); fg.addColorStop(1, 'rgba(255,180,60,0)');
        ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
        ctx.restore();
        break;
      case 'coin':
        if (p.t < 0) break;
        var tt = Math.min(1, p.t / p.dur), e = tt * tt * (3 - 2 * tt);
        var x = (1 - e) * (1 - e) * p.x0 + 2 * (1 - e) * e * p.cx + e * e * p.x1;
        var y = (1 - e) * (1 - e) * p.y0 + 2 * (1 - e) * e * p.cy + e * e * p.y1;
        var sx = Math.abs(Math.cos(p.t * 12)) * 0.8 + 0.2, cr = 8 * (1 - tt * 0.35);
        ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1);
        var cg = ctx.createRadialGradient(-2, -3, 1, 0, 0, cr);
        cg.addColorStop(0, '#fff7c2'); cg.addColorStop(0.6, '#ffc928'); cg.addColorStop(1, '#b87900');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, cr, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(140,90,0,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, cr * 0.65, 0, TAU); ctx.stroke();
        ctx.restore();
        break;
    }
  }

  function drawFish(f) {
    if (f.state === 'caught') {
      var p = Math.min(1, f.ct / 0.75);
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.translate(f.x, f.y); ctx.rotate(p * 5 * f.dir); ctx.scale(1 - p * 0.7, 1 - p * 0.7); ctx.translate(-f.x, -f.y);
      FishArt.draw(ctx, f, S.t);
      ctx.restore();
      return;
    }
    if (f.state === 'flee') { ctx.save(); ctx.globalAlpha = 0.75; FishArt.draw(ctx, f, S.t * 1.8); ctx.restore(); }
    else FishArt.draw(ctx, f, S.t);
    if (f.white > 0 || f.flash > 0 || f.hl > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var col = f.flash > 0 ? '255,70,90' : f.hl > 0 ? '90,240,255' : '255,255,255';
      var a = f.flash > 0 ? f.flash : f.hl > 0 ? 0.35 + 0.25 * Math.sin(S.t * 10) : f.white * 0.6;
      var g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.L * 0.75);
      g.addColorStop(0, 'rgba(' + col + ',' + (a * 0.6).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.L * 0.75, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawReticle(f) {
    var r = Math.max(f.L * 0.62, 30) + 6;
    ctx.save();
    ctx.translate(f.x, f.y); ctx.rotate(S.t * 1.6);
    ctx.strokeStyle = 'rgba(255,213,74,0.95)'; ctx.lineWidth = 2;
    ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 10;
    for (var i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(0, 0, r, i * Math.PI / 2 + 0.2, i * Math.PI / 2 + 1.1); ctx.stroke();
    }
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (S.shake > 0) ctx.translate(U.rand(-4, 4) * S.shake * 5, U.rand(-3, 3) * S.shake * 5);
    ocean.drawBack(ctx);
    var i;
    for (i = 0; i < S.fish.length; i++) drawFish(S.fish[i]);
    ocean.drawFront(ctx);
    for (i = 0; i < S.fish.length; i++) if (S.fish[i].state === 'swim') drawLabel(S.fish[i]);
    if (S.target && S.target.state === 'swim') drawReticle(S.target);
    for (i = 0; i < S.bullets.length; i++) drawBullet(S.bullets[i]);
    drawCannon();
    for (i = 0; i < S.parts.length; i++) drawPart(S.parts[i]);
  }

  /* =====================================================================
     Khởi động
     ===================================================================== */
  var last = 0;
  function frame(ts) {
    var dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016);
    last = ts;
    S.t += dt;
    ocean.update(dt);
    if (S.state === 'playing') update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { layout(); });
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe(elPanel);

  mode = createMode();
  setupDock();
  if (mode.init) mode.init();
  resize();
  hud(true);
  showStart();
  requestAnimationFrame(frame);

  // Cho phép kiểm thử tự động
  window.__game = { S: S, get mode() { return mode; }, start: startGame, finish: finish };
})();
