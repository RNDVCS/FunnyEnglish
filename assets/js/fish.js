/* Vẽ các loài cá bằng Canvas 2D (thủ tục, không ảnh). Cá quay mặt sang phải, tâm ở gốc tọa độ. */
(function (root) {
  'use strict';
  var U = root.BCE.U;
  var TAU = Math.PI * 2;

  // ext: nửa chiều cao (gồm vây) tính theo chiều dài L — dùng để xếp làn & đặt nhãn
  var SPECIES = {
    clown: { kind: 'generic', size: 0.85, h: 0.52, ext: 0.44, top: '#ff6a00', mid: '#ff9a2e', belly: '#ffd9a8', edge: '#5a1e00', fin: 'rgba(255,128,30,0.92)', finEdge: 'rgba(20,10,0,0.8)', pattern: 'bands', bands: [0.24, 0.52, 0.8], bandColor: '#ffffff', bandEdge: '#1a0d05', tail: 'fan', dorsal: 'round' },
    tang: { kind: 'generic', size: 0.95, h: 0.6, ext: 0.4, top: '#0f3fbf', mid: '#2f78ff', belly: '#8ab8ff', edge: '#07205e', fin: 'rgba(25,70,210,0.92)', pattern: 'swoosh', tail: 'fork', tailColor: '#ffd21f', dorsal: 'long' },
    angel: { kind: 'generic', size: 0.8, h: 0.72, ext: 0.72, top: '#e9c000', mid: '#ffe866', belly: '#fff8cc', edge: '#5c4b00', fin: 'rgba(255,226,70,0.85)', pattern: 'vbands', bandColor: 'rgba(25,25,45,0.85)', tail: 'fan', dorsal: 'tall' },
    koi: { kind: 'generic', size: 1, h: 0.42, ext: 0.28, top: '#ffffff', mid: '#fff3e8', belly: '#ffffff', edge: '#a8442a', fin: 'rgba(255,255,255,0.72)', pattern: 'patches', patchColor: '#ff4a1c', tail: 'flowing', dorsal: 'low' },
    neon: { kind: 'generic', size: 0.8, h: 0.36, ext: 0.24, top: '#203a5c', mid: '#6d8bad', belly: '#e3ecf5', edge: '#16263c', fin: 'rgba(200,225,255,0.55)', pattern: 'neon', tail: 'fork', dorsal: 'low' },
    parrot: { kind: 'generic', size: 1, h: 0.5, ext: 0.33, top: '#00988c', mid: '#2fd6b4', belly: '#bfffea', edge: '#034f47', fin: 'rgba(255,105,185,0.85)', pattern: 'scales', scaleColor: 'rgba(255,120,210,0.6)', tail: 'fan', dorsal: 'low' },
    golden: { kind: 'generic', size: 0.95, h: 0.5, ext: 0.44, top: '#c27a00', mid: '#ffd23f', belly: '#fff4b8', edge: '#6e4500', fin: 'rgba(255,214,80,0.9)', pattern: 'shine', tail: 'flowing', dorsal: 'round', glow: true },
    shark: { kind: 'generic', size: 1.3, h: 0.3, ext: 0.33, top: '#455870', mid: '#6f849c', belly: '#eef3f7', edge: '#243244', fin: '#566a82', pattern: 'counter', tail: 'crescent', dorsal: 'shark', nose: 'pointy', eyeSmall: true },
    puffer: { kind: 'puffer', size: 0.85, ext: 0.4 },
    jelly: { kind: 'jelly', size: 0.8, ext: 0.56 },
    turtle: { kind: 'turtle', size: 1.05, ext: 0.27 }
  };

  var cache = new Map();
  function bodyFor(s, L, H, ctx) {
    var key = s.top + '|' + Math.round(L);
    var c = cache.get(key);
    if (c) return c;
    var p = new Path2D(), nx = L * 0.5, tb = -L * 0.3;
    if (s.nose === 'pointy') {
      p.moveTo(nx, H * 0.06);
      p.bezierCurveTo(nx - L * 0.14, -H * 0.42, L * 0.02, -H * 0.58, tb, -H * 0.14);
      p.quadraticCurveTo(tb - L * 0.05, 0, tb, H * 0.14);
      p.bezierCurveTo(L * 0.02, H * 0.52, nx - L * 0.12, H * 0.4, nx, H * 0.06);
    } else {
      p.moveTo(nx, 0);
      p.bezierCurveTo(nx - L * 0.02, -H * 0.52, 0, -H * 0.6, tb, -H * 0.15);
      p.quadraticCurveTo(tb - L * 0.04, 0, tb, H * 0.15);
      p.bezierCurveTo(0, H * 0.6, nx - L * 0.02, H * 0.52, nx, 0);
    }
    p.closePath();
    var g = ctx.createLinearGradient(0, -H * 0.5, 0, H * 0.5);
    g.addColorStop(0, s.top); g.addColorStop(0.45, s.mid); g.addColorStop(1, s.belly);
    c = { path: p, grad: g };
    if (cache.size > 300) cache.clear();
    cache.set(key, c);
    return c;
  }

  function drawTail(ctx, s, L, H, t) {
    ctx.fillStyle = s.tailColor || s.fin;
    ctx.beginPath();
    switch (s.tail) {
      case 'fork':
        ctx.moveTo(4, -H * 0.1);
        ctx.quadraticCurveTo(-L * 0.12, -H * 0.25, -L * 0.24, -H * 0.52);
        ctx.quadraticCurveTo(-L * 0.16, -H * 0.12, -L * 0.13, 0);
        ctx.quadraticCurveTo(-L * 0.16, H * 0.12, -L * 0.24, H * 0.52);
        ctx.quadraticCurveTo(-L * 0.12, H * 0.25, 4, H * 0.1);
        break;
      case 'crescent':
        ctx.moveTo(4, -H * 0.08);
        ctx.quadraticCurveTo(-L * 0.08, -H * 0.3, -L * 0.2, -H * 0.85);
        ctx.quadraticCurveTo(-L * 0.12, -H * 0.2, -L * 0.09, 0);
        ctx.quadraticCurveTo(-L * 0.12, H * 0.2, -L * 0.18, H * 0.6);
        ctx.quadraticCurveTo(-L * 0.08, H * 0.25, 4, H * 0.08);
        break;
      case 'flowing':
        var w = Math.sin(t * 3.2) * H * 0.1;
        ctx.moveTo(4, -H * 0.12);
        ctx.bezierCurveTo(-L * 0.15, -H * 0.55, -L * 0.36, -H * 0.62 + w, -L * 0.44, -H * 0.36 + w);
        ctx.quadraticCurveTo(-L * 0.3, -H * 0.02, -L * 0.42, H * 0.3 - w);
        ctx.bezierCurveTo(-L * 0.36, H * 0.62 - w, -L * 0.15, H * 0.55, 4, H * 0.12);
        break;
      default: // fan
        ctx.moveTo(4, -H * 0.12);
        ctx.quadraticCurveTo(-L * 0.1, -H * 0.55, -L * 0.24, -H * 0.46);
        ctx.quadraticCurveTo(-L * 0.19, 0, -L * 0.24, H * 0.46);
        ctx.quadraticCurveTo(-L * 0.1, H * 0.55, 4, H * 0.12);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 0.8;
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(0, i * H * 0.03); ctx.lineTo(-L * 0.19, i * H * 0.15); ctx.stroke();
    }
  }

  function drawFins(ctx, s, L, H, t, ph) {
    var fl = Math.sin(t * 4 + ph) * H * 0.05;
    ctx.fillStyle = s.fin;
    ctx.beginPath();
    switch (s.dorsal) {
      case 'tall':
        ctx.moveTo(L * 0.16, -H * 0.38);
        ctx.quadraticCurveTo(-L * 0.04, -H * 1.0 + fl, -L * 0.36, -H * 0.95);
        ctx.quadraticCurveTo(-L * 0.2, -H * 0.45, -L * 0.26, -H * 0.18);
        ctx.closePath();
        ctx.moveTo(L * 0.13, H * 0.38);
        ctx.quadraticCurveTo(-L * 0.04, H * 0.95 - fl, -L * 0.34, H * 0.9);
        ctx.quadraticCurveTo(-L * 0.2, H * 0.42, -L * 0.26, H * 0.18);
        ctx.closePath();
        break;
      case 'shark':
        ctx.moveTo(L * 0.08, -H * 0.4);
        ctx.quadraticCurveTo(-L * 0.01, -H * 0.9, -L * 0.07, -H * 1.08);
        ctx.quadraticCurveTo(-L * 0.1, -H * 0.62, -L * 0.17, -H * 0.36);
        ctx.closePath();
        ctx.moveTo(-L * 0.12, H * 0.33); ctx.lineTo(-L * 0.2, H * 0.58); ctx.lineTo(-L * 0.21, H * 0.27); ctx.closePath();
        break;
      case 'long':
        ctx.moveTo(L * 0.25, -H * 0.4);
        ctx.quadraticCurveTo(0, -H * 0.66 + fl, -L * 0.29, -H * 0.2);
        ctx.lineTo(-L * 0.2, -H * 0.3); ctx.closePath();
        ctx.moveTo(L * 0.1, H * 0.4);
        ctx.quadraticCurveTo(-L * 0.08, H * 0.62 - fl, -L * 0.29, H * 0.2);
        ctx.closePath();
        break;
      case 'low':
        ctx.moveTo(L * 0.14, -H * 0.42);
        ctx.quadraticCurveTo(-L * 0.02, -H * 0.72 + fl, -L * 0.16, -H * 0.36);
        ctx.closePath();
        ctx.moveTo(-L * 0.04, H * 0.38);
        ctx.quadraticCurveTo(-L * 0.12, H * 0.58, -L * 0.2, H * 0.3);
        ctx.closePath();
        break;
      default: // round
        ctx.moveTo(L * 0.17, -H * 0.42);
        ctx.quadraticCurveTo(L * 0.0, -H * 0.88 + fl, -L * 0.23, -H * 0.24);
        ctx.closePath();
        ctx.moveTo(-L * 0.04, H * 0.42);
        ctx.quadraticCurveTo(-L * 0.14, H * 0.66, -L * 0.24, H * 0.22);
        ctx.closePath();
    }
    ctx.fill();
    ctx.strokeStyle = s.finEdge || 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawPattern(ctx, s, f, L, H, t) {
    var i;
    switch (s.pattern) {
      case 'bands':
        ctx.fillStyle = s.bandColor; ctx.strokeStyle = s.bandEdge; ctx.lineWidth = Math.max(1.2, L * 0.018);
        for (i = 0; i < s.bands.length; i++) {
          ctx.beginPath(); ctx.ellipse(L * 0.5 - s.bands[i] * L, 0, L * (i === 1 ? 0.055 : 0.045), H * 0.8, 0, 0, TAU);
          ctx.fill(); ctx.stroke();
        }
        break;
      case 'vbands':
        ctx.fillStyle = s.bandColor;
        [0.18, 0.4, 0.64].forEach(function (fx) {
          ctx.beginPath(); ctx.ellipse(L * 0.5 - fx * L, 0, L * 0.026, H * 0.95, 0.1, 0, TAU); ctx.fill();
        });
        break;
      case 'swoosh':
        ctx.strokeStyle = 'rgba(5,10,35,0.9)'; ctx.lineWidth = H * 0.15; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(L * 0.3, -H * 0.2); ctx.quadraticCurveTo(0, -H * 0.44, -L * 0.26, -H * 0.05); ctx.stroke();
        ctx.lineWidth = H * 0.08;
        ctx.beginPath(); ctx.moveTo(L * 0.02, -H * 0.3); ctx.quadraticCurveTo(-L * 0.06, -H * 0.05, -L * 0.2, H * 0.08); ctx.stroke();
        break;
      case 'patches':
        var r = U.rng(f.seed || 1);
        ctx.fillStyle = s.patchColor;
        for (i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.ellipse(L * (-0.22 + r() * 0.55), H * (-0.35 + r() * 0.5), L * (0.07 + r() * 0.09), H * (0.16 + r() * 0.16), r() * 3, 0, TAU);
          ctx.fill();
        }
        break;
      case 'neon':
        ctx.fillStyle = 'rgba(255,40,75,0.9)';
        ctx.beginPath(); ctx.ellipse(-L * 0.1, H * 0.3, L * 0.3, H * 0.3, 0, 0, TAU); ctx.fill();
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var ng = ctx.createLinearGradient(L * 0.35, 0, -L * 0.3, 0);
        ng.addColorStop(0, 'rgba(70,240,255,0.95)'); ng.addColorStop(1, 'rgba(60,140,255,0.7)');
        ctx.fillStyle = ng;
        ctx.beginPath(); ctx.ellipse(L * 0.02, -H * 0.05, L * 0.34, H * 0.075, 0, 0, TAU); ctx.fill();
        ctx.restore();
        break;
      case 'scales':
        ctx.strokeStyle = s.scaleColor; ctx.lineWidth = 1;
        var col = 0;
        for (var x = -L * 0.24; x < L * 0.3; x += L * 0.07, col++) {
          for (var y = -H * 0.42; y < H * 0.45; y += H * 0.18) {
            ctx.beginPath(); ctx.arc(x, y + (col % 2) * H * 0.09, L * 0.04, -1.2, 1.2); ctx.stroke();
          }
        }
        break;
      case 'shine':
        var sx = (((t * 0.55 + (f.ph || 0)) % 2) - 0.6) * L * 1.5;
        var sg = ctx.createLinearGradient(sx - L * 0.16, 0, sx + L * 0.16, 0);
        sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.75)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sg; ctx.fillRect(-L * 0.6, -H, L * 1.2, H * 2);
        ctx.strokeStyle = 'rgba(160,100,0,0.35)'; ctx.lineWidth = 1;
        for (x = -L * 0.2; x < L * 0.28; x += L * 0.08) {
          for (y = -H * 0.3; y < H * 0.35; y += H * 0.2) { ctx.beginPath(); ctx.arc(x, y, L * 0.045, -1.1, 1.1); ctx.stroke(); }
        }
        break;
      case 'counter':
        ctx.strokeStyle = 'rgba(25,35,50,0.5)'; ctx.lineWidth = 1.2;
        for (i = 0; i < 4; i++) {
          var gx = L * 0.24 - i * L * 0.028;
          ctx.beginPath(); ctx.moveTo(gx, -H * 0.12); ctx.quadraticCurveTo(gx - L * 0.01, 0, gx, H * 0.12); ctx.stroke();
        }
        break;
    }
  }

  function drawEye(ctx, x, y, r) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0b1020';
    ctx.beginPath(); ctx.arc(x + r * 0.18, y, r * 0.62, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x - r * 0.05, y - r * 0.28, r * 0.26, 0, TAU); ctx.fill();
  }

  function drawGeneric(ctx, s, f, t) {
    var L = f.L, H = L * s.h, ph = f.ph || 0;
    var wag = Math.sin(t * (f.wag || 7) + ph) * (s.tail === 'crescent' ? 0.2 : 0.3);
    if (s.glow) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var hg = ctx.createRadialGradient(0, 0, L * 0.1, 0, 0, L * 0.85);
      hg.addColorStop(0, 'rgba(255,215,90,0.55)'); hg.addColorStop(1, 'rgba(255,200,60,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, L * 0.85, 0, TAU); ctx.fill();
      ctx.restore();
    }
    drawFins(ctx, s, L, H, t, ph);
    ctx.save(); ctx.translate(-L * 0.28, 0); ctx.rotate(wag); drawTail(ctx, s, L, H, t); ctx.restore();

    var b = bodyFor(s, L, H, ctx);
    ctx.fillStyle = b.grad; ctx.fill(b.path);
    ctx.save();
    ctx.clip(b.path);
    drawPattern(ctx, s, f, L, H, t);
    // bóng khối phía bụng sau + vệt bóng loáng
    ctx.fillStyle = 'rgba(0,20,50,0.16)';
    ctx.beginPath(); ctx.ellipse(-L * 0.15, H * 0.42, L * 0.45, H * 0.25, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.ellipse(L * 0.08, -H * 0.25, L * 0.27, H * 0.09, -0.06, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.lineWidth = Math.max(1, L * 0.012); ctx.strokeStyle = s.edge;
    ctx.globalAlpha *= 0.65; ctx.stroke(b.path); ctx.globalAlpha /= 0.65;

    // mang
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(L * 0.2 - H * 0.32, 0, H * 0.32, -0.85, 0.85); ctx.stroke();
    // vây ngực
    ctx.save(); ctx.translate(L * 0.1, H * 0.12); ctx.rotate(0.55 + Math.sin(t * 7 + ph) * 0.35);
    ctx.fillStyle = s.fin; ctx.beginPath(); ctx.ellipse(-L * 0.06, 0, L * (s.dorsal === 'shark' ? 0.13 : 0.09), H * 0.09, 0, 0, TAU); ctx.fill();
    ctx.restore();
    // mắt + miệng
    drawEye(ctx, L * 0.36, -H * 0.08, Math.max(2.2, H * (s.eyeSmall ? 0.07 : 0.12)));
    ctx.strokeStyle = 'rgba(60,20,10,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(L * 0.47, H * 0.07, H * 0.05, 0.4, 1.7); ctx.stroke();
  }

  function drawPuffer(ctx, f, t) {
    var ph = f.ph || 0;
    var R = f.L * 0.34 * (1 + Math.sin(t * 2.2 + ph) * 0.05);
    ctx.save(); ctx.translate(-R * 0.9, 0); ctx.rotate(Math.sin(t * 8 + ph) * 0.3);
    ctx.fillStyle = 'rgba(240,200,90,0.92)';
    ctx.beginPath(); ctx.moveTo(4, 0);
    ctx.quadraticCurveTo(-R * 0.5, -R * 0.6, -R * 0.62, -R * 0.36);
    ctx.quadraticCurveTo(-R * 0.42, 0, -R * 0.62, R * 0.36);
    ctx.quadraticCurveTo(-R * 0.5, R * 0.6, 4, 0);
    ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(120,85,35,0.85)'; ctx.lineWidth = 1.5;
    for (var a = 0; a < TAU; a += TAU / 20) {
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95); ctx.lineTo(Math.cos(a) * R * 1.16, Math.sin(a) * R * 1.16); ctx.stroke();
    }
    var g = ctx.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.1, 0, 0, R);
    g.addColorStop(0, '#fff7cc'); g.addColorStop(0.55, '#f2c94c'); g.addColorStop(1, '#b07f25');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,240,0.78)'; ctx.beginPath(); ctx.ellipse(R * 0.1, R * 0.62, R * 0.95, R * 0.5, 0, 0, TAU); ctx.fill();
    var r = U.rng(f.seed || 3);
    ctx.fillStyle = 'rgba(105,65,20,0.55)';
    for (var i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc((r() - 0.6) * R * 1.4, (r() - 0.85) * R * 0.9, R * (0.06 + r() * 0.06), 0, TAU); ctx.fill(); }
    ctx.restore();
    ctx.save(); ctx.translate(R * 0.05, R * 0.15); ctx.rotate(Math.sin(t * 11 + ph) * 0.5);
    ctx.fillStyle = 'rgba(250,210,100,0.9)'; ctx.beginPath(); ctx.ellipse(-R * 0.12, 0, R * 0.26, R * 0.12, 0.6, 0, TAU); ctx.fill();
    ctx.restore();
    drawEye(ctx, R * 0.45, -R * 0.22, R * 0.22);
    ctx.fillStyle = '#7a4510'; ctx.beginPath(); ctx.arc(R * 0.93, R * 0.12, R * 0.07, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-R * 0.25, -R * 0.55, R * 0.35, R * 0.14, -0.4, 0, TAU); ctx.fill();
  }

  function drawJelly(ctx, f, t) {
    var S = f.L * 0.36, ph = f.ph || 0;
    var pulse = Math.sin(t * 2.6 + ph);
    var bw = S * (1 + pulse * 0.08), bh = S * 0.85 * (1 - pulse * 0.1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var hg = ctx.createRadialGradient(0, -bh * 0.3, S * 0.2, 0, 0, S * 1.7);
    hg.addColorStop(0, 'rgba(255,120,230,0.35)'); hg.addColorStop(1, 'rgba(160,80,255,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, S * 1.7, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,175,235,0.6)'; ctx.lineWidth = 1.5;
    for (var i = 0; i < 7; i++) {
      var x0 = -bw * 0.8 + i * (bw * 1.6 / 6);
      ctx.beginPath(); ctx.moveTo(x0, 0);
      for (var k = 1; k <= 9; k++) ctx.lineTo(x0 + Math.sin(t * 3 + i + k * 0.6) * S * 0.12 * (k / 9), k * S * 0.16);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,120,205,0.75)'; ctx.lineWidth = 3.2;
    for (i = -1; i <= 1; i += 2) {
      ctx.beginPath(); ctx.moveTo(i * bw * 0.2, 0);
      for (k = 1; k <= 6; k++) ctx.lineTo(i * bw * 0.2 + Math.sin(t * 2.4 + k + i) * S * 0.15, k * S * 0.15);
      ctx.stroke();
    }
    var g = ctx.createRadialGradient(0, -bh * 0.55, S * 0.05, 0, -bh * 0.2, bw * 1.1);
    g.addColorStop(0, 'rgba(255,235,252,0.95)');
    g.addColorStop(0.5, 'rgba(255,135,222,0.78)');
    g.addColorStop(1, 'rgba(165,80,255,0.5)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-bw, 0);
    ctx.bezierCurveTo(-bw, -bh * 1.32, bw, -bh * 1.32, bw, 0);
    var sc = 6;
    for (i = 0; i < sc; i++) {
      var xa = bw - (i + 1) * (2 * bw / sc);
      ctx.quadraticCurveTo(xa + bw / sc, bh * 0.16, xa, 0);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.2;
    for (i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.ellipse((i - 1.5) * bw * 0.28, -bh * 0.35, bw * 0.1, bh * 0.16, 0, 0, TAU); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(-bw * 0.35, -bh * 0.7, bw * 0.28, bh * 0.12, -0.5, 0, TAU); ctx.fill();
  }

  function drawTurtle(ctx, f, t) {
    var L = f.L, ph = f.ph || 0;
    var sw = Math.sin(t * 2.6 + ph);
    ctx.fillStyle = '#4f9c6c';
    ctx.save(); ctx.translate(L * 0.14, L * 0.1); ctx.rotate(0.5 + sw * 0.55);
    ctx.beginPath(); ctx.ellipse(-L * 0.02, L * 0.13, L * 0.06, L * 0.17, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(-L * 0.2, L * 0.1); ctx.rotate(0.6 - sw * 0.4);
    ctx.beginPath(); ctx.ellipse(0, L * 0.06, L * 0.04, L * 0.09, 0, 0, TAU); ctx.fill(); ctx.restore();
    var hg = ctx.createLinearGradient(L * 0.3, -L * 0.1, L * 0.5, L * 0.08);
    hg.addColorStop(0, '#9fdcab'); hg.addColorStop(1, '#4f9c6c');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.ellipse(L * 0.41, -L * 0.02 + sw * 1.5, L * 0.11, L * 0.075, 0.1, 0, TAU); ctx.fill();
    drawEye(ctx, L * 0.45, -L * 0.04 + sw * 1.5, Math.max(2, L * 0.022));
    var g = ctx.createRadialGradient(-L * 0.05, -L * 0.12, L * 0.02, 0, 0, L * 0.36);
    g.addColorStop(0, '#b38b3c'); g.addColorStop(0.7, '#6d4d1a'); g.addColorStop(1, '#3e2a0b');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, L * 0.34, L * 0.21, 0, Math.PI, TAU); ctx.ellipse(0, 0, L * 0.34, L * 0.07, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(30,18,4,0.6)'; ctx.lineWidth = 1.3;
    var hex = function (cx, cy, r) {
      ctx.beginPath();
      for (var i = 0; i < 6; i++) { var a = i / 6 * TAU; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7); }
      ctx.closePath(); ctx.stroke();
    };
    hex(0, -L * 0.1, L * 0.08); hex(-L * 0.16, -L * 0.06, L * 0.07); hex(L * 0.16, -L * 0.06, L * 0.07);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.ellipse(-L * 0.05, -L * 0.15, L * 0.18, L * 0.04, -0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4f9c6c';
    ctx.save(); ctx.translate(L * 0.12, L * 0.02); ctx.rotate(-0.2 - sw * 0.6);
    ctx.beginPath(); ctx.ellipse(-L * 0.02, L * 0.12, L * 0.065, L * 0.18, 0.15, 0, TAU); ctx.fill(); ctx.restore();
  }

  /* Vẽ một con cá f: {sp, L, x, y, dir, ph, seed, tilt} */
  function draw(ctx, f, t) {
    var s = SPECIES[f.sp];
    ctx.save();
    ctx.translate(f.x, f.y);
    if (s.kind !== 'jelly') {
      ctx.scale(f.dir, 1);
      if (f.tilt) ctx.rotate(f.tilt);
    }
    if (s.kind === 'generic') drawGeneric(ctx, s, f, t);
    else if (s.kind === 'puffer') drawPuffer(ctx, f, t);
    else if (s.kind === 'jelly') drawJelly(ctx, f, t);
    else drawTurtle(ctx, f, t);
    ctx.restore();
  }

  /* Chọn loài theo độ dài từ: từ dài => cá lớn */
  function pickSpecies(len) {
    var pool;
    if (len <= 4) pool = ['clown', 'neon', 'puffer', 'koi', 'clown'];
    else if (len <= 7) pool = ['tang', 'clown', 'parrot', 'koi', 'angel', 'puffer', 'jelly', 'neon'];
    else if (len <= 10) pool = ['angel', 'parrot', 'tang', 'turtle', 'jelly', 'koi'];
    else pool = ['shark', 'turtle', 'shark', 'parrot'];
    return U.pick(pool);
  }

  root.FishArt = { SPECIES: SPECIES, draw: draw, pickSpecies: pickSpecies };
})(typeof self !== 'undefined' ? self : this);
