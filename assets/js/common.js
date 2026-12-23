/* Tiện ích dùng chung: lưu trữ, cài đặt, điểm, giọng đọc, âm thanh. */
(function (root) {
  'use strict';

  /* ---------- Lưu trữ cục bộ ---------- */
  var PREFIX = 'bce_';
  var Store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); }
      catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { /* chế độ ẩn danh */ }
    }
  };

  /* ---------- Cài đặt ---------- */
  // limit: thời gian tối đa mỗi lượt, tính bằng giây (0 = không giới hạn)
  var DEFAULTS = { count: 20, speed: 1, rate: 0.9, accent: 'en-US', sound: true, range: 'wide', limit: 180 };
  var saved = Store.get('settings', {});
  var Settings = {};
  Object.keys(DEFAULTS).forEach(function (k) { Settings[k] = saved[k] != null ? saved[k] : DEFAULTS[k]; });
  Object.defineProperty(Settings, 'save', {
    enumerable: false,
    value: function () {
      var o = {};
      Object.keys(DEFAULTS).forEach(function (k) { o[k] = Settings[k]; });
      Store.set('settings', o);
    }
  });

  /* ---------- Điểm & tiến độ ---------- */
  var Progress = {
    d: (function () {
      var d = Store.get('progress', {});
      return {
        total: d.total || 0, sessions: d.sessions || 0, best: d.best || {},
        words: d.words || {}, history: d.history || []
      };
    })(),
    save: function () { Store.set('progress', this.d); },
    add: function (n) {
      this.d.total = Math.max(0, Math.round(this.d.total + n));
      this.save();
      return this.d.total;
    },
    word: function (w, ok) {
      var k = String(w).toLowerCase();
      var r = this.d.words[k] || [0, 0];
      if (ok) r[0]++; else r[1]++;
      this.d.words[k] = r;
      this.save();
    },
    known: function (w) { var r = this.d.words[String(w).toLowerCase()]; return r ? r[0] : 0; },
    learnedCount: function () {
      var n = 0, w = this.d.words;
      for (var k in w) if (w[k][0] > 0) n++;
      return n;
    },
    best: function (path) { return this.d.best[path] || 0; },
    finish: function (path, score, info) {
      this.d.sessions++;
      var isBest = score > (this.d.best[path] || 0);
      if (isBest) this.d.best[path] = score;
      var h = { path: path, score: score, at: Date.now() };
      for (var k in info) h[k] = info[k];
      this.d.history.unshift(h);
      this.d.history = this.d.history.slice(0, 30);
      this.save();
      return isBest;
    },
    reset: function () {
      this.d = { total: 0, sessions: 0, best: {}, words: {}, history: [] };
      this.save();
    }
  };

  /* ---------- Giọng đọc (Web Speech API, miễn phí, chạy trong trình duyệt) ---------- */
  var Speech = {
    supported: typeof root.speechSynthesis !== 'undefined' && typeof root.SpeechSynthesisUtterance !== 'undefined',
    voice: null,
    _keep: [],
    init: function () {
      if (!this.supported) return;
      var self = this;
      var pick = function () { self.voice = self.pick(Settings.accent); };
      pick();
      if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', pick);
      else speechSynthesis.onvoiceschanged = pick;
    },
    pick: function (accent) {
      var vs = speechSynthesis.getVoices();
      if (!vs || !vs.length) return null;
      var want = String(accent || 'en-US').toLowerCase();
      var best = null, bs = -1;
      vs.forEach(function (v) {
        var l = String(v.lang || '').replace('_', '-').toLowerCase();
        if (l.indexOf('en') !== 0) return;
        var s = l === want ? 10 : 4;
        if (/natural|neural|online/i.test(v.name)) s += 5;
        if (/google/i.test(v.name)) s += 3;
        if (/samantha|daniel|aria|jenny|guy|sonia|libby|ava|serena|karen|moira/i.test(v.name)) s += 2;
        if (s > bs) { bs = s; best = v; }
      });
      return best;
    },
    /* Chọn giọng cho nhân vật trong hội thoại: g = 'f' (nữ) | 'm' (nam).
       Ưu tiên một giọng tiếng Anh đúng giới tính (đoán theo tên giọng); máy chỉ có một giọng thì đổi cao độ. */
    cast: function (g) {
      var main = this.voice || this.pick(Settings.accent);
      var res = { voice: main, pitch: g === 'f' ? 1.18 : 0.82 };
      if (!this.supported) return res;
      var vs = speechSynthesis.getVoices() || [];
      var want = String(Settings.accent || 'en-US').toLowerCase();
      var re = g === 'f' ? Speech.FEMALE : Speech.MALE, other = g === 'f' ? Speech.MALE : Speech.FEMALE;
      var best = null, bs = -1;
      vs.forEach(function (v) {
        var l = String(v.lang || '').replace('_', '-').toLowerCase();
        if (l.indexOf('en') !== 0 || !re.test(v.name) || other.test(v.name)) return;
        var s = l === want ? 10 : 4;
        if (/natural|neural|online/i.test(v.name)) s += 5;
        if (/google/i.test(v.name)) s += 3;
        if (s > bs) { bs = s; best = v; }
      });
      if (best) { res.voice = best; res.pitch = 1; }
      return res;
    },
    speak: function (text, opts) {
      opts = opts || {};
      var done = function () { if (opts.onend) opts.onend(); };
      if (!this.supported || !text) { setTimeout(done, 0); return null; }
      if (!this.voice) this.voice = this.pick(Settings.accent);
      var u = new SpeechSynthesisUtterance(text);
      var vo = opts.voice || this.voice;
      if (vo) u.voice = vo;
      u.lang = vo ? vo.lang : Settings.accent;
      u.rate = opts.rate || Settings.rate;
      u.pitch = opts.pitch || 1;
      var self = this, fired = false;
      u.onend = u.onerror = function () {
        if (fired) return; fired = true;
        self._keep = self._keep.filter(function (x) { return x !== u; });
        done();
      };
      this._keep.push(u); // tránh bị thu gom rác (lỗi Chrome làm mất onend)
      var busy = speechSynthesis.speaking || speechSynthesis.pending;
      speechSynthesis.cancel();
      if (busy) setTimeout(function () { speechSynthesis.speak(u); }, 80);
      else speechSynthesis.speak(u);
      return u;
    },
    stop: function () { if (this.supported) speechSynthesis.cancel(); }
  };
  // Đoán giới tính giọng theo tên (Windows, macOS, iOS, Android, Chrome, Edge)
  Speech.FEMALE = /female|samantha|karen|moira|serena|tessa|fiona|victoria|zira|aria|jenny|sonia|libby|ava\b|allison|susan|emma|hazel|catherine|joanna|kendra|kimberly|salli|ivy|amy|michelle|natasha|clara|nancy|emily|olivia|maisie|google us english/i;
  Speech.MALE = /\bmale\b|daniel|\balex\b|fred\b|\btom\b|david|\bmark\b|\bguy\b|ryan|george|james|brian|matthew|justin|joey|oliver|arthur|aaron|eric\b|roger|christopher|andrew|william|liam|thomas|davis|tony|rishi|gordon|lee\b/i;

  /* ---------- Hiệu ứng âm thanh tổng hợp bằng WebAudio (không cần file) ---------- */
  var Sfx = {
    ctx: null, master: null,
    unlock: function () {
      if (!this.ctx) {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.32;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone: function (freq, dur, type, vol, slideTo, delay) {
      if (!Settings.sound || !this.ctx) return;
      var t0 = this.ctx.currentTime + (delay || 0);
      var o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + dur + 0.03);
    },
    play: function (name) {
      if (!Settings.sound || !this.ctx) return;
      var self = this;
      switch (name) {
        case 'key': this.tone(1400, 0.035, 'triangle', 0.12); break;
        case 'shoot': this.tone(760, 0.16, 'sawtooth', 0.1, 190); this.tone(1900, 0.09, 'sine', 0.08, 700); break;
        case 'hit':
          this.tone(300, 0.2, 'sine', 0.35, 820);
          this.tone(1046, 0.22, 'triangle', 0.18, null, 0.05);
          this.tone(1568, 0.3, 'triangle', 0.15, null, 0.11);
          break;
        case 'coin': this.tone(1318, 0.07, 'square', 0.05); this.tone(1976, 0.16, 'square', 0.05, null, 0.05); break;
        case 'wrong': this.tone(190, 0.22, 'square', 0.12, 110); break;
        case 'miss': this.tone(520, 0.35, 'sine', 0.18, 170); break;
        case 'hint': this.tone(880, 0.12, 'sine', 0.15, 1320); break;
        case 'combo': [523, 659, 784, 1046].forEach(function (f, i) { self.tone(f, 0.13, 'triangle', 0.18, null, i * 0.055); }); break;
        case 'win': [523, 659, 784, 1046, 1318, 1568].forEach(function (f, i) { self.tone(f, 0.28, 'triangle', 0.2, null, i * 0.09); }); break;
        case 'start': [392, 523, 659].forEach(function (f, i) { self.tone(f, 0.2, 'sine', 0.2, null, i * 0.08); }); break;
      }
    }
  };

  /* ---------- Hàm nhỏ ---------- */
  var U = {
    rand: function (a, b) { return a + Math.random() * (b - a); },
    randInt: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    shuffle: function (a) {
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    },
    rng: function (seed) { // mulberry32
      var s = seed >>> 0;
      return function () {
        s = (s + 0x6D2B79F5) >>> 0;
        var t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    esc: function (s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    },
    stripVi: function (s) {
      return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
    },
    hasVi: function (s) { return /[\u00C0-\u024F\u1E00-\u1EFF]/.test(s); },
    norm: function (s) {
      return U.stripVi(String(s)).toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.,!?;:"]/g, '').replace(/\s+/g, ' ').trim();
    },
    fmtTime: function (sec) {
      sec = Math.max(0, Math.floor(sec));
      return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2);
    },
    fmtNum: function (n) { return Math.round(n).toLocaleString('vi-VN'); },
    el: function (tag, cls, html) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (html != null) e.innerHTML = html;
      return e;
    },
    /* Tạo đường dẫn tới trang chơi; trên file:// cần thêm index.html */
    playUrl: function (base, mode, level, topic) {
      var p = base + 'play/' + mode + '/' + level + '/' + topic + '/';
      return location.protocol === 'file:' ? p + 'index.html' : p;
    },
    homeUrl: function (base) {
      return location.protocol === 'file:' ? base + 'index.html' : (base || './');
    }
  };

  root.BCE = { Store: Store, Settings: Settings, Progress: Progress, Speech: Speech, Sfx: Sfx, U: U };
})(typeof self !== 'undefined' ? self : this);
