/* Trang chủ: chọn chế độ / cấp độ / chủ đề rồi đi tới đường dẫn riêng của tổ hợp đó. */
(function () {
  'use strict';
  var B = window.BCE, Settings = B.Settings, Progress = B.Progress, Store = B.Store, U = B.U, Speech = B.Speech;
  var CAT = window.CATALOG, COUNTS = window.COUNTS || { vocab: {}, listen: {}, news: {} };
  var $ = function (s) { return document.querySelector(s); };

  Speech.init();

  var sel = Store.get('last', null) || { mode: 'type', level: 'a1', topic: 'mixed' };
  if (!CAT.modes.some(function (m) { return m.id === sel.mode; })) sel.mode = 'type';
  if (!CAT.levels.some(function (l) { return l.id === sel.level; })) sel.level = 'a1';

  function modeObj() { return CAT.modes.find(function (m) { return m.id === sel.mode; }); }
  function count(level, topic) {
    var s = modeObj().source;
    var src = s === 'listen' ? COUNTS.listen : s === 'news' ? COUNTS.news : COUNTS.vocab;
    var lv = (src && src[level]) || {};
    var t = CAT.topicById(topic);
    if (!t || !CAT.hasLevel(t, level)) return 0;
    if (topic === 'mixed' || CAT.groups[topic]) {
      return CAT.members(topic, level).reduce(function (n, x) { return n + (lv[x.id] || 0); }, 0);
    }
    var n = lv[topic] || 0;
    // ±1 cấp: chủ đề đơn ở chế độ từ vựng có thêm từ của cấp liền dưới và liền trên
    if (!s || s === 'vocab') {
      if (Settings.range !== 'exact') {
        var ids = CAT.levels.map(function (l) { return l.id; }), i = ids.indexOf(level);
        [ids[i - 1], ids[i + 1]].forEach(function (nl) { if (nl && CAT.hasLevel(t, nl)) n += ((src && src[nl]) || {})[topic] || 0; });
      }
    }
    return n;
  }
  function unit() {
    var m = modeObj();
    return m.source !== 'vocab' ? 'bài' : m.id === 'sentence' ? 'câu' : 'từ';
  }
  // Giọng thật chưa có bài cho mọi tổ hợp: tự chuyển sang tổ hợp gần nhất có bài
  function fixSel(clicked) {
    var t = CAT.topicById(sel.topic) || CAT.mixed;
    if (!CAT.hasLevel(t, sel.level)) {
      if (clicked === 'topic') sel.level = t.levels[0];   // bấm chủ đề IELTS/AI khi cấp quá thấp -> lên cấp thấp nhất của nhóm
      else sel.topic = 'mixed';
    }
    if (modeObj().source !== 'news') return;
    if (!count(sel.level, 'mixed')) {
      var lv = CAT.levels.find(function (l) { return count(l.id, 'mixed'); });
      if (lv) sel.level = lv.id;
    }
    if (!count(sel.level, sel.topic)) sel.topic = 'mixed';
  }

  function render() {
    $('#modes').innerHTML = CAT.modes.map(function (m) {
      return '<button class="choice' + (m.id === sel.mode ? ' active' : '') + '" data-mode="' + m.id + '">' +
        '<span class="ic">' + m.icon + '</span><b>' + m.name + '</b><small>' + m.desc + '</small></button>';
    }).join('');
    var isNews = modeObj().source === 'news';
    $('#levels').innerHTML = CAT.levels.map(function (l) {
      var n = isNews ? count(l.id, 'mixed') : 1;
      return '<button class="choice lvl' + (l.id === sel.level ? ' active' : '') + (n ? '' : ' off') + '" data-level="' + l.id + '">' +
        '<b>' + l.name + '</b><small>' + (isNews ? (n ? n + ' bài' : 'chưa có') : l.desc) + '</small>' +
        (l.exam ? '<small class="exam">' + l.exam + '</small>' : '') +
        (l.ielts ? '<small class="band">IELTS ' + l.ielts + '</small>' : '') + '</button>';
    }).join('');
    var topicBtn = function (t) {
      var n = count(sel.level, t.id);
      var why = !CAT.hasLevel(t, sel.level) ? 'từ ' + t.levels[0].toUpperCase() + ' trở lên' : isNews ? 'chưa có bài' : '&nbsp;';
      return '<button class="choice tp' + (t.id === sel.topic ? ' active' : '') + (n ? '' : ' off') + '" data-topic="' + t.id + '">' +
        '<span class="ic">' + t.icon + '</span><span><b>' + t.name + '</b><small>' + (n ? n + ' ' + unit() : why) + '</small></span></button>';
    };
    var general = [CAT.mixed].concat(CAT.topics.filter(function (t) { return !t.group; }));
    var ielts = CAT.mixes.filter(function (t) { return t.group === 'ielts'; }).concat(CAT.topics.filter(function (t) { return t.group === 'ielts'; }));
    $('#topics').innerHTML = general.map(topicBtn).join('');
    $('#topicsIelts').innerHTML = ielts.map(topicBtn).join('');
    var ai = CAT.mixes.filter(function (t) { return t.group === 'ai'; }).concat(CAT.topics.filter(function (t) { return t.group === 'ai'; }));
    $('#topicsAi').innerHTML = ai.map(topicBtn).join('');
    var lvAll = count(sel.level, 'mixed');   // "Hỗn hợp" = mọi chủ đề của cấp, gồm cả IELTS
    $('#topicSum').innerHTML = lvAll ? '(' + sel.level.toUpperCase() + ': ' + U.fmtNum(lvAll) + ' ' + unit() + ' trong kho)' : '';
    $('#ieltsNote').textContent = CAT.groups.ielts.note;
    $('#aiNote').textContent = CAT.groups.ai.note;
    var topics = general.concat(ielts, ai);

    var m = modeObj(), l = CAT.levels.find(function (x) { return x.id === sel.level; });
    var t = topics.find(function (x) { return x.id === sel.topic; }) || CAT.mixed;
    var tLabel = (t.group === 'ielts' && t.id !== 'ielts' ? 'IELTS · ' : '') + t.name;
    var path = 'play/' + sel.mode + '/' + sel.level + '/' + sel.topic + '/';
    var best = Progress.best(sel.mode + '/' + sel.level + '/' + sel.topic);
    $('#goInfo').innerHTML = '<b>' + m.icon + ' ' + m.name + ' · ' + l.name + ' · ' + t.icon + ' ' + tLabel + '</b><br>' +
      (best ? '🏆 Kỷ lục: ' + U.fmtNum(best) + ' · ' : '') + '<code>/' + path + '</code>';
    var go = $('#go'), has = count(sel.level, sel.topic) > 0;
    go.href = has ? U.playUrl('', sel.mode, sel.level, sel.topic) : '#';
    go.classList.toggle('disabled', !has);
    go.setAttribute('aria-disabled', has ? 'false' : 'true');
    if (!has) $('#goInfo').innerHTML += '<br><span class="warn">' + (isNews ? 'Chưa có bài ghi âm cho tổ hợp này — chọn chủ đề khác hoặc 🎲 Hỗn hợp.' : 'Tổ hợp này chưa có dữ liệu.') + '</span>';
    Store.set('last', sel);
  }

  // Tổng số từ / bài trong kho (đếm từ counts.js)
  function sumAll(src) {
    var n = 0;
    for (var lv in src || {}) for (var t in src[lv]) n += src[lv][t] || 0;
    return n;
  }
  var TOTAL = { vocab: sumAll(COUNTS.vocab), listen: sumAll(COUNTS.listen), news: sumAll(COUNTS.news) };
  function renderStats() {
    $('#stTotal').innerHTML = '<i class="coin"></i>' + U.fmtNum(Progress.d.total);
    $('#stWords').innerHTML = U.fmtNum(Progress.learnedCount()) + '<span class="of">/' + U.fmtNum(TOTAL.vocab) + '</span>';
    var bank = $('#bank');
    if (bank) bank.innerHTML = '📚 Kho hiện có <b>' + U.fmtNum(TOTAL.vocab) + '</b> từ vựng · <b>' + U.fmtNum(TOTAL.listen) +
      '</b> bài nghe · <b>' + U.fmtNum(TOTAL.news) + '</b> bài giọng thật';
    $('#stSessions').textContent = U.fmtNum(Progress.d.sessions);
    var h = Progress.d.history.slice(0, 6);
    var box = $('#history');
    if (!h.length) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    $('#histList').innerHTML = h.map(function (x) {
      var p = String(x.path).split('/');
      var m = CAT.modes.find(function (q) { return q.id === p[0]; }) || { icon: '', name: p[0] };
      var t = CAT.topicById(p[2]) || { icon: '', name: p[2] };
      return '<li><a href="' + U.playUrl('', p[0], p[1], p[2]) + '"><span>' + m.icon + ' ' + (p[1] || '').toUpperCase() + ' · ' + t.icon + ' ' + t.name + '</span><b>' + U.fmtNum(x.score) + '</b></a></li>';
    }).join('');
  }

  function seg(id, values, labels, key, after) {
    var el = $(id);
    el.innerHTML = values.map(function (v, i) {
      return '<button data-v="' + i + '" class="' + (Settings[key] === v ? 'on' : '') + '">' + labels[i] + '</button>';
    }).join('');
    el.onclick = function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      Settings[key] = values[+b.getAttribute('data-v')];
      Settings.save();
      seg(id, values, labels, key, after);
      if (after) after();
    };
  }
  function renderSettings() {
    seg('#setCount', [10, 15, 20, 30, 50, 999], ['10', '15', '20', '30', '50', 'Tất cả'], 'count');
    seg('#setLimit', [120, 180, 300, 600, 0], ['2 phút', '3 phút', '5 phút', '10 phút', 'Không giới hạn'], 'limit');
    seg('#setRange', ['wide', 'exact'], ['±1 cấp (thêm từ cấp liền dưới & liền trên)', 'Đúng cấp'], 'range', render);
    seg('#setSpeed', [0.75, 1, 1.3], ['🐢 Chậm', 'Vừa', '🐬 Nhanh'], 'speed');
    seg('#setAccent', ['en-US', 'en-GB'], ['🇺🇸 Anh-Mỹ', '🇬🇧 Anh-Anh'], 'accent', function () { Speech.voice = Speech.pick(Settings.accent); });
    seg('#setRate', [0.7, 0.85, 0.9, 1], ['0,7×', '0,85×', '0,9×', '1×'], 'rate');
    seg('#setSound', [true, false], ['🔊 Bật', '🔇 Tắt'], 'sound');
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-mode],[data-level],[data-topic]');
    if (!b) return;
    if (b.dataset.mode) sel.mode = b.dataset.mode;
    if (b.dataset.level) sel.level = b.dataset.level;
    if (b.dataset.topic) sel.topic = b.dataset.topic;
    var what = b.dataset.topic ? 'topic' : b.dataset.level ? 'level' : 'mode';
    fixSel(what);
    render();
    // Điện thoại: chọn xong một bước thì cuộn tới bước kế tiếp
    if (window.innerWidth <= 700 && what !== 'topic') {
      var next = document.getElementById(what === 'mode' ? 'stepLevel' : 'stepTopic');
      if (next && next.getBoundingClientRect().top > 80) {
        setTimeout(function () { next.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
      }
    }
  });
  $('#testVoice').onclick = function () {
    Speech.voice = Speech.pick(Settings.accent);
    Speech.speak('Hello! Welcome to the English fish hunt.');
  };
  $('#resetAll').onclick = function () {
    if (confirm('Xóa toàn bộ điểm, kỷ lục và lịch sử học trên máy này?')) { Progress.reset(); renderStats(); render(); }
  };
  if (!Speech.supported) $('#voiceWarn').classList.remove('hidden');

  $('#go').addEventListener('click', function (e) { if (this.classList.contains('disabled')) e.preventDefault(); });
  fixSel();
  render();
  renderSettings();
  renderStats();

  /* ---------- Nền động: đại dương + vài chú cá mang chữ ---------- */
  var canvas = document.getElementById('scene'), ctx = canvas.getContext('2d');
  var ocean = new window.Ocean({ clearCenter: 0, seabed: 0.12 });
  var W, H, DPR, fish = [];
  var WORDS = ['hello', 'ocean', 'learn', 'dream', 'shine', 'brave', 'friend', 'smile', 'wonder', 'journey', 'curious', 'sparkle'];
  function resize() {
    W = innerWidth; H = innerHeight;
    DPR = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ocean.resize(W, H, DPR);
  }
  function newFish(anywhere) {
    var w = U.pick(WORDS), sp = Math.random() < 0.1 ? 'golden' : window.FishArt.pickSpecies(w.length);
    var dir = Math.random() < 0.5 ? 1 : -1, L = U.rand(55, 95) * (W < 640 ? 0.75 : 1);
    return {
      word: w, sp: sp, L: L * window.FishArt.SPECIES[sp].size, dir: dir, ph: Math.random() * 6.3, seed: (Math.random() * 1e9) | 0,
      x: anywhere ? Math.random() * W : (dir > 0 ? -120 : W + 120), y: U.rand(0.18, 0.82) * H,
      v: U.rand(30, 60), bob: U.rand(1, 2), wag: U.rand(6, 9), tilt: 0
    };
  }
  resize();
  for (var i = 0; i < (W < 640 ? 5 : 8); i++) fish.push(newFish(true));
  window.addEventListener('resize', resize);
  var last = 0, t = 0;
  function frame(ts) {
    var dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016);
    last = ts; t += dt;
    ocean.update(dt);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ocean.drawBack(ctx);
    for (var i = 0; i < fish.length; i++) {
      var f = fish[i];
      f.x += f.dir * f.v * dt;
      var yy = f.y + Math.sin(t * f.bob + f.ph) * 6;
      if ((f.dir > 0 && f.x > W + 140) || (f.dir < 0 && f.x < -140)) { fish[i] = newFish(false); continue; }
      var draw = { sp: f.sp, L: f.L, x: f.x, y: yy, dir: f.dir, ph: f.ph, seed: f.seed, wag: f.wag };
      window.FishArt.draw(ctx, draw, t);
      ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var tw = ctx.measureText(f.word).width + 16, ly = yy + f.L * window.FishArt.SPECIES[f.sp].ext + 14;
      ctx.fillStyle = 'rgba(3,20,44,0.55)';
      ctx.beginPath(); ctx.ellipse(f.x, ly, tw / 2, 11, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(f.word, f.x, ly + 0.5);
    }
    ocean.drawFront(ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
