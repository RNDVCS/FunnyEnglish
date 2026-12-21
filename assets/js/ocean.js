/* Nền đại dương: vẽ thủ tục bằng Canvas 2D, không dùng ảnh => tải rất nhẹ. */
(function (root) {
  'use strict';
  var U = root.BCE.U;
  var TAU = Math.PI * 2;

  function Ocean(opts) {
    opts = opts || {};
    this.seabedRatio = opts.seabed || 0.13;
    this.clearCenter = opts.clearCenter != null ? opts.clearCenter : 110; // chừa chỗ cho súng
    this.t = 0;
    this.bubbles = [];
    this.w = this.h = 0;
  }

  Ocean.prototype.resize = function (w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr;
    this.seabedY = Math.round(h * (1 - this.seabedRatio));
    this.k = U.clamp(Math.min(w, h * 1.4) / 1000, 0.55, 1.25); // hệ số tỉ lệ cảnh
    this._buildStatic();
    this._buildCaustics();
    this._buildDynamic();
  };

  /* ---------- Lớp tĩnh: nước, đáy cát, đá, san hô ---------- */
  Ocean.prototype._buildStatic = function () {
    var w = this.w, h = this.h, dpr = this.dpr, k = this.k;
    var c = document.createElement('canvas');
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    var g = c.getContext('2d');
    g.scale(dpr, dpr);
    var rnd = U.rng(20241);
    var R = function (a, b) { return a + rnd() * (b - a); };

    // Nước
    var grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0d8fbf');
    grad.addColorStop(0.22, '#0b6aa0');
    grad.addColorStop(0.55, '#08427a');
    grad.addColorStop(1, '#03183a');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);

    // Quầng sáng mặt nước
    var rg = g.createRadialGradient(w * 0.5, -h * 0.15, 0, w * 0.5, -h * 0.15, h * 0.95);
    rg.addColorStop(0, 'rgba(160,240,255,0.55)');
    rg.addColorStop(0.5, 'rgba(120,210,255,0.12)');
    rg.addColorStop(1, 'rgba(120,210,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, w, h);

    var sy = this.seabedY;

    // Dãy đá mờ phía xa
    g.fillStyle = 'rgba(6,40,78,0.55)';
    g.beginPath(); g.moveTo(0, sy);
    var x = 0;
    while (x < w) {
      var nx = x + R(60, 160) * k;
      g.quadraticCurveTo(x + (nx - x) / 2, sy - R(30, 110) * k, nx, sy - R(0, 20) * k);
      x = nx;
    }
    g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();

    // Đáy cát
    var sand = g.createLinearGradient(0, sy - 20, 0, h);
    sand.addColorStop(0, '#c9b07a');
    sand.addColorStop(0.5, '#9c8350');
    sand.addColorStop(1, '#5e4a2a');
    g.fillStyle = sand;
    g.beginPath(); g.moveTo(0, sy + 10);
    x = 0;
    while (x < w) {
      nx = x + R(120, 240) * k;
      g.quadraticCurveTo(x + (nx - x) / 2, sy + R(-22, 6) * k, nx, sy + R(0, 18) * k);
      x = nx;
    }
    g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
    // Ám màu xanh của nước lên cát
    g.fillStyle = 'rgba(8,70,120,0.38)'; g.fill();
    // Gợn cát
    g.strokeStyle = 'rgba(255,240,200,0.10)'; g.lineWidth = 1.2;
    for (var i = 0; i < 26; i++) {
      var rx = R(0, w), ry = R(sy + 18, h - 6), rl = R(30, 90) * k;
      g.beginPath(); g.moveTo(rx, ry);
      g.quadraticCurveTo(rx + rl / 2, ry - R(3, 7), rx + rl, ry);
      g.stroke();
    }

    var cx = w / 2, clear = this.clearCenter * Math.max(0.8, k);
    var spots = [];
    var n = Math.max(5, Math.round(w / (150 * k)));
    for (i = 0; i < n; i++) {
      var px = (i + 0.5) * (w / n) + R(-30, 30) * k;
      if (Math.abs(px - cx) < clear) continue;
      spots.push(px);
    }

    // Đá
    for (i = 0; i < spots.length; i++) {
      if (rnd() < 0.55) this._rock(g, spots[i] + R(-40, 40) * k, sy + R(8, 24) * k, R(22, 48) * k, rnd);
    }
    // San hô
    var kinds = ['branch', 'fan', 'brain', 'tube', 'branch', 'anemone', 'fan', 'tube'];
    for (i = 0; i < spots.length; i++) {
      var kind = kinds[(i * 3 + 1) % kinds.length];
      var bx = spots[i], by = sy + R(6, 18) * k;
      if (kind === 'branch') this._branchCoral(g, bx, by, k, rnd);
      else if (kind === 'fan') this._fanCoral(g, bx, by, R(45, 75) * k, rnd);
      else if (kind === 'brain') this._brainCoral(g, bx, by, R(26, 40) * k, rnd);
      else if (kind === 'tube') this._tubes(g, bx, by, k, rnd);
      else this._anemone(g, bx, by, k, rnd);
    }
    // Sao biển & vỏ sò
    for (i = 0; i < Math.max(2, Math.round(w / 500)); i++) {
      var sx = R(30, w - 30);
      if (Math.abs(sx - cx) < clear) sx += clear * 2 * (sx < cx ? -1 : 1);
      if (rnd() < 0.5) this._starfish(g, sx, R(sy + 30, h - 14), R(9, 14) * k, rnd);
      else this._shell(g, sx, R(sy + 30, h - 14), R(8, 12) * k);
    }
    this.bg = c;

    // Vignette
    var v = document.createElement('canvas');
    v.width = c.width; v.height = c.height;
    var vg = v.getContext('2d');
    vg.scale(dpr, dpr);
    var vr = vg.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.35, w / 2, h * 0.5, Math.max(w, h) * 0.78);
    vr.addColorStop(0, 'rgba(0,8,25,0)');
    vr.addColorStop(1, 'rgba(0,8,25,0.6)');
    vg.fillStyle = vr; vg.fillRect(0, 0, w, h);
    this.vignette = v;

    // Gradient cho tia nắng
    this.rayGrad = null;
  };

  Ocean.prototype._rock = function (g, x, y, r, rnd) {
    var gr = g.createRadialGradient(x - r * 0.3, y - r * 0.6, r * 0.1, x, y, r * 1.2);
    gr.addColorStop(0, '#5b7590'); gr.addColorStop(1, '#1c2d44');
    g.fillStyle = gr;
    g.beginPath();
    var pts = 9;
    for (var i = 0; i <= pts; i++) {
      var a = Math.PI + (i / pts) * Math.PI;
      var rr = r * (0.75 + rnd() * 0.35);
      var px = x + Math.cos(a) * rr * 1.3, py = y + Math.sin(a) * rr * 0.8;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(120,200,160,0.25)'; // rêu
    g.beginPath(); g.ellipse(x - r * 0.2, y - r * 0.55, r * 0.5, r * 0.15, -0.2, 0, TAU); g.fill();
  };

  Ocean.prototype._branchCoral = function (g, x, y, k, rnd) {
    var palettes = [['#ff6f91', '#ffc2d4'], ['#ff9f43', '#ffe0b3'], ['#b980f0', '#f0d4ff'], ['#ff5e7e', '#ffd1dc']];
    var p = palettes[Math.floor(rnd() * palettes.length)];
    g.lineCap = 'round';
    var branch = function (bx, by, ang, len, wid, depth) {
      var x2 = bx + Math.cos(ang) * len, y2 = by + Math.sin(ang) * len;
      g.strokeStyle = p[0]; g.lineWidth = wid;
      g.beginPath(); g.moveTo(bx, by);
      g.quadraticCurveTo((bx + x2) / 2 + (rnd() - 0.5) * 8, (by + y2) / 2, x2, y2);
      g.stroke();
      if (depth <= 0) {
        g.fillStyle = p[1];
        g.beginPath(); g.arc(x2, y2, wid * 0.75, 0, TAU); g.fill();
        return;
      }
      var kids = rnd() < 0.35 ? 3 : 2;
      for (var i = 0; i < kids; i++) {
        branch(x2, y2, ang + (rnd() - 0.5) * 1.1, len * (0.68 + rnd() * 0.18), wid * 0.74, depth - 1);
      }
    };
    for (var i = 0; i < 3; i++) branch(x + (i - 1) * 10 * k, y, -Math.PI / 2 + (i - 1) * 0.35, 30 * k, 9 * k, 3);
  };

  Ocean.prototype._fanCoral = function (g, x, y, r, rnd) {
    var hue = [330, 20, 280, 0][Math.floor(rnd() * 4)];
    var col = 'hsla(' + hue + ',85%,62%,';
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col + '0.85)'); gr.addColorStop(1, col + '0.35)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, Math.PI * 1.12, Math.PI * 1.88); g.closePath(); g.fill();
    g.strokeStyle = col + '0.9)'; g.lineWidth = 1.4;
    for (var a = Math.PI * 1.14; a < Math.PI * 1.88; a += 0.09) {
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * r * 0.5 + (rnd() - 0.5) * 6, y + Math.sin(a) * r * 0.5, x + Math.cos(a) * r, y + Math.sin(a) * r);
      g.stroke();
    }
    g.strokeStyle = col + '0.45)';
    [0.35, 0.6, 0.85].forEach(function (q) { g.beginPath(); g.arc(x, y, r * q, Math.PI * 1.13, Math.PI * 1.87); g.stroke(); });
    g.strokeStyle = 'hsl(' + hue + ',60%,35%)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x, y - r * 0.2); g.stroke();
  };

  Ocean.prototype._brainCoral = function (g, x, y, r, rnd) {
    var gr = g.createRadialGradient(x - r * 0.3, y - r * 0.7, r * 0.1, x, y - r * 0.3, r * 1.2);
    gr.addColorStop(0, '#d8f08a'); gr.addColorStop(1, '#6f8f2a');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(x, y, r * 1.15, r, 0, Math.PI, TAU); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(60,80,20,0.55)'; g.lineWidth = 1.6;
    for (var i = 1; i < 5; i++) {
      g.beginPath();
      var rr = r * i / 5;
      for (var a = Math.PI; a <= TAU + 0.01; a += 0.15) {
        var wob = Math.sin(a * 9 + i) * 2.2;
        var px = x + Math.cos(a) * (rr * 1.15 + wob), py = y + Math.sin(a) * (rr + wob);
        if (a === Math.PI) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.stroke();
    }
  };

  Ocean.prototype._tubes = function (g, x, y, k, rnd) {
    var hue = [275, 300, 190][Math.floor(rnd() * 3)];
    for (var i = 0; i < 4; i++) {
      var tw = (9 + rnd() * 6) * k, th = (30 + rnd() * 45) * k, tx = x + (i - 1.5) * 13 * k;
      var gr = g.createLinearGradient(tx - tw, 0, tx + tw, 0);
      gr.addColorStop(0, 'hsl(' + hue + ',55%,30%)');
      gr.addColorStop(0.5, 'hsl(' + hue + ',70%,58%)');
      gr.addColorStop(1, 'hsl(' + hue + ',55%,28%)');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(tx - tw * 0.8, y); g.lineTo(tx - tw, y - th); g.lineTo(tx + tw, y - th); g.lineTo(tx + tw * 0.8, y); g.closePath(); g.fill();
      g.fillStyle = 'hsl(' + hue + ',50%,14%)';
      g.beginPath(); g.ellipse(tx, y - th, tw, tw * 0.35, 0, 0, TAU); g.fill();
      g.strokeStyle = 'hsl(' + hue + ',80%,75%)'; g.lineWidth = 1.5; g.stroke();
    }
  };

  Ocean.prototype._anemone = function (g, x, y, k, rnd) {
    g.lineCap = 'round';
    for (var i = 0; i < 22; i++) {
      var a = -Math.PI / 2 + (i / 21 - 0.5) * 2.2;
      var len = (30 + rnd() * 18) * k;
      var ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      var gr = g.createLinearGradient(x, y, ex, ey);
      gr.addColorStop(0, '#2fb7a0'); gr.addColorStop(1, '#c6ffe9');
      g.strokeStyle = gr; g.lineWidth = 4 * k;
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + (rnd() - 0.5) * 10, y + Math.sin(a) * len * 0.6, ex, ey);
      g.stroke();
      g.fillStyle = '#ff9ad5'; g.beginPath(); g.arc(ex, ey, 2.6 * k, 0, TAU); g.fill();
    }
    g.fillStyle = '#18806f';
    g.beginPath(); g.ellipse(x, y + 2, 16 * k, 8 * k, 0, 0, TAU); g.fill();
  };

  Ocean.prototype._starfish = function (g, x, y, r, rnd) {
    g.save(); g.translate(x, y); g.rotate(rnd() * TAU); g.scale(1, 0.55);
    g.fillStyle = '#ff8a4c';
    g.beginPath();
    for (var i = 0; i < 10; i++) {
      var rr = i % 2 ? r * 0.42 : r;
      var a = i / 10 * TAU;
      g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,230,190,0.7)';
    for (i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i / 5 * TAU) * r * 0.5, Math.sin(i / 5 * TAU) * r * 0.5, 1.2, 0, TAU); g.fill(); }
    g.restore();
  };

  Ocean.prototype._shell = function (g, x, y, r) {
    g.save(); g.translate(x, y); g.scale(1, 0.7);
    var gr = g.createRadialGradient(0, r * 0.4, 1, 0, 0, r);
    gr.addColorStop(0, '#fff1e0'); gr.addColorStop(1, '#e0a98a');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, r * 0.5); g.arc(0, r * 0.5, r, Math.PI * 1.1, Math.PI * 1.9); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(150,90,60,0.6)'; g.lineWidth = 0.8;
    for (var a = Math.PI * 1.15; a < Math.PI * 1.9; a += 0.14) { g.beginPath(); g.moveTo(0, r * 0.5); g.lineTo(Math.cos(a) * r, r * 0.5 + Math.sin(a) * r); g.stroke(); }
    g.restore();
  };

  /* ---------- Vân sáng (caustics) gợn trên mặt nước và đáy cát ---------- */
  Ocean.prototype._buildCaustics = function () {
    var dpr = Math.min(this.dpr, 1.5);
    var tw = 512, th = 180;
    var c = document.createElement('canvas');
    c.width = tw * dpr; c.height = th * dpr;
    var g = c.getContext('2d');
    g.scale(dpr, dpr);
    var rnd = U.rng(777);
    g.lineWidth = 2.2;
    g.filter = 'blur(1.4px)'; // trình duyệt không hỗ trợ thì bỏ qua
    for (var i = 0; i < 170; i++) {
      var x = rnd() * tw, y = rnd() * th, r = 8 + rnd() * 22;
      var a = Math.pow(1 - y / th, 1.8) * 0.6;
      g.strokeStyle = 'rgba(220,255,255,' + a.toFixed(3) + ')';
      for (var dx = -tw; dx <= tw; dx += tw) { // lặp liền mạch theo chiều ngang
        g.beginPath();
        g.ellipse(x + dx, y, r * 1.4, r * 0.7, rnd() * 3, 0, TAU);
        g.stroke();
      }
    }
    this.caustic = c; this.cw = tw; this.ch = th;
  };

  /* ---------- Thành phần động ---------- */
  Ocean.prototype._buildDynamic = function () {
    var w = this.w, h = this.h, k = this.k;
    var rnd = U.rng(99);
    var R = function (a, b) { return a + rnd() * (b - a); };
    this.rays = [];
    for (var i = 0; i < 7; i++) {
      this.rays.push({ x: R(-0.1, 1.1) * w, w: R(30, 110) * k, ang: R(-0.28, 0.12), sp: R(0.12, 0.35), ph: R(0, TAU), a: R(0.05, 0.11) });
    }
    this.weeds = [];
    var cx = w / 2, clear = this.clearCenter * Math.max(0.8, k) + 20;
    var nW = Math.round(w / (55 * k));
    for (i = 0; i < nW; i++) {
      var x = R(0, w);
      if (Math.abs(x - cx) < clear) continue;
      var hue = R(95, 160);
      this.weeds.push({
        x: x, y: this.seabedY + R(6, 28) * k, h: R(60, 170) * k * (h < 600 ? 0.7 : 1),
        wid: R(5, 9) * k, ph: R(0, TAU), sp: R(0.8, 1.5),
        c1: 'hsl(' + hue.toFixed(0) + ',70%,22%)', c2: 'hsl(' + (hue + 10).toFixed(0) + ',75%,48%)',
        front: rnd() < 0.18
      });
    }
    this.plankton = [];
    var nP = Math.round(Math.min(110, (w * h) / 12000));
    for (i = 0; i < nP; i++) {
      this.plankton.push({ x: R(0, w), y: R(0, this.seabedY), vx: R(-6, 6), vy: R(-4, 3), ph: R(0, TAU), f: R(0.8, 2.6), s: R(0.6, 2) });
    }
    this.schools = [];
    for (i = 0; i < 3; i++) this.schools.push(this._newSchool(rnd, true));
    this.vents = [w * R(0.08, 0.3), w * R(0.7, 0.92)];
    this.ventT = [0, 1.2];
  };

  Ocean.prototype._newSchool = function (rnd, anywhere) {
    rnd = rnd || Math.random;
    var w = this.w, k = this.k;
    var dir = rnd() < 0.5 ? 1 : -1;
    var n = 8 + Math.floor(rnd() * 10);
    var fish = [];
    for (var i = 0; i < n; i++) fish.push({ dx: (rnd() - 0.5) * 160 * k, dy: (rnd() - 0.5) * 60 * k, ph: rnd() * TAU, s: (0.7 + rnd() * 0.6) * k });
    return {
      dir: dir, x: anywhere ? rnd() * w : (dir > 0 ? -140 * k : w + 140 * k),
      y: this.h * (0.25 + rnd() * 0.45), sp: (14 + rnd() * 16) * k, fish: fish, a: 0.28 + rnd() * 0.2
    };
  };

  Ocean.prototype.update = function (dt) {
    this.t += dt;
    var w = this.w, h = this.h, k = this.k;
    // Đàn cá xa
    for (var i = 0; i < this.schools.length; i++) {
      var s = this.schools[i];
      s.x += s.dir * s.sp * dt;
      if ((s.dir > 0 && s.x > w + 200 * k) || (s.dir < 0 && s.x < -200 * k)) this.schools[i] = this._newSchool(null, false);
    }
    // Sinh vật phù du
    for (i = 0; i < this.plankton.length; i++) {
      var p = this.plankton[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < -5) p.x = w + 5; else if (p.x > w + 5) p.x = -5;
      if (p.y < -5) p.y = this.seabedY; else if (p.y > this.seabedY) p.y = 0;
    }
    // Bong bóng
    for (i = 0; i < this.vents.length; i++) {
      this.ventT[i] -= dt;
      if (this.ventT[i] <= 0) {
        this.ventT[i] = U.rand(1.5, 4);
        for (var j = 0; j < U.randInt(3, 7); j++) this.addBubble(this.vents[i] + U.rand(-6, 6), this.seabedY + 10, U.rand(2, 6) * k, j * 0.12);
      }
    }
    if (Math.random() < dt * 1.2) this.addBubble(U.rand(0, w), h * U.rand(0.5, 0.95), U.rand(1.5, 4) * k, 0);
    for (i = this.bubbles.length - 1; i >= 0; i--) {
      var b = this.bubbles[i];
      if (b.delay > 0) { b.delay -= dt; continue; }
      b.y -= b.vy * dt;
      b.x += Math.sin(this.t * 3 + b.ph) * 12 * dt;
      if (b.y < -10) this.bubbles.splice(i, 1);
    }
  };

  Ocean.prototype.addBubble = function (x, y, r, delay) {
    if (this.bubbles.length > 90) return;
    this.bubbles.push({ x: x, y: y, r: r, vy: 35 + r * 9, ph: Math.random() * TAU, delay: delay || 0 });
  };

  Ocean.prototype._drawWeed = function (ctx, wd) {
    var segs = 9, t = this.t;
    var px = wd.x, py = wd.y;
    for (var i = 1; i <= segs; i++) {
      var q = i / segs;
      var sway = Math.sin(t * wd.sp + wd.ph + q * 2.2) * q * q * 26 * this.k;
      var nx = wd.x + sway, ny = wd.y - wd.h * q;
      ctx.strokeStyle = q < 0.5 ? wd.c1 : wd.c2;
      ctx.lineWidth = wd.wid * (1.15 - q * 0.8);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke();
      px = nx; py = ny;
    }
  };

  Ocean.prototype.drawBack = function (ctx) {
    var w = this.w, h = this.h, t = this.t, k = this.k;
    ctx.drawImage(this.bg, 0, 0, w, h);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Vân sáng mặt nước (2 lớp trôi ngược chiều)
    if (this.caustic) {
      var cw = this.cw, ch = this.ch;
      var o1 = (t * 14) % cw, o2 = (t * -9) % cw;
      ctx.globalAlpha = 0.2;
      for (var x = -cw + o1; x < w; x += cw) ctx.drawImage(this.caustic, x, 0, cw, ch);
      ctx.globalAlpha = 0.13;
      for (x = -cw + ((o2 % cw) + cw) % cw; x < w; x += cw) ctx.drawImage(this.caustic, x, 6, cw, ch * 0.85);
      // vân sáng lên đáy cát
      ctx.globalAlpha = 0.07;
      for (x = -cw + o1; x < w; x += cw) ctx.drawImage(this.caustic, x, this.seabedY - 4, cw, (h - this.seabedY) * 1.4);
    }
    // Tia nắng
    if (!this.rayGrad) {
      this.rayGrad = ctx.createLinearGradient(0, 0, 0, h * 0.9);
      this.rayGrad.addColorStop(0, 'rgba(210,250,255,1)');
      this.rayGrad.addColorStop(1, 'rgba(210,250,255,0)');
    }
    ctx.fillStyle = this.rayGrad;
    for (var i = 0; i < this.rays.length; i++) {
      var r = this.rays[i];
      var sway = Math.sin(t * r.sp + r.ph) * 40 * k;
      var tx = r.x + sway, bx = tx + Math.tan(r.ang) * h * 0.9;
      ctx.globalAlpha = r.a * (0.55 + 0.45 * Math.sin(t * 0.6 + r.ph * 2));
      ctx.beginPath();
      ctx.moveTo(tx - r.w * 0.3, 0); ctx.lineTo(tx + r.w * 0.3, 0);
      ctx.lineTo(bx + r.w, h * 0.9); ctx.lineTo(bx - r.w, h * 0.9);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // Đàn cá nhỏ phía xa
    for (i = 0; i < this.schools.length; i++) {
      var s = this.schools[i];
      ctx.fillStyle = 'rgba(4,30,62,' + s.a.toFixed(2) + ')';
      for (var j = 0; j < s.fish.length; j++) {
        var f = s.fish[j];
        var fx = s.x + f.dx + Math.sin(t * 1.3 + f.ph) * 6;
        var fy = s.y + f.dy + Math.sin(t * 2 + f.ph) * 4;
        var L = 11 * f.s;
        ctx.beginPath();
        ctx.ellipse(fx, fy, L, L * 0.38, 0, 0, TAU);
        ctx.moveTo(fx - s.dir * L * 0.8, fy);
        ctx.lineTo(fx - s.dir * L * 1.5, fy - L * 0.45);
        ctx.lineTo(fx - s.dir * L * 1.5, fy + L * 0.45);
        ctx.fill();
      }
    }

    // Rong biển (lớp sau)
    ctx.lineCap = 'round';
    for (i = 0; i < this.weeds.length; i++) if (!this.weeds[i].front) this._drawWeed(ctx, this.weeds[i]);
  };

  Ocean.prototype.drawFront = function (ctx) {
    var t = this.t;
    ctx.lineCap = 'round';
    for (var i = 0; i < this.weeds.length; i++) if (this.weeds[i].front) this._drawWeed(ctx, this.weeds[i]);

    // Bong bóng
    ctx.lineWidth = 1;
    for (i = 0; i < this.bubbles.length; i++) {
      var b = this.bubbles[i];
      if (b.delay > 0) continue;
      ctx.strokeStyle = 'rgba(215,248,255,0.6)';
      ctx.fillStyle = 'rgba(170,230,255,0.10)';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, Math.max(0.6, b.r * 0.28), 0, TAU); ctx.fill();
    }

    // Phù du lấp lánh
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < this.plankton.length; i++) {
      var p = this.plankton[i];
      var a = 0.15 + 0.55 * Math.max(0, Math.sin(t * p.f + p.ph));
      ctx.fillStyle = 'rgba(190,255,250,' + a.toFixed(3) + ')';
      ctx.fillRect(p.x, p.y, p.s, p.s);
    }
    ctx.restore();

    ctx.drawImage(this.vignette, 0, 0, this.w, this.h);
  };

  root.Ocean = Ocean;
})(typeof self !== 'undefined' ? self : this);
