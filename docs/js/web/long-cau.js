/* Lồng cầu quay số: các quả bóng thật sự va nhau, lăn và xoay trong lồng kính (canvas 2D, không dùng thư viện).
 * Chỉ là hình minh họa cho kết quả đã có: số bóng rơi ra lấy từ dữ liệu, không quay số và không dự đoán gì.
 *
 *   var lc = VLLongCau.Tao(phanTu, { cham: function (so, diem) { … } });
 *   lc.Dat({ khoa: '655', max: 55, bo: [4, 7, …] });   // đổi loại vé: bóng cũ rút hết, bóng mới đổ vào; bo: các số đang nằm ngoài lồng
 *   lc.Tron(true);                                      // thổi khí trộn bóng liên tục (đang tải, đang cập nhật)
 *   lc.Quay([4, 7, …], function (i) { … }).then(…);     // trộn rồi nhả từng quả theo thứ tự; gọi lại khi quả thứ i rơi khỏi lồng
 *   lc.Nghieng(true | false)                            // lồng nghiêng theo điện thoại (iPhone hỏi quyền một lần), trả về Promise<boolean>
 *   lc.Nghi(true | false)                               // trang chứa lồng đang ẩn: ngừng tính và ngừng vẽ, giữ nguyên hình cuối
 *
 * Bóng nằm yên, lồng khuất màn hình hoặc trang ẩn thì ngừng vẽ. Máy bật "Giảm chuyển động": chỉ vẽ một hình tĩnh. */
var VLLongCau = (function () {
  'use strict';
  var PI2 = Math.PI * 2, G = 1500, H = 1 / 120, MEP = 3;
  var PHONG = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", sans-serif';
  function kep(v, a, b) { return v < a ? a : v > b ? b : v; }

  function Tao(goc, opts) {
    var box = goc, rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d'); cv.setAttribute('aria-hidden', 'true'); box.appendChild(cv);
    var W = 0, HH = 0, C = 0, R = 14, D = 1, B = [], dat = null, than = null, bong = null, so = {}, raf = 0, truoc = 0, du = 0;
    var gio = 0, gioDich = 0, gx = 0, gy = 1, yen = 0, hien = true, nghi = false, vong = [], hat = [], hang = [], ngheT = null, coTron = false, ngon = null, seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

    /* ---------------------------------------------------- hình vẽ sẵn: thân bóng, lớp bóng loáng, chữ số */
    function mau(ten, md) { return getComputedStyle(box).getPropertyValue(ten).trim() || md; }
    function to(w, h) { var c = document.createElement('canvas'); c.width = Math.ceil(w * D); c.height = Math.ceil(h * D); var x = c.getContext('2d'); x.scale(D, D); return [c, x]; }
    function veSan() {
      var s = 2 * R + 2, o = to(s, s), x = o[1], m = s / 2, g = x.createRadialGradient(m - R * .36, m - R * .42, R * .05, m, m, R);
      g.addColorStop(0, '#ff9a92'); g.addColorStop(.34, '#ee3040'); g.addColorStop(.74, '#b80f27'); g.addColorStop(1, '#5e0414');
      x.fillStyle = g; x.beginPath(); x.arc(m, m, R, 0, PI2); x.fill();
      x.save(); x.beginPath(); x.arc(m, m, R, 0, PI2); x.clip(); // ánh đèn hắt từ đáy lồng lên mép dưới quả bóng
      g = x.createRadialGradient(m, m - R * .5, R * .95, m, m - R * .5, R * 1.62);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, mau('--den', '#ff4f8b')); x.globalAlpha = .75; x.fillStyle = g; x.fillRect(0, 0, s, s); x.restore();
      than = o[0];
      o = to(s, s); x = o[1]; // lớp bóng loáng nằm trên chữ số
      g = x.createRadialGradient(m - R * .4, m - R * .5, 0, m - R * .4, m - R * .5, R * .62);
      g.addColorStop(0, 'rgba(255,255,255,.62)'); g.addColorStop(.45, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(m, m, R, 0, PI2); x.fill();
      x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(m - R * .42, m - R * .56, R * .17, R * .1, -.6, 0, PI2); x.fill();
      bong = o[0]; so = {};
    }
    function chu(n) {
      if (so[n]) return so[n];
      var w = R * 1.6, h = R * 1.3, o = to(w, h), x = o[1];
      x.font = '800 ' + (R * 1.08).toFixed(1) + 'px ' + PHONG; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      var t = (n < 10 ? '0' : '') + n, m = x.measureText(t), cao = m.actualBoundingBoxAscent || R * .76;
      x.fillStyle = 'rgba(70,0,14,.55)'; x.fillText(t, w / 2, h / 2 + cao / 2 + .9);
      x.fillStyle = '#fff'; x.fillText(t, w / 2, h / 2 + cao / 2);
      return (so[n] = { c: o[0], w: w, h: h });
    }

    /* ---------------------------------------------------- bóng */
    function qua(n, x, y) { // ex, ey, ez: ba trục của quả bóng trong hệ màn hình; ez là hướng mặt có in số
      var a = (rnd() - .5) * .7;
      return { n: n, x: x, y: y, ox: x, oy: y, vx: 0, vy: 0, w: 0, vao: false, ra: null, ex: [Math.cos(a), Math.sin(a), 0], ey: [-Math.sin(a), Math.cos(a), 0], ez: [0, 0, 1] };
    }
    function banKinh(soBong) { var S = W * HH - (4 - Math.PI) * C * C; return kep(Math.sqrt(S * .5 / (Math.PI * Math.max(20, soBong))), 9, 19); }
    function xoay(b, sx, sy, a) { // lăn theo quãng đường (sx, sy) và tự quay góc a trên mặt phẳng màn hình
      var cx = Math.cos(sx / R), dx = Math.sin(sx / R), cy = Math.cos(sy / R), dy = Math.sin(sy / R), ca = Math.cos(a), sa = Math.sin(a);
      [b.ex, b.ey, b.ez].forEach(function (v) {
        var x = v[0] * cx + v[2] * dx, z = -v[0] * dx + v[2] * cx, y = v[1] * cy + z * dy; z = -v[1] * dy + z * cy;
        v[0] = x * ca - y * sa; v[1] = x * sa + y * ca; v[2] = z;
      });
    }
    function chuan(b) { // giữ ba trục vuông góc, dài bằng 1 sau nhiều lần xoay
      var e = b.ez, x = b.ex, l = Math.hypot(e[0], e[1], e[2]) || 1, k, d; for (k = 0; k < 3; k++) e[k] /= l;
      d = x[0] * e[0] + x[1] * e[1] + x[2] * e[2]; for (k = 0; k < 3; k++) x[k] -= d * e[k];
      l = Math.hypot(x[0], x[1], x[2]) || 1; for (k = 0; k < 3; k++) x[k] /= l;
      b.ey = [e[1] * x[2] - e[2] * x[1], e[2] * x[0] - e[0] * x[2], e[0] * x[1] - e[1] * x[0]];
    }

    function buoc() { // một bước vật lý 1/120 giây: bóng rời nhau ra khỏi chỗ chồng lấn, vận tốc suy từ quãng đường thật đã đi
      var n = B.length, i, j, k, b, c, dx, dy, d, q, lim = C - MEP - R, x1 = C, x2 = W - C, ym = HH / 2, cham = [];
      gio += (gioDich - gio) * .05;
      for (i = 0; i < n; i++) {
        b = B[i]; if (b.ra) continue;
        b.vx += gx * G * H; b.vy += gy * G * H;
        if (gio > .02) { // luồng khí thổi từ giữa đáy lên, hai bên rơi xuống
          var lx = (b.x - W / 2) / (W * .17), luc = Math.exp(-lx * lx) * (.35 + .65 * b.y / HH);
          b.vy -= luc * gio * 6400 * H; b.vx += ((rnd() - .5) * 5200 + (b.y < HH * .4 ? (b.x > W / 2 ? 1 : -1) * 1500 : (W / 2 - b.x) * 9)) * gio * H;
        }
        b.vx *= .9988; b.vy *= .9988; b.w *= .995;
        d = Math.hypot(b.vx, b.vy); if (d > 1300) { b.vx *= 1300 / d; b.vy *= 1300 / d; }
        b.ox = b.x; b.oy = b.y; b.x += b.vx * H; b.y += b.vy * H;
      }
      for (k = 0; k < 3; k++) {
        for (i = 0; i < n; i++) {
          b = B[i]; if (b.ra) continue;
          for (j = i + 1; j < n; j++) {
            c = B[j]; if (c.ra) continue;
            dx = c.x - b.x; if (dx > 2 * R || dx < -2 * R) continue;
            dy = c.y - b.y; d = dx * dx + dy * dy; if (d >= 4 * R * R) continue;
            d = Math.sqrt(d); if (d < .01) { dx = .01; dy = .01; d = .0141; }
            dx /= d; dy /= d; q = (2 * R - d) * .5; b.x -= dx * q; b.y -= dy * q; c.x += dx * q; c.y += dy * q;
            if (!k) cham.push(b, c, dx, dy);
          }
        }
        for (i = 0; i < n; i++) {
          b = B[i]; if (b.ra) continue;
          var sx = kep(b.x, x1, x2); dx = b.x - sx; dy = b.y - ym; d = Math.hypot(dx, dy);
          if (b.vao) { if (d <= lim || b.y > ym) b.vao = false; else { b.x = kep(b.x, R + MEP + 8, W - R - MEP - 8); continue; } } // đang rơi qua miệng lồng
          if (d > lim) { dx /= d; dy /= d; b.x = sx + dx * lim; b.y = ym + dy * lim; if (!k) cham.push(b, null, dx, dy); }
        }
      }
      for (i = 0; i < n; i++) { b = B[i]; if (b.ra) continue; b.tx = b.vx; b.ty = b.vy; b.vx = (b.x - b.ox) / H; b.vy = (b.y - b.oy) / H; }
      for (i = 0; i < cham.length; i += 4) { // nảy và ma sát tại chỗ chạm (ma sát làm bóng tự quay)
        b = cham[i]; c = cham[i + 1]; dx = cham[i + 2]; dy = cham[i + 3];
        var v0 = (b.tx - (c ? c.tx : 0)) * dx + (b.ty - (c ? c.ty : 0)) * dy, vt;
        if (v0 > 90) { q = v0 * (c ? .3 : .42) * (c ? .5 : 1); b.vx -= dx * q; b.vy -= dy * q; if (c) { c.vx += dx * q; c.vy += dy * q; } }
        vt = (b.vx - (c ? c.vx : 0)) * -dy + (b.vy - (c ? c.vy : 0)) * dx + R * (b.w + (c ? c.w : 0));
        q = vt * (c ? .0714 : .1428);
        b.vx += dy * q; b.vy -= dx * q; b.w -= 2.5 * q / R; if (c) { c.vx -= dy * q; c.vy += dx * q; c.w -= 2.5 * q / R; }
      }
      var nhanh = 0;
      for (i = 0; i < n; i++) {
        b = B[i]; if (b.ra) continue;
        d = Math.hypot(b.vx, b.vy); if (d < 14) { b.vx *= .9; b.vy *= .9; b.w *= .9; }
        if (d > nhanh) nhanh = d;
        xoay(b, b.vx * H * .8, b.vy * H * .8, b.w * H);
        if (d < 70 && gio < .05) { // sắp dừng: mặt in số quay dần về phía người xem
          var mat = b.ez[2] >= 0 ? 1 : -1, f = .035; xoay(b, -mat * b.ez[0] * f * R, -mat * b.ez[1] * f * R, 0);
          var phi = Math.atan2(mat * b.ex[1], mat * b.ex[0]), lech = Math.abs(phi) - .3; if (lech > 0) xoay(b, 0, 0, -(phi > 0 ? 1 : -1) * lech * f);
        }
      }
      return nhanh;
    }

    /* ---------------------------------------------------- vẽ */
    function veQua(b, x, y, a) {
      var s = 2 * R + 2, k = R * .7, t, m; // .7: mép chữ số luôn nằm trong lòng quả bóng dù xoay góc nào
      ctx.setTransform(D, 0, 0, D, 0, 0); if (a != null) ctx.globalAlpha = a;
      ctx.drawImage(than, x - s / 2, y - s / 2, s, s);
      t = chu(b.n);
      for (m = 1; m >= -1; m -= 2) { // số in ở hai mặt đối nhau, mặt nào hướng về người xem thì thấy mặt đó
        var ez = b.ez, z = ez[2] * m; if (z < .12) continue;
        ctx.globalAlpha = (a == null ? 1 : a) * Math.min(1, (z - .1) * 3.4);
        ctx.setTransform(D * b.ex[0] * m, D * b.ex[1] * m, D * b.ey[0], D * b.ey[1], D * (x + ez[0] * m * k), D * (y + ez[1] * m * k));
        ctx.drawImage(t.c, -t.w / 2, -t.h / 2, t.w, t.h);
      }
      ctx.globalAlpha = a == null ? 1 : a; ctx.setTransform(D, 0, 0, D, 0, 0); ctx.drawImage(bong, x - s / 2, y - s / 2, s, s); ctx.globalAlpha = 1;
    }
    function ve(now) {
      ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, HH);
      var i, b, t;
      if (gio > .05) { // vệt khí
        while (hat.length < 16) hat.push({ x: W / 2 + (rnd() - .5) * W * .2, y: HH + rnd() * 60, v: 420 + rnd() * 420 });
      }
      ctx.lineCap = 'round'; ctx.lineWidth = 1.4;
      hat = hat.filter(function (h) { h.y -= h.v / 60; ctx.strokeStyle = 'rgba(255,255,255,' + (.22 * Math.max(gio, .15) * kep(h.y / 60, 0, 1)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.x, h.y + 13); ctx.stroke(); if (h.y < 0 && gio > .05) { h.y = HH + rnd() * 30; h.x = W / 2 + (rnd() - .5) * W * .2; } return h.y > -14; });
      for (i = 0; i < B.length; i++) if (!B[i].ra) veQua(B[i], B[i].x, B[i].y);
      for (i = 0; i < B.length; i++) { // quả đang được nhả: đi trước các quả khác, tới cửa đáy rồi rơi khuất
        b = B[i]; if (!b.ra) continue;
        t = (now - b.ra.t) / 340; if (t < 0) { veQua(b, b.x, b.y); continue; }
        var e = Math.min(1, t / .62), u = 1 - Math.pow(1 - e, 3), x = b.ra.x + (W / 2 - b.ra.x) * u, y = b.ra.y + (HH - MEP - R - b.ra.y) * u; if (t > .62) y += Math.pow((t - .62) / .38, 2) * (2 * R + 14);
        xoay(b, (x - b.x), (y - b.y), 0); b.x = x; b.y = y;
        ctx.setTransform(D, 0, 0, D, 0, 0); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R + 2.5, 0, PI2); ctx.stroke();
        veQua(b, x, y);
      }
      vong = vong.filter(function (v) { t = (now - v.t) / 460; if (t >= 1) return false; ctx.setTransform(D, 0, 0, D, 0, 0); ctx.strokeStyle = 'rgba(255,255,255,' + (.55 * (1 - t)).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(v.x, v.y, v.r + t * 34, 0, PI2); ctx.stroke(); return true; });
    }
    function khung(now) {
      raf = 0;
      if (!box.isConnected || !hien || nghi || document.hidden) return;
      du += Math.min(.05, (now - truoc) / 1000); truoc = now;
      var nhanh = 0, dem = 0;
      while (du >= H && dem < 5) { nhanh = Math.max(nhanh, buoc()); du -= H; dem++; }
      if (dem === 5) du = 0; // máy không kịp thì bỏ bớt, không dồn việc
      var i, b, ra = false;
      for (i = B.length - 1; i >= 0; i--) {
        b = B[i]; if (now % 9 < 1) chuan(b);
        if (b.ra) { ra = true; if (now - b.ra.t >= 340) { B.splice(i, 1); b.ra.xong(); } } else if (b.y > HH + 3 * R) B.splice(i, 1);
      }
      ve(now);
      yen = nhanh < 9 && gioDich === 0 && gio < .02 && !ra && !vong.length && !ngon ? yen + 1 : 0;
      if (yen < 40 && !(ngheT && yen > 400)) raf = requestAnimationFrame(khung); else { B.forEach(chuan); ve(now); }
    }
    function thuc() { yen = 0; if (rm || raf || !hien || nghi || document.hidden || !dat) return; truoc = performance.now(); du = 0; raf = requestAnimationFrame(khung); }
    function tinh() { // hình tĩnh: chạy vật lý một mạch rồi vẽ một lần
      if (!dat || !W) return; for (var i = 0; i < 420; i++) buoc(); B.forEach(chuan); ve(0);
    }

    /* ---------------------------------------------------- thao tác */
    function kichThuoc() {
      var w = box.clientWidth, h = box.clientHeight; if (!w || !h) return false;
      var d = Math.min(3, window.devicePixelRatio || 1); if (w === W && h === HH && d === D) return true;
      var tl = W ? w / W : 1; W = w; HH = h; C = h / 2; D = d;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px';
      if (dat) { R = banKinh(dat.max - dat.bo.length); veSan(); B.forEach(function (b) { b.x *= tl; b.y = Math.min(b.y, h - R); }); }
      return true;
    }
    function doVao(ds) { // đổ bóng vào từ miệng lồng
      ds.forEach(function (n, i) {
        var hangK = Math.floor(i / 9), b = qua(n, W * .5 + ((i % 9) - 4) * (2 * R + 3) + (rnd() - .5) * 6, -R - 6 - hangK * (2 * R + 7));
        b.vao = true; b.vy = 260 + rnd() * 120; b.vx = (rnd() - .5) * 120; b.w = (rnd() - .5) * 10; xoay(b, rnd() * 40, rnd() * 40, rnd() * 6); B.push(b);
      });
    }
    function Dat(o) {
      if (!kichThuoc()) { dat = o; return; }
      var moi = !dat || dat.khoa !== o.khoa || !B.length, bo = o.bo || [], i;
      if (moi) {
        var cu = B; hang = []; B = [];
        dat = { khoa: o.khoa, max: o.max, bo: bo }; R = banKinh(o.max - bo.length); veSan();
        var ds = []; for (i = 1; i <= o.max; i++) if (bo.indexOf(i) < 0) ds.push(i);
        for (i = ds.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = ds[i]; ds[i] = ds[j]; ds[j] = t; }
        if (rm) { ds.forEach(function (n, k) { var a = Math.floor(W / (2 * R + 2)) - 4; B.push(qua(n, C + (k % a) * (2 * R + 2), HH / 2 - Math.floor(k / a) * 2)); }); tinh(); return; }
        doVao(ds);
        if (nghi) { ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, HH); } // lồng trống, lúc trang mở ra bóng mới đổ vào
        if (cu.length) box.classList.add('doi'), setTimeout(function () { box.classList.remove('doi'); }, 420);
      } else {
        dat.bo = bo;
        B = B.filter(function (b) { return bo.indexOf(b.n) < 0 || b.ra; });
        var co = B.map(function (b) { return b.n; }), them = []; for (i = 1; i <= o.max; i++) if (bo.indexOf(i) < 0 && co.indexOf(i) < 0) them.push(i);
        if (rm) { them.forEach(function (n) { B.push(qua(n, W * (.3 + .4 * rnd()), C)); }); tinh(); return; }
        doVao(them);
      }
      thuc();
    }
    function Tron(on) { coTron = !!on; gioDich = coTron ? 1 : 0; box.classList.toggle('tron', coTron); if (!rm) thuc(); }
    function Quay(ds, phat) {
      var xong, p = new Promise(function (ok) { xong = ok; }), luot = {}; hang = [luot];
      if (rm || !W || document.hidden) { Dat({ khoa: dat.khoa, max: dat.max, bo: ds }); ds.forEach(function (n, i) { phat(i, true); }); xong(); return p; }
      gioDich = 1; box.classList.add('tron'); thuc();
      var i = 0, dang = function () { return hang[0] === luot && box.isConnected; };
      var nha = function () {
        if (!dang()) return;
        if (i >= ds.length) { gioDich = coTron ? 1 : 0; box.classList.toggle('tron', coTron); dat.bo = ds; thuc(); return; }
        var n = ds[i], k = i++, b = B.filter(function (q) { return q.n === n && !q.ra; })[0];
        var roi = function () { if (!dang()) return; phat(k); if (k === ds.length - 1) xong(); };
        if (b) { b.vao = false; b.ra = { t: performance.now(), x: b.x, y: Math.max(R, b.y), xong: roi }; b.y = Math.max(R, b.y); } else roi();
        if (!raf) thuc();
        setTimeout(nha, 165);
      };
      setTimeout(nha, 620);
      // chuyển mục giữa chừng thì lồng ngừng vẽ: vẫn phải trả kết quả đủ
      setTimeout(function () { if (dang() && (!hien || nghi || document.hidden)) { ds.forEach(function (n, j) { phat(j, true); }); xong(); } }, 620 + 165 * ds.length + 500);
      return p;
    }
    function BoQua() { hang = []; gioDich = 0; coTron = false; box.classList.remove('tron'); }

    function toa(e) { var r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function thoi(x, y, m) { B.forEach(function (b) { var dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1, f = Math.exp(-d / 90) * m; b.vx += dx / d * f * (.7 + rnd() * .6); b.vy += (dy / d * .5 - .8) * f; b.w += (rnd() - .5) * 12; }); }
    var nhan = null, daCham = null; // daCham: quả vừa chạm, mở hồ sơ ở sự kiện click để cú click không rơi vào bảng vừa mở ra
    box.addEventListener('click', function () { var d = daCham; daCham = null; if (d && opts.cham) opts.cham(d.n, { x: d.x, y: d.y, r: R }); });
    box.addEventListener('pointerdown', function (e) { var p = toa(e); daCham = null; nhan = { x: p.x, y: p.y, t: performance.now(), di: 0 }; ngon = { x: p.x, y: p.y, vx: 0, vy: 0, t: nhan.t }; });
    box.addEventListener('pointermove', function (e) {
      if (!nhan) return;
      var p = toa(e), t = performance.now(), dt = Math.max(.004, (t - ngon.t) / 1000), vx = kep((p.x - ngon.x) / dt, -900, 900), vy = kep((p.y - ngon.y) / dt, -900, 900);
      nhan.di = Math.max(nhan.di, Math.hypot(p.x - nhan.x, p.y - nhan.y)); ngon = { x: p.x, y: p.y, t: t };
      if (rm || nhan.di < 8) return;
      B.forEach(function (b) { if (b.ra) return; var dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy), v = 30 + R; if (d < v) { var k = 1 - d / v; b.vx += (vx - b.vx) * k * .6; b.vy += (vy - b.vy) * k * .6; b.x += dx / (d || 1) * k * 5; b.y += dy / (d || 1) * k * 5; } });
      thuc();
    });
    function nhac() { nhan = null; ngon = null; }
    box.addEventListener('pointercancel', nhac); box.addEventListener('pointerleave', nhac);
    box.addEventListener('pointerup', function (e) {
      if (!nhan) return; var q = nhan, p = toa(e), gan = null, dm = R + 7; nhac();
      if (q.di > 9 || performance.now() - q.t > 500) return;
      B.forEach(function (b) { var d = Math.hypot(b.x - p.x, b.y - p.y); if (d < dm && !b.ra) { dm = d; gan = b; } });
      vong.push({ x: gan ? gan.x : p.x, y: gan ? gan.y : p.y, r: gan ? R : 4, t: performance.now() });
      if (gan) { var r = box.getBoundingClientRect(); if (!rm) { gan.vy -= 420; gan.vx += (rnd() - .5) * 160; } daCham = { n: gan.n, x: r.left + gan.x, y: r.top + gan.y }; } else if (!rm) thoi(p.x, p.y, 760);
      thuc();
    });

    // Lồng nghiêng theo điện thoại. iPhone báo gia tốc ngược chiều so với Android nên phải đổi dấu.
    function Nghieng(on) {
      if (!on) { if (ngheT) window.removeEventListener('devicemotion', ngheT); ngheT = null; gx = 0; gy = 1; thuc(); return Promise.resolve(false); }
      var DM = window.DeviceMotionEvent; if (!DM || rm) return Promise.resolve(false);
      var ios = typeof DM.requestPermission === 'function';
      return (ios ? DM.requestPermission() : Promise.resolve('granted')).then(function (kq) {
        if (kq !== 'granted') return false;
        ngheT = function (e) {
          var a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
          var dau = ios ? 1 : -1, x = kep(dau * a.x / 9.8, -1.6, 1.6), y = kep(-dau * a.y / 9.8, -1.6, 1.6);
          var goc = (screen.orientation && screen.orientation.angle) || window.orientation || 0; if (goc === 90) { var t = x; x = y; y = -t; } else if (goc === -90 || goc === 270) { t = x; x = -y; y = t; }
          if (Math.abs(x - gx) + Math.abs(y - gy) > .05) thuc();
          gx += (x - gx) * .35; gy += (y - gy) * .35;
        };
        window.addEventListener('devicemotion', ngheT); return true;
      }, function () { return false; });
    }

    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { hien = es[es.length - 1].isIntersecting; if (hien) thuc(); }).observe(box);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) thuc(); });
    if (window.ResizeObserver) new ResizeObserver(function () { var cu = W; if (!kichThuoc()) return; if (dat && !B.length) { var o = dat; dat = null; Dat(o); } else if (cu !== W) { if (rm) tinh(); else thuc(); } }).observe(box);
    return {
      Dat: Dat, Quay: Quay, Tron: Tron, BoQua: BoQua, Nghieng: Nghieng, Nghi: function (on) { nghi = !!on; if (!on) thuc(); },
      CoTheNghieng: !rm && !!window.DeviceMotionEvent && window.matchMedia('(pointer: coarse)').matches,
      DoiMau: function () { if (dat && W) { veSan(); if (rm) ve(0); else thuc(); } },
      Vi: function (n) { var b = B.filter(function (q) { return q.n === n; })[0], r = box.getBoundingClientRect(); return b ? { x: r.left + b.x, y: r.top + b.y, r: R } : null; },
      So: function () { return B.map(function (b) { return b.n; }).sort(function (a, b) { return a - b; }); }
    };
  }
  return { Tao: Tao };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = VLLongCau;
