/* Gộp tự động bởi mobile/build.js từ mobile/src/ThanhPhan - không sửa tay. */
// Chuyển từ Lucian UX/UI Prompt #095 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#095
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Biểu đồ cột "thực tế" kèm vạch "lý thuyết", vuốt để đọc từng cột.
 *   CMS.BieuDoCot.Tao(el, { muc: [{ nhan: '3', day: '3 số nhỏ', tt: 412, lt: 400.2 }, …], donVi: 'kỳ', tong: 'Tổng cộng', tieuDe: 'Số nhỏ mỗi kỳ' });
 * nhan: chữ dưới cột; day: tên đầy đủ; tt: số thực tế; lt: số lý thuyết.
 */
CMS.BieuDoCot = {
  Tao: function (goc, opts) {
    var root = $(goc)[0], D = opts.muc, n = D.length;
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var so = function (v, d) { return Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
    root.classList.add('bdc');
    root.innerHTML = '<div class="bdc-h"><div><small class="bdc-lab"></small><div class="bdc-v"><b>0</b><i></i></div></div><span class="bdc-dl"></span></div>' +
      '<div class="bdc-ch"><div class="bdc-grid" aria-hidden="true"></div><div class="bdc-bars" role="group"></div><div class="bdc-tip" aria-hidden="true"><span></span><small></small></div></div>';
    var q = function (s) { return root.querySelector(s); };
    var lab = q('.bdc-lab'), big = q('.bdc-v b'), dl = q('.bdc-dl'), grid = q('.bdc-grid'), bars = q('.bdc-bars'), tip = q('.bdc-tip'), ch = q('.bdc-ch');
    q('.bdc-v i').textContent = opts.donVi || '';
    bars.setAttribute('aria-label', opts.tieuDe || 'Biểu đồ');
    var moiNhan = Math.ceil(n / Math.max(2, Math.floor((bars.clientWidth || 280) / (opts.rongNhan || 26))));
    var B = D.map(function (m, j) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'bdc-b'; b.tabIndex = j === n - 1 ? 0 : -1;
      b.innerHTML = '<i></i><u></u><em></em>';
      b.querySelector('em').textContent = j % moiNhan === 0 ? m.nhan : '';
      b.setAttribute('aria-label', (m.day || m.nhan) + ': ' + so(m.tt) + ' ' + (opts.donVi || '') + ', lý thuyết ' + so(m.lt, 1));
      b.style.setProperty('--d', j); b.style.setProperty('--pad', n > 8 ? '2.5px' : '5px');
      bars.appendChild(b); return b;
    });
    var act = -1, pin = -1, shown = 0, tw = 0;
    function nice(m) { var p = Math.pow(10, Math.floor(Math.log10(m / 3 || 1))), s = [1, 2, 2.5, 5, 10].map(function (k) { return k * p; }).filter(function (k) { return k * 3 >= m; })[0]; return Math.max(3, s * 3); }
    var max = nice(Math.max.apply(null, D.map(function (m) { return Math.max(m.tt, m.lt); })));
    [0, 1, 2, 3].forEach(function (k) { var g = document.createElement('div'); g.className = 'bdc-gl'; g.style.bottom = (k / 3 * 100).toFixed(3) + '%'; g.innerHTML = '<span></span>'; g.firstChild.textContent = so(max * k / 3); grid.appendChild(g); });
    var sum = D.reduce(function (a, m) { return a + m.tt; }, 0);
    function roll(to) {
      cancelAnimationFrame(tw);
      var from = shown, t0 = performance.now(), dur = rm ? 1 : 420;
      (function f(now) {
        if (!root.isConnected) return;
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        shown = from + (to - from) * e; big.textContent = so(shown);
        if (k < 1) tw = requestAnimationFrame(f);
      })(t0);
    }
    function lech(m) { if (!m.lt) return ''; var r = (m.tt - m.lt) / m.lt, a = Math.abs(r) * 100; return a < 0.5 ? 'bằng lý thuyết' : (r > 0 ? 'hơn' : 'kém') + ' lý thuyết ' + so(a, a < 10 ? 1 : 0) + '%'; }
    function header() {
      var idx = act >= 0 ? act : pin;
      if (idx >= 0) { lab.textContent = D[idx].day || D[idx].nhan; roll(D[idx].tt); dl.textContent = lech(D[idx]); }
      else { lab.textContent = opts.tong || 'Tổng cộng'; roll(opts.giaTri != null ? opts.giaTri : sum); dl.textContent = opts.goiY || 'Vuốt trên cột để đọc'; }
    }
    function show(j) {
      act = j;
      B.forEach(function (b, k) { b.classList.toggle('on', k === j || (j < 0 && k === pin)); });
      var idx = j >= 0 ? j : pin;
      root.classList.toggle('has', idx >= 0);
      if (idx >= 0) {
        var b = B[idx];
        tip.firstChild.textContent = so(D[idx].tt);
        tip.querySelector('small').textContent = 'lý thuyết ' + so(D[idx].lt, 1);
        var cw = ch.clientWidth, tw2 = tip.offsetWidth, cx = b.offsetLeft + b.offsetWidth / 2;
        var hh = Math.max(D[idx].tt, D[idx].lt) / max * (ch.clientHeight - 26);
        tip.style.setProperty('--tx', Math.max(0, Math.min(cw - tw2, cx - tw2 / 2)).toFixed(1) + 'px');
        tip.style.setProperty('--ty', Math.max(-6, ch.clientHeight - 26 - hh - 36).toFixed(1) + 'px');
      }
      header();
    }
    function idxAt(x) { var best = 0; for (var j = 0; j < n; j++) { var r = B[j].getBoundingClientRect(); if (x >= r.left) best = j; } return best; }
    var cham = false;
    bars.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || cham) show(idxAt(e.clientX)); });
    bars.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { cham = true; try { bars.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } show(idxAt(e.clientX)); } });
    var tha = function () { cham = false; show(-1); };
    bars.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'mouse') return;
      var j = idxAt(e.clientX); pin = pin === j ? -1 : j; // chạm: ghim hoặc bỏ ghim cột
      B.forEach(function (x, k) { x.classList.toggle('pin', k === pin); });
      tha();
    });
    bars.addEventListener('pointercancel', tha);
    bars.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') show(-1); });
    bars.addEventListener('click', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var b = e.target.closest('.bdc-b'); if (!b) return;
      var j = B.indexOf(b); pin = pin === j ? -1 : j;
      B.forEach(function (x, k) { x.classList.toggle('pin', k === pin); });
      show(j);
    });
    bars.addEventListener('keydown', function (e) {
      var j = B.indexOf(document.activeElement);
      var to = e.key === 'ArrowRight' ? j + 1 : e.key === 'ArrowLeft' ? j - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
      if (to === null) return;
      e.preventDefault(); to = Math.max(0, Math.min(n - 1, to));
      B.forEach(function (b, k) { b.tabIndex = k === to ? 0 : -1; });
      B[to].focus(); show(to);
    });
    bars.addEventListener('focusin', function (e) { var j = B.indexOf(e.target); if (j >= 0 && e.target.matches(':focus-visible')) show(j); });
    bars.addEventListener('focusout', function (e) { if (!bars.contains(e.relatedTarget)) show(-1); });
    function moc() { B.forEach(function (b, j) { b.style.setProperty('--h', (D[j].tt / max).toFixed(3)); b.style.setProperty('--t', (D[j].lt / max).toFixed(3)); b.style.setProperty('--to', 1); }); }
    header();
    requestAnimationFrame(function () { requestAnimationFrame(moc); }); // cột mọc từ 0, lần lượt từng cột
  }
};

// Chuyển từ Lucian UX/UI Prompt #096 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#096
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Biểu đồ đường kéo để đọc từng điểm.
 *   var bd = CMS.BieuDoDuong.Tao(el, {
 *     tieuDe: 'Một vé nhận lại', khoang: [{ ten: 'Tất cả', diem: [{ y: 0.52, … }, …] }, …],   // mỗi khoảng là một nút bấm
 *     moc: 1, vung: true,                                   // vạch mốc ngang; vung: mỗi điểm có lo, hi thì tô dải nền
 *     truc: function (y) { return '…'; },                   // chữ trên trục số
 *     doc: function (d, cuoi) { return { nhan, gia, dam, phu, the, mau }; }   // chữ hiện khi chỉ vào điểm d; mau: '' | 'up' | 'dn'
 *   });
 *   bd.Dat([{ ten, diem }, …]);                             // đổi dữ liệu: đường biến dạng sang hình mới
 * Điểm có danhDau: true được đánh chấm vàng.
 */
CMS.BieuDoDuong = {
  Dem: 0,
  Tao: function (goc, opts) {
    var root = $(goc)[0], uid = 'bdd' + (++CMS.BieuDoDuong.Dem), rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.add('bdd');
    root.innerHTML = '<div class="bdd-h"><small></small><b class="bdd-p"></b><div class="bdd-d"><b></b><span></span></div></div>' +
      '<div class="bdd-ch" tabindex="0" role="slider" aria-valuemin="0"><svg aria-hidden="true"><defs><linearGradient class="bdd-gd" id="' + uid + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity=".3"/><stop offset="1" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="' + uid + 'c"><rect x="0" y="-20" height="300" width="400"/></clipPath></defs><g class="bdd-ax"></g><path class="bdd-band"/><line class="bdd-ref" x1="0"/><path class="bdd-base"/>' +
      '<g clip-path="url(#' + uid + 'c)"><path class="bdd-area" fill="url(#' + uid + 'g)"/><path class="bdd-line"/></g><g class="bdd-evs"></g><line class="bdd-cur" y1="0"/><circle class="bdd-ring" r="4.5"/><circle class="bdd-dot" r="5"/></svg><span class="bdd-tag"></span></div>' +
      '<div class="bdd-rg" role="group" aria-label="Khoảng hiển thị"></div>';
    var q = function (s) { return root.querySelector(s); };
    var lab = q('.bdd-h small'), price = q('.bdd-p'), dB = q('.bdd-d b'), dS = q('.bdd-d span'), ch = q('.bdd-ch'), svg = q('svg'), tag = q('.bdd-tag');
    var base = q('.bdd-base'), line = q('.bdd-line'), area = q('.bdd-area'), band = q('.bdd-band'), ref = q('.bdd-ref'), cur = q('.bdd-cur'), dot = q('.bdd-dot'), ring = q('.bdd-ring'), evs = q('.bdd-evs'), ax = q('.bdd-ax');
    var rect = q('clipPath rect'), rg = q('.bdd-rg'), btns = [];
    var MAU = 160, PT = 30, PB = 10, PR = 50, W = 311, H = 210, K = opts.khoang, k = opts.chon || 0;
    var P = [], Y0 = 0, Y1 = 1, at = 0, scrub = false, tw = 0, back = 0, hien = null; // hien: tung độ (px) của MAU điểm đều nhau đang vẽ
    ch.setAttribute('aria-label', opts.tieuDe || 'Biểu đồ');

    function thang() { // khoảng giá trị của trục, làm tròn đẹp
      var ys = [], mn, mx;
      P.forEach(function (d) { ys.push(d.y); if (opts.vung && d.hi != null) ys.push(d.lo, d.hi); });
      if (opts.moc != null) ys.push(opts.moc);
      mn = Math.min.apply(null, ys); mx = Math.max.apply(null, ys);
      if (opts.tuKhong) mn = Math.min(0, mn);
      if (mx <= mn) mx = mn + 1;
      var raw = (mx - mn) / 3, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p, b = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
      Y0 = Math.floor(mn / b) * b; Y1 = Math.ceil(mx / b) * b;
      var s = '';
      for (var v = Y0; v <= Y1 + b / 2; v += b) s += '<line class="bdd-gl" x1="0" x2="' + (W - PR + 6) + '" y1="' + py(v).toFixed(1) + '" y2="' + py(v).toFixed(1) + '"/><text class="bdd-tx" x="' + W + '" y="' + (py(v) + 3.5).toFixed(1) + '" text-anchor="end">' + opts.truc(Math.abs(v) < b / 1e6 ? 0 : v) + '</text>';
      ax.innerHTML = s;
    }
    function py(v) { return PT + (1 - (v - Y0) / (Y1 - Y0)) * (H - PT - PB); }
    function X(i) { return P.length < 2 ? 0 : i / (P.length - 1) * (W - PR); }
    function deu(f) { // lấy MAU điểm cách đều để biến dạng giữa hai đường có số điểm khác nhau
      var n = P.length, out = [];
      for (var j = 0; j < MAU; j++) { var t = j / (MAU - 1) * (n - 1), a = Math.floor(t), b = Math.min(n - 1, a + 1); out.push(f(P[a]) + (f(P[b]) - f(P[a])) * (t - a)); }
      return out;
    }
    function duongDeu(y) { return y.map(function (v, j) { return (j ? 'L' : 'M') + (j / (MAU - 1) * (W - PR)).toFixed(1) + ' ' + v.toFixed(1); }).join(''); }
    function ve(d) { base.setAttribute('d', d); line.setAttribute('d', d); area.setAttribute('d', d + 'L' + (W - PR) + ' ' + H + 'L0 ' + H + 'Z'); }
    function veDung() { ve(P.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + py(p.y).toFixed(1); }).join('')); }
    function vePhu() {
      if (opts.moc != null) { ref.setAttribute('x2', W - PR); ref.setAttribute('y1', py(opts.moc)); ref.setAttribute('y2', py(opts.moc)); }
      band.setAttribute('d', opts.vung ? P.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + py(p.hi).toFixed(1); }).join('') + P.slice().reverse().map(function (p, i) { return 'L' + X(P.length - 1 - i).toFixed(1) + ' ' + py(p.lo).toFixed(1); }).join('') + 'Z' : '');
      evs.innerHTML = P.map(function (p, i) { return p.danhDau ? '<circle class="bdd-ev" r="3.2" cx="' + X(i).toFixed(1) + '" cy="' + py(p.y).toFixed(1) + '"/>' : ''; }).join('');
    }
    function place(i, yPx) {
      at = Math.max(0, Math.min(P.length - 1, i));
      var d = P[Math.round(at)], x = X(at), y = yPx != null ? yPx : py(d.y), o = opts.doc(d, !scrub);
      rect.setAttribute('width', Math.max(0, x).toFixed(1));
      cur.setAttribute('x1', x); cur.setAttribute('x2', x); cur.setAttribute('y2', H);
      dot.setAttribute('cx', x); dot.setAttribute('cy', y); ring.setAttribute('cx', x); ring.setAttribute('cy', y);
      root.setAttribute('data-m', o.mau || '');
      lab.textContent = o.nhan || ''; price.textContent = o.gia || ''; dB.textContent = o.dam || ''; dS.textContent = o.phu || ''; tag.textContent = o.the || '';
      var tw2 = tag.offsetWidth;
      tag.style.setProperty('--tx', Math.max(0, Math.min(W - tw2, x - tw2 / 2)).toFixed(1) + 'px');
      ch.setAttribute('aria-valuemax', P.length - 1); ch.setAttribute('aria-valuenow', Math.round(at)); ch.setAttribute('aria-valuetext', (o.nhan || '') + ' ' + (o.gia || ''));
    }
    function kichThuoc() { W = Math.max(240, ch.clientWidth || 311); H = ch.clientHeight || 210; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); }
    function morph() {
      cancelAnimationFrame(tw); cancelAnimationFrame(back); scrub = false; root.classList.remove('scrub');
      P = K[k].diem; kichThuoc(); thang(); vePhu();
      var to = deu(function (p) { return py(p.y); }), from = hien || to.map(function () { return H - PB; }), t0 = performance.now(), dur = rm ? 1 : 650;
      band.style.transition = 'none'; band.style.opacity = 0;
      (function f(now) {
        if (!root.isConnected) return;
        var t = Math.min(1, (now - t0) / dur), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        hien = from.map(function (y, i) { return y + (to[i] - y) * e; });
        ve(duongDeu(hien)); place(P.length - 1, hien[MAU - 1]);
        if (t < 1) tw = requestAnimationFrame(f);
        else { veDung(); place(P.length - 1); band.style.transition = 'opacity .4s'; band.style.opacity = 1; }
      })(t0);
    }
    function goBack() {
      cancelAnimationFrame(back);
      var from = at, t0 = performance.now(), dur = rm ? 1 : 450, N = P.length;
      (function f(now) {
        if (!root.isConnected) return;
        var t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
        place(t < 1 ? Math.round(from + (N - 1 - from) * e) : N - 1);
        if (t < 1) back = requestAnimationFrame(f);
      })(t0);
    }
    function idx(e) { var r = ch.getBoundingClientRect(); return Math.round((e.clientX - r.left) / (W - PR) * (P.length - 1)); }
    function start(e) { cancelAnimationFrame(back); scrub = true; root.classList.add('scrub'); place(idx(e)); }
    function end() { if (!scrub) return; scrub = false; root.classList.remove('scrub'); goBack(); }
    var touching = false;
    ch.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; touching = true; try { ch.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } start(e); });
    ch.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || touching) start(e); });
    ch.addEventListener('pointerup', function () { if (touching) { touching = false; end(); } });
    ch.addEventListener('pointercancel', function () { touching = false; end(); });
    ch.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') end(); });
    ch.addEventListener('keydown', function (e) {
      var s = { ArrowLeft: -1, ArrowRight: 1 }[e.key], N = P.length;
      if (e.key === 'Escape') return end();
      if (e.key === 'Home') s = -N; else if (e.key === 'End') s = N;
      if (s === undefined) return;
      e.preventDefault(); cancelAnimationFrame(back);
      scrub = true; root.classList.add('scrub'); place(Math.round(at) + s);
    });
    ch.addEventListener('blur', end);
    function nut() {
      rg.style.display = K.length > 1 ? '' : 'none'; rg.style.setProperty('--sl', K.length); rg.style.setProperty('--k', k);
      rg.innerHTML = K.map(function (x, i) { return '<button type="button" aria-pressed="' + (i === k) + '"></button>'; }).join('');
      btns = [].slice.call(rg.querySelectorAll('button'));
      btns.forEach(function (b, j) {
        b.textContent = K[j].ten;
        b.addEventListener('click', function () {
          if (j === k) return;
          k = j; rg.style.setProperty('--k', j);
          btns.forEach(function (x, i) { x.setAttribute('aria-pressed', String(i === j)); });
          morph();
        });
      });
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { root.classList.toggle('nghi', !es[es.length - 1].isIntersecting); }).observe(root); // khuất màn hình thì ngừng nhịp đập
    var rong = 0;
    if (window.ResizeObserver) new ResizeObserver(function () { var w = ch.clientWidth; if (rong && w && w !== rong) { kichThuoc(); thang(); vePhu(); veDung(); hien = deu(function (p) { return py(p.y); }); place(P.length - 1); } rong = w; }).observe(ch);
    nut(); morph();
    return { Dat: function (khoang) { K = khoang; if (k >= K.length) k = 0; nut(); morph(); } };
  }
};

// Chuyển từ Lucian UX/UI Prompt #205 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#205
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Dòng chữ gợn sóng.
 *   var t = CMS.ChuGonSong.Tao('#ten-trang', 'Tổng quan');
 *   t.Doi('Cặp số');      // đổi chữ rồi gửi một đợt sóng
 *   t.Song();             // chỉ gửi sóng
 */
CMS.ChuGonSong = {
  Tao: function (goc, chu, opts) {
    var root = $(goc)[0], rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    opts = opts || {};
    var amp = opts.cao || 13, SIG = opts.rong || 20, px = null, pulse = null, raf = 0, L = [], wd = null;
    function dung(s) {
      root.innerHTML = '<span class="an-chu"></span><span class="cgs" aria-hidden="true"></span>';
      root.firstChild.textContent = s; wd = root.lastChild;
      L = Array.from(s.normalize ? s.normalize('NFC') : s).map(function (ch) {
        var e = document.createElement('span');
        e.className = 'cgs-l' + (ch === ' ' ? ' cach' : ''); e.textContent = ch === ' ' ? '\u00a0' : ch;
        wd.appendChild(e);
        return { el: e, x: 0, y: 0, v: 0 };
      });
      wd.addEventListener('pointermove', function (e) { if (!L[0].x) measure(); px = local(e); kick(); });
      wd.addEventListener('pointerdown', function (e) { measure(); px = local(e); kick(); });
      ['pointerleave', 'pointerup', 'pointercancel'].forEach(function (t) { wd.addEventListener(t, function () { px = null; kick(); }); });
    }
    function measure() { L.forEach(function (l) { l.x = l.el.offsetLeft - wd.offsetLeft + l.el.offsetWidth / 2; }); }
    function g(d, s) { return Math.exp(-(d * d) / (2 * s * s)); }
    function tick(now) {
      raf = 0;
      if (!root.isConnected) return;
      var moving = false, pc = null;
      if (pulse) {
        var k = (now - pulse) / 1100;
        if (k >= 1) pulse = null; else pc = -60 + (wd.offsetWidth + 120) * k;
      }
      L.forEach(function (l) {
        var tgt = 0;
        if (px != null) tgt -= amp * g(l.x - px, SIG);
        if (pc != null) tgt -= amp * 1.35 * g(l.x - pc, SIG * 1.2);
        l.v += (tgt - l.y) * 0.16;
        l.v *= 0.8;
        l.y += l.v;
        if (Math.abs(l.v) > 0.02 || Math.abs(tgt - l.y) > 0.05) moving = true;
        var t = Math.min(1, Math.max(0, -l.y / (amp * 1.45)));
        l.el.style.setProperty('--y', l.y.toFixed(2) + 'px');
        l.el.style.setProperty('--sy', (1 + Math.max(-0.08, Math.min(0.14, -l.v * 0.05))).toFixed(3));
        l.el.style.setProperty('--t', t.toFixed(3));
      });
      if (moving || pulse || px != null) raf = requestAnimationFrame(tick);
      else { L.forEach(function (l) { l.y = l.v = 0; l.el.removeAttribute('style'); }); wd.classList.remove('chay'); }
    }
    function kick() { if (!raf && !rm) { wd.classList.add('chay'); raf = requestAnimationFrame(tick); } }
    function local(e) { var r = wd.getBoundingClientRect(); return (e.clientX - r.left) * (wd.offsetWidth / (r.width || 1)); }
    function song() { if (rm) return; measure(); pulse = performance.now(); kick(); }
    dung(chu || root.textContent);
    return {
      Doi: function (s) { if (raf) { cancelAnimationFrame(raf); raf = 0; } px = null; dung(s); song(); },
      Song: song
    };
  }
};

// Chuyển từ Lucian UX/UI Prompt #100 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#100
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Đồng hồ lật đếm ngược tới một thời điểm. Chỉ chữ số nào đổi mới lật.
 *   var dh = CMS.DongHoLat.Tao('#dong-ho', { den: 1798542000000, tu: 1798369200000, vach: '#vach', ngay: true, xong: function () { … } });
 *   dh.Dat({ den, tu, ngay });   // đổi mốc (đổi loại vé): các chữ số lật sang giá trị mới
 *   dh.Huy();
 * den: mốc đích (ms); tu: mốc bắt đầu, để tính vạch tiến độ; vach: phần tử chứa <i> của vạch; ngay: có hiện nhóm "ngày" không.
 */
CMS.DongHoLat = {
  Tao: function (goc, opts) {
    var clk = $(goc)[0], rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var o = {}, cards = [], timer = 0, last = '', daXong = false, thay = true, io = null;

    function dung() {
      clk.classList.add('dhl'); clk.setAttribute('role', 'timer'); clk.setAttribute('aria-live', 'off');
      var nhom = (o.ngay ? ['ngày'] : []).concat(['giờ', 'phút', 'giây']);
      var the = '<span class="dhl-fl" aria-hidden="true"><span class="dhl-t"><b>0</b></span><span class="dhl-b"><b>0</b></span><span class="dhl-ft"><b>0</b></span><span class="dhl-fb"><b>0</b></span></span>';
      clk.innerHTML = nhom.map(function (t) { return '<span class="dhl-nh" aria-hidden="true"><span class="dhl-so">' + the + the + '</span><small>' + t + '</small></span>'; })
        .join('<span class="dhl-co" aria-hidden="true"><i></i><i></i></span>');
      cards = [].slice.call(clk.querySelectorAll('.dhl-fl')).map(function (f) {
        return { el: f, v: '0', t: f.querySelector('.dhl-t b'), b: f.querySelector('.dhl-b b'), ft: f.querySelector('.dhl-ft'), fb: f.querySelector('.dhl-fb') };
      });
      last = '';
    }
    function flip(c, v) {
      if (c.v === v) return;
      var old = c.v; c.v = v;
      c.t.textContent = v;
      c.ft.firstChild.textContent = old; c.fb.firstChild.textContent = v;
      if (rm || !c.ft.animate) { c.b.textContent = v; return; }
      c.b.textContent = old;
      c.ft.getAnimations().forEach(function (a) { a.cancel(); }); c.fb.getAnimations().forEach(function (a) { a.cancel(); });
      c.ft.animate([{ transform: 'perspective(180px) rotateX(0deg)', filter: 'brightness(1)' }, { transform: 'perspective(180px) rotateX(-90deg)', filter: 'brightness(.6)' }], { duration: 240, easing: 'cubic-bezier(.55,0,.9,.6)' });
      var a = c.fb.animate([{ transform: 'perspective(180px) rotateX(90deg)', filter: 'brightness(1.5)' }, { transform: 'perspective(180px) rotateX(0deg)', filter: 'brightness(1)' }], { duration: 300, delay: 240, easing: 'cubic-bezier(.2,.9,.3,1.25)', fill: 'forwards' });
      a.onfinish = function () { c.b.textContent = c.v; a.cancel(); };
    }
    function hai(n) { return (n < 10 ? '0' : '') + n; }
    function show(ms, quiet) {
      var s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
      if (!o.ngay) h += d * 24;
      var str = (o.ngay ? hai(Math.min(99, d)) : '') + hai(Math.min(99, h)) + hai(m) + hai(s % 60);
      str.split('').forEach(function (ch, i) { var c = cards[i]; if (!c) return; if (quiet) { c.v = ch; c.t.textContent = ch; c.b.textContent = ch; } else flip(c, ch); });
      if (o.vach && o.tu) $(o.vach).find('i').addBack('i')[0].style.setProperty('--p', Math.max(0, Math.min(1, ms / (o.den - o.tu))).toFixed(4));
      clk.classList.toggle('warn', s <= 10 && s > 0);
      var doc = (d ? d + ' ngày ' : '') + (o.ngay ? h : h % 100) + ' giờ ' + m + ' phút';
      if (doc !== last) { clk.setAttribute('aria-label', 'Còn ' + doc); last = doc; }
    }
    function loop() {
      clearTimeout(timer); timer = 0;
      if (!clk.isConnected || document.hidden || !thay) return; // khuất màn hình thì nghỉ, hiện lại chạy tiếp
      var con = o.den - Date.now();
      show(con);
      if (con <= 0) {
        if (!daXong) {
          daXong = true; clk.classList.remove('run', 'warn');
          if (!rm) { clk.classList.remove('shake'); void clk.offsetWidth; clk.classList.add('shake'); }
          if (o.xong) o.xong();
        }
        return;
      }
      timer = setTimeout(loop, 200);
    }
    function dat(moi, lanDau) {
      var doiNhom = !cards.length || !!moi.ngay !== !!o.ngay;
      o = $.extend({}, o, moi); daXong = false;
      if (doiNhom) dung();
      clk.classList.remove('shake'); clk.classList.add('run');
      show(o.den - Date.now(), lanDau || doiNhom);
      loop();
    }
    function hien() { if (!document.hidden) loop(); }
    document.addEventListener('visibilitychange', hien);
    if ('IntersectionObserver' in window) { io = new IntersectionObserver(function (es) { thay = es[es.length - 1].isIntersecting; if (thay) loop(); }); io.observe(clk); }
    dat(opts, true);
    return { Dat: dat, Huy: function () { clearTimeout(timer); document.removeEventListener('visibilitychange', hien); if (io) io.disconnect(); } };
  }
};

// Chuyển từ Lucian UX/UI Prompt #370 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#370
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Dòng thời gian sáng dần theo cuộn trang.
 *   $(el).html(CMS.DongThoiGian.Html(['<div>…</div>', …]));   // mỗi phần tử là HTML của một thẻ
 *   CMS.DongThoiGian.Gan(el);                                 // gắn với cuộn trang; gọi lại sau khi vẽ lại cũng không sao
 */
CMS.DongThoiGian = {
  DS: [], Raf: 0, DaNghe: false,

  Html: function (the, lop) {
    return '<div class="dtg"><span class="dtg-ln" aria-hidden="true"><i></i></span><div class="dtg-ds">' + the.map(function (h) { return '<div class="dtg-ev"><span class="dtg-dot" aria-hidden="true"></span><div class="dtg-cd' + (lop ? ' ' + lop : '') + '">' + h + '</div></div>'; }).join('') + '</div></div>';
  },

  Gan: function (goc) {
    var T = CMS.DongThoiGian;
    $(goc).find('.dtg').addBack('.dtg').each(function () { if (T.DS.indexOf(this) < 0) T.DS.push(this); });
    if (!T.DaNghe) {
      T.DaNghe = true;
      var goi = function () { if (!T.Raf) T.Raf = requestAnimationFrame(T.Ve); };
      window.addEventListener('scroll', goi, { passive: true }); window.addEventListener('resize', goi);
    }
    T.Raf = T.Raf || requestAnimationFrame(T.Ve);
  },

  Ve: function () {
    var T = CMS.DongThoiGian; T.Raf = 0;
    T.DS = T.DS.filter(function (tl) { return tl.isConnected; });
    T.DS.forEach(function (tl) {
      var tab = document.getElementById('tabbar'), che = tab ? tab.offsetHeight : 0;
      var ln = tl.querySelector('.dtg-ln'), r = ln.getBoundingClientRect(), h = r.height;
      if (!h) return;
      var tip = window.innerHeight - che - 26 - r.top, bien = window.innerHeight * 1.5;
      if (r.top > bien || r.bottom < -bien && tl._het) return;
      var p = Math.max(0, Math.min(1, tip / h));
      tl._het = p >= 1;
      ln.style.setProperty('--p', p.toFixed(4));
      var goc = ln.offsetTop, ev = tl.querySelectorAll('.dtg-ev'), cuoi = p >= 1;
      for (var i = 0; i < ev.length; i++) ev[i].classList.toggle('on', cuoi || ev[i].offsetTop + 10 - goc <= tip);
    });
  }
};

// Chuyển từ Lucian UX/UI Prompt #439 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#439
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Khung chờ cùng hình dạng với nội dung sắp hiện.
 *   $(el).html(CMS.KhungChoTai.Html('so'));       // 'so': bảng số, 'bo': các bộ số, 'the': thẻ chữ và chỉ số
 *   CMS.KhungChoTai.Thay(el, htmlThat);           // nội dung thật hiện chồng lên khung chờ, lần lượt từng khối
 */
CMS.KhungChoTai = {
  Html: function (kieu) {
    var lap = function (n, s) { return new Array(n + 1).join(s); };
    var chu = '<i class="a"></i><i class="b"></i><i class="c"></i>';
    var khoi = {
      so: ['<div class="kct-k">' + chu + '<div class="o">' + lap(28, '<i></i>') + '</div></div>'],
      bo: [1, 2].map(function () { return '<div class="kct-k"><i class="a"></i><div class="q">' + lap(6, '<i></i>') + '</div>' + lap(4, '<i class="t"></i>') + '</div>'; }),
      the: ['<div class="kct-k"><div class="s">' + lap(4, '<i style="height:22px"></i>') + '</div></div>', '<div class="kct-k">' + chu + lap(5, '<i class="t"></i>') + '</div>']
    }[kieu || 'the'];
    return '<div class="kct is-loading" aria-busy="true"><div class="kct-sk" aria-hidden="true">' + khoi.map(function (h, i) { return h.replace('class="kct-k"', 'class="kct-k" style="--d:' + (i * .1).toFixed(2) + 's"'); }).join('') + '</div><div class="kct-real"></div></div>';
  },
  Thay: function (goc, html) {
    var el = $(goc)[0], k = el && el.querySelector(':scope > .kct');
    if (!el) return;
    if (!k) { el.innerHTML = html; return; }
    var real = k.querySelector('.kct-real');
    real.innerHTML = html;
    [].slice.call(real.children).forEach(function (c, i) { c.style.setProperty('--d', Math.min(.5, i * .1).toFixed(2) + 's'); });
    void real.offsetWidth;
    k.classList.remove('is-loading'); k.setAttribute('aria-busy', 'false');
    setTimeout(function () { // xong hiệu ứng thì bỏ lớp bọc, nội dung về đúng chỗ như khi không có khung chờ
      if (!k.isConnected || k.parentNode !== el) return;
      k.querySelector('.kct-sk').remove();
      [].slice.call(real.children).forEach(function (c) { c.style.removeProperty('--d'); });
    }, 1150);
  }
};

// Chuyển từ Lucian UX/UI Prompt #244 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#244
if (typeof (CMS) == "undefined") CMS = {};

/**
 * Kiểm form trước khi gửi: tóm tắt các mục sai ở đầu form (bấm vào là tới ô đó), ghi lỗi cụ thể dưới từng ô,
 * đưa con trỏ tới ô sai đầu tiên; sửa đúng ô nào thì lỗi của ô đó tự mất. Cần nạp js/ThanhPhan/KiemForm_244/KiemForm.css.
 *
 *   var kiem = CMS.KiemForm.Tao({
 *       form: '#kh_form',                         // khung chứa các ô; tóm tắt đặt ở đầu .modal-body (hoặc đầu form)
 *       quyTac: {                                 // tùy chọn, chạy trước kiểm tra chung; trả câu báo lỗi, đúng thì trả ''
 *           '#kh_txtThanhVien': function (giaTri, $o) { return daChon ? '' : 'Chọn thành viên trong danh sách gợi ý.'; }
 *       },
 *       o: {                                      // tùy chọn, cho ô có phần nhìn thấy nằm ở phần tử khác (khung ảnh, ô chọn tệp ẩn)
 *           '#kh_gk_khungAnh_Tep': { ten: 'Ảnh giấy khen', khung: '#kh_gk_khungAnh' }
 *       }
 *   });
 *   if (!kiem.Kiem()) return;                     // khi bấm Lưu
 *   kiem.Xoa();                                   // khi mở lại hoặc làm trống form
 *
 * Kiểm tra chung: ô có required, và các ràng buộc sẵn trên thẻ (min, max, pattern, minlength, type). Ô disabled được bỏ qua.
 * Mỗi ô phải có id. Tên trong câu báo lỗi: data-ten của ô, không có thì lấy nhãn.
 * Tự nhận select2, Kendo DropDownTree/MultiSelect, ô tệp có required, ô có class PhoneNumber.
 * Gán giá trị bằng code (không phát input/change) thì gọi kiem.CapNhat().
 * Chỉ là phần client: server vẫn phải kiểm lại.
 */
CMS.KiemForm = {
    Dem: 0,

    Tao: function (opts) {
        var $form = $(opts.form);
        var quyTac = opts.quyTac || {};
        var cauHinhO = opts.o || {};
        var ma = 'kf' + (++CMS.KiemForm.Dem);
        var daThu = false;
        var dsLoi = [];
        var $tomTat = null;

        var rieng = function ($o) {
            var kq = {};
            $.each(cauHinhO, function (chon, x) { if ($o.is(chon)) kq = x; });
            return kq;
        };

        var kendoCua = function ($o) { return $o.data('kendoDropDownTree') || $o.data('kendoMultiSelect') || null; };

        var tenO = function ($o) {
            var ten = rieng($o).ten || $o.attr('data-ten') || $(`label[for="${$o.attr('id')}"]`, $form).first().clone().children().remove().end().text() || $o.attr('aria-label') || '';
            return $.trim(ten.replace(/\s+/g, ' ').replace(/[\s*:]+$/, '')) || 'Mục chưa có tên';
        };

        // Ô thật sự nhìn thấy: select2, Kendo ẩn thẻ gốc và vẽ khung riêng
        var oHienThi = function ($o) {
            if (rieng($o).khung) return $(rieng($o).khung);
            if (kendoCua($o)) return kendoCua($o).wrapper;
            var $s2 = $o.hasClass('select2-hidden-accessible') ? $o.nextAll('.select2-container').first().find('.select2-selection') : $();
            return $s2.length ? $s2 : $o;
        };

        var loiCua = function (o) {
            var $o = $(o);
            var laTep = $o.is('[type="file"]');
            var giaTri = kendoCua($o) ? kendoCua($o).value() : $o.val();
            if (giaTri && typeof giaTri === 'object' && !$.isArray(giaTri)) giaTri = String(giaTri.value || '');
            var trong = laTep ? !o.files.length : $.isArray(giaTri) ? !giaTri.length : !$.trim(giaTri === null || giaTri === undefined ? '' : giaTri) || ($o.is('select') && giaTri === '-1');
            var ten = tenO($o);
            var tenThuong = ten.charAt(0).toLowerCase() + ten.slice(1);
            var v = o.validity || {};

            if (v.customError) return `${ten}: ${o.validationMessage.charAt(0).toLowerCase()}${o.validationMessage.slice(1)}`;
            // badInput: gõ dở ngày hoặc số, trình duyệt trả giá trị rỗng nên phải xét trước "trống"
            if (v.badInput) return `${ten} chưa đúng định dạng.`;
            if (trong && o.required) return `${kendoCua($o) || $o.is('select, [type="date"], [type="datetime-local"], [type="file"]') ? 'Chọn' : 'Nhập'} ${tenThuong}.`;
            if (!trong && !laTep) {
                if ($o.hasClass('PhoneNumber') && !/^(84|0[35789])\d{8}$/.test(giaTri.replace(/[\s.\-]/g, ''))) return `${ten} không hợp lệ.`;
                var ngay = $o.is('[type="date"]');
                var hien = function (x) { return ngay ? x.split('-').reverse().join('/') : x; };
                if (v.rangeUnderflow) return `${ten} phải từ ${hien(o.min)} trở ${ngay ? 'đi' : 'lên'}.`;
                if (v.rangeOverflow) return `${ten} không được quá ${hien(o.max)}.`;
                if (v.tooShort) return `${ten} cần ít nhất ${o.minLength} ký tự.`;
                if (v.typeMismatch || v.patternMismatch || v.stepMismatch) return $o.attr('title') || `${ten} chưa đúng định dạng.`;
            }
            return '';
        };

        // Gom một lượt theo thứ tự trên màn hình để "ô sai đầu tiên" đúng là ô trên cùng
        var timLoi = function () {
            var ds = [];
            $('input, select, textarea', $form).not(':disabled, [type="hidden"]').each(function (i, o) {
                var loi = '';
                $.each(quyTac, function (chon, ham) { if (!loi && $(o).is(chon)) loi = ham.call(o, $(o).val(), $(o)) || ''; });
                loi = loi || loiCua(o);
                if (loi) ds.push({ o: o, loi: loi });
            });
            return ds;
        };

        var idLoi = function (o) { return `${ma}_${o.id}`; };

        var ghiLoi = function (o, loi) {
            var $o = $(o);
            var id = idLoi(o);
            var $loi = $(`#${id}`);
            if (!$loi.length) {
                // Ô nằm trong khung định vị (có danh sách gợi ý thả xuống) thì đặt lỗi sau khung để danh sách không bị đẩy xuống
                var $h = oHienThi($o);
                var $moc = $h.is($o) ? $o.parent('.position-relative, .input-group') : $h.hasClass('select2-selection') ? $h.closest('.select2-container') : $h;
                $loi = $('<div class="kf-loi"></div>').attr('id', id).insertAfter($moc.length ? $moc : $o);
            }
            if ($loi.text() !== loi) $loi.text(loi);
            oHienThi($o).add($o).removeClass('is-valid').addClass('is-invalid');
            var moTa = ($o.attr('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== id; });
            $o.attr({ 'aria-invalid': 'true', 'aria-describedby': moTa.concat(id).join(' ') });
        };

        var xoaLoi = function (o, danhDauDung) {
            var $o = $(o);
            var id = idLoi(o);
            $(`#${id}`).remove();
            oHienThi($o).add($o).removeClass('is-invalid').toggleClass('is-valid', danhDauDung);
            var moTa = ($o.attr('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== id; }).join(' ');
            $o.removeAttr('aria-invalid');
            if (moTa) $o.attr('aria-describedby', moTa); else $o.removeAttr('aria-describedby');
        };

        var toiO = function (o) {
            var $h = oHienThi($(o));
            if (rieng($(o)).khung) $h.attr('tabindex', '-1'); // khung là div, không có tabindex thì không nhận được con trỏ
            var giamChuyenDong = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (kendoCua($(o))) kendoCua($(o)).focus(); else $h[0].focus({ preventScroll: true });
            // Cuộn cả nhãn và câu báo lỗi vào tầm nhìn, không chỉ riêng ô
            $h[0].scrollIntoView({ block: 'center', behavior: giamChuyenDong ? 'auto' : 'smooth' });
        };

        var demTomTat = function (so) {
            var chu = so ? `Còn ${so} mục cần sửa` : '';
            var $so = $('.kf-so', $tomTat);
            if ($so.text() !== chu) $so.text(chu); // chỉ ghi khi đổi để trình đọc màn hình không đọc lại theo từng phím
            $tomTat.toggleClass('d-none', !so);
        };

        // Đang sửa sau lần bấm Lưu bị lỗi: cập nhật từng ô, không cướp con trỏ
        var capNhat = function () {
            if (!daThu) return;
            var moi = timLoi();
            var dangSai = moi.map(function (x) { return x.o; });
            dsLoi.forEach(function (x) { if (dangSai.indexOf(x.o) < 0) xoaLoi(x.o, true); });
            moi.forEach(function (x) { ghiLoi(x.o, x.loi); });
            // Ô mới sai (vừa bị xóa trống) cũng phải có trong tóm tắt
            moi.forEach(function (x) { if (!dsLoi.some(function (y) { return y.o === x.o; })) { dsLoi.push(x); themMuc(x.o); } });
            $('[data-kf-o]', $tomTat).each(function () {
                var sai = dangSai.some(function (o) { return o.id === $(this).attr('data-kf-o'); }, this);
                $(this).toggleClass('kf-da-sua', !sai);
            });
            demTomTat(moi.length);
        };

        var themMuc = function (o) {
            $('<button type="button" class="btn btn-link"></button>').attr('data-kf-o', o.id).text(tenO($(o)))
                .appendTo($('<li></li>').appendTo($('ul', $tomTat)));
        };

        var xoa = function () {
            daThu = false;
            dsLoi.forEach(function (x) { xoaLoi(x.o, false); });
            $('.is-valid', $form).removeClass('is-valid');
            dsLoi = [];
            if ($tomTat) $tomTat.addClass('d-none').find('ul, .kf-so').empty();
        };

        var kiem = function () {
            xoa();
            dsLoi = timLoi();
            if (!dsLoi.length) return true;

            daThu = true;
            if (!$tomTat) {
                var $noi = $('.modal-body', $form).first();
                $tomTat = $('<div class="kf-tom-tat alert alert-danger d-none" role="alert"><strong class="kf-so"></strong><ul></ul></div>').prependTo($noi.length ? $noi : $form);
                $tomTat.on('click', '[data-kf-o]', function () { toiO(document.getElementById($(this).attr('data-kf-o'))); });
            }
            dsLoi.forEach(function (x) {
                ghiLoi(x.o, x.loi);
                themMuc(x.o);
                // Kendo không phát change ra DOM khi người dùng chọn
                var k = kendoCua($(x.o));
                if (k) k.unbind('change', capNhat).bind('change', capNhat);
                var $h = oHienThi($(x.o)).addClass('kf-rung');
                setTimeout(function () { $h.removeClass('kf-rung'); }, 450);
            });
            demTomTat(dsLoi.length);
            toiO(dsLoi[0].o);
            return false;
        };

        $form.on('input change', capNhat);
        return { Kiem: kiem, Xoa: xoa, CapNhat: capNhat };
    }
};

// Chuyển từ Lucian UX/UI Prompt #450 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#450
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Nút lên đầu trang, tự hiện khi đã cuộn qua một màn hình rưỡi và đang vuốt ngược lên.
 *   CMS.LenDauTrang.Tao();          // gọi một lần cho cả trang
 */
CMS.LenDauTrang = {
  Tao: function () {
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var top = document.createElement('button');
    top.type = 'button'; top.className = 'ldt is-hide'; top.setAttribute('aria-label', 'Lên đầu trang');
    top.innerHTML = '<svg class="rg" viewBox="0 0 44 44" aria-hidden="true"><circle class="tr" cx="22" cy="22" r="19.5"/><circle class="pr" cx="22" cy="22" r="19.5"/></svg><svg class="ar" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 14.5V4M4.5 8 9 3.5 13.5 8"/></svg>';
    document.body.appendChild(top);
    var raf = 0, dangLen = false, t = 0, hien = false, yTruoc = 0, len = false;
    function setP(v, ms) { top.style.setProperty('--pd', ms + 'ms'); top.style.setProperty('--p', v.toFixed(3)); }
    function ve() {
      raf = 0;
      if (dangLen) return;
      var y = window.scrollY || 0, cao = window.innerHeight, het = Math.max(1, document.documentElement.scrollHeight - cao);
      if (Math.abs(y - yTruoc) > 14) { len = y < yTruoc; yTruoc = y; }
      var can = y > cao * 1.5 && len && y < het - 4;
      if (can) setP(Math.min(1, y / het), 160);
      if (can !== hien) { hien = can; top.classList.toggle('is-hide', !can); }
    }
    window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(ve); }, { passive: true });
    top.addEventListener('click', function () {
      dangLen = true; clearTimeout(t);
      top.classList.remove('is-fly'); void top.offsetWidth; top.classList.add('is-fly');
      setP(0, rm ? 1 : 700);
      window.scrollTo({ top: 0, behavior: rm ? 'auto' : 'smooth' });
      t = setTimeout(function () {
        top.classList.add('is-hide'); hien = false;
        t = setTimeout(function () { top.classList.remove('is-fly'); dangLen = false; ve(); }, rm ? 50 : 900);
      }, rm ? 60 : 850);
    });
  }
};

// Chuyển từ Lucian UX/UI Prompt #406 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#406
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Nhập một bộ số, mỗi ô một số hai chữ số. Bàn phím số của iPhone không có phím cách nên con trỏ tự nhảy ô:
 * đủ hai chữ số, hoặc chữ số đầu đã quá lớn (gõ 7 với vé 6/55 là 07), là sang ô kế.
 *   var nm = CMS.NhapMa.Tao('#o-so', {
 *     so: 6, max: 55, dbMax: 0,                        // dbMax > 0: thêm một ô số đặc biệt từ 01 đến dbMax
 *     khongCo: 'không có trong Power 6/55',            // dùng trong câu báo lỗi
 *     doi: function (kq) { … }                         // mỗi lần đổi: kq = { so: [3, 12], db: null, loi: '', du: false }
 *   });
 *   nm.GiaTri();  nm.Dat([3, 12, …], 5);  nm.Xoa();  nm.Toi();
 *   nm.Tinh(promise);                                  // các ô gợn sóng tới khi promise xong rồi chụm thành dấu kiểm
 * Sai ngay ô nào thì ô đó đỏ lên, cả hàng rung và kq.loi có câu nói rõ sai gì.
 */
CMS.NhapMa = {
  Tao: function (goc, opts) {
    var root = $(goc)[0], rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var N = opts.so, CO = opts.dbMax > 0, T = N + (CO ? 1 : 0), vals = [], loiO = [], busy = false, gen = 0, bs = [], ins = [], gs = [];
    root.classList.add('nm');
    root.innerHTML = '<div class="nm-row" role="group" tabindex="-1" aria-label="' + (opts.ten || 'Bộ số') + '"></div><svg class="nm-ck" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="30"/><path d="M18 30.5l8 8L42.5 22"/></svg>';
    var row = root.firstChild;
    for (var k = 0; k < T; k++) {
      var db = CO && k === N, b = document.createElement('div');
      if (db) { var c = document.createElement('span'); c.className = 'nm-cong'; c.setAttribute('aria-hidden', 'true'); c.textContent = '+'; row.appendChild(c); }
      b.className = 'nm-b' + (db ? ' db' : ''); b.style.setProperty('--i', k);
      b.innerHTML = '<input class="nm-in" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" autocorrect="off" enterkeyhint="next"><span class="nm-g" aria-hidden="true"></span>';
      b.firstChild.setAttribute('aria-label', db ? 'Số đặc biệt, từ 01 đến ' + hai(opts.dbMax) : 'Số thứ ' + (k + 1) + ', từ 01 đến ' + hai(opts.max));
      row.appendChild(b); bs.push(b); ins.push(b.firstChild); gs.push(b.lastChild); vals.push(''); loiO.push('');
    }
    function hai(n) { return (n < 10 ? '0' : '') + Number(n); }
    function maxO(i) { return CO && i === N ? opts.dbMax : opts.max; }
    function later(fn, ms) { var g = gen; setTimeout(function () { if (root.isConnected && g === gen) fn(); }, ms); }
    function render(popAt) {
      ins.forEach(function (d, j) {
        if (d.value !== vals[j]) d.value = vals[j];
        bs[j].classList.toggle('is-fill', !!vals[j]); bs[j].classList.toggle('is-err', !!loiO[j]);
        if (loiO[j]) d.setAttribute('aria-invalid', 'true'); else d.removeAttribute('aria-invalid');
        if (gs[j].textContent !== vals[j]) {
          gs[j].textContent = vals[j];
          if (vals[j] && popAt && popAt.indexOf(j) >= 0) { gs[j].classList.remove('is-pop'); void gs[j].offsetWidth; gs[j].classList.add('is-pop'); }
        }
      });
    }
    function cur(j) {
      bs.forEach(function (b, n) { b.classList.toggle('is-cur', n === j); });
      if (j >= 0 && ins[j]) { ins[j].focus({ preventScroll: true }); try { ins[j].setSelectionRange(9, 9); } catch (e) { /* bỏ qua */ } }
    }
    // Đủ chữ số chưa: hai chữ số, hoặc một chữ số mà thêm chữ số nào nữa cũng vượt giới hạn
    function xong(i) { var v = vals[i]; return v.length >= 2 || (v.length === 1 && v !== '0' && Number(v) * 10 > maxO(i)); }
    function kiemO(i) {
      var v = vals[i]; if (!v) return '';
      var n = Number(v), m = maxO(i);
      if (v.length === 2 && n < 1) return 'Số nhỏ nhất là 01.';
      if (n > m) return CO && i === N ? 'Số đặc biệt chỉ từ 01 đến ' + hai(m) + '.' : 'Số ' + v + ' ' + (opts.khongCo || 'không hợp lệ') + ', chỉ có từ 01 đến ' + hai(m) + '.';
      if (i < N && v.length === 2) for (var j = 0; j < N; j++) if (j !== i && vals[j].length === 2 && Number(vals[j]) === n) return 'Số ' + v + ' đã nhập ở ô khác rồi.';
      return '';
    }
    function rung() { row.classList.remove('is-shake'); void row.offsetWidth; row.classList.add('is-shake'); }
    function kiemHet(vua) { // xét lại mọi ô, trả về true nếu ô vừa nhập bị sai
      for (var i = 0; i < T; i++) loiO[i] = '';
      if (vua >= 0) loiO[vua] = kiemO(vua);
      for (i = 0; i < T; i++) if (i !== vua) { var l = kiemO(i); if (l && !(vua >= 0 && loiO[vua] && Number(vals[i]) === Number(vals[vua]) && i < N && vua < N)) loiO[i] = l; }
      return vua >= 0 && !!loiO[vua];
    }
    function ketQua() {
      var so = [], db = null, du = true, loi = '';
      vals.forEach(function (v, i) { if (v.length !== 2 || loiO[i]) du = false; else if (CO && i === N) db = Number(v); else so.push(Number(v)); if (loiO[i] && !loi) loi = loiO[i]; });
      return { so: so, db: db, loi: loi, du: du, thieu: vals.slice(0, N).filter(function (v) { return v.length !== 2; }).length, thieuDb: CO && vals[N].length !== 2 };
    }
    function bao() { if (opts.doi) opts.doi(ketQua()); }
    function trongKe(i) { for (var k = 1; k <= T; k++) { var j = (i + k) % T; if (!vals[j]) return j; } return -1; }
    function go(i, c) { // gõ thêm một chữ số vào ô i, trả về ô kế tiếp nên đứng
      vals[i] = vals[i].length >= 2 ? c : vals[i] + c;
      if (!xong(i)) { kiemHet(-1); render([i]); return i; }
      vals[i] = hai(vals[i]);
      if (kiemHet(i)) { render([i]); rung(); return i; }
      render([i]);
      return trongKe(i);
    }
    function dan(t) { // dán cả dãy: "03 12 25" hoặc "031225"
      var m = String(t).match(/\d+/g) || [];
      if (m.length === 1 && m[0].length > 2) m = m[0].match(/\d{1,2}/g);
      if (!m.length) return;
      gen++; vals = vals.map(function (v, i) { return i < m.length ? hai(m[i].slice(-2)) : ''; });
      var sai = -1; kiemHet(-1); loiO.forEach(function (l, i) { if (l && sai < 0) sai = i; });
      render(vals.map(function (v, i) { return i; }));
      if (sai >= 0) { rung(); cur(sai); } else { var n = vals.indexOf(''); if (n < 0) { cur(-1); if (document.activeElement && row.contains(document.activeElement)) document.activeElement.blur(); } else cur(n); }
      bao();
    }
    ins.forEach(function (d, i) {
      d.addEventListener('focus', function () { bs.forEach(function (b, n) { b.classList.toggle('is-cur', n === i); }); });
      d.addEventListener('blur', function () {
        bs[i].classList.remove('is-cur');
        if (busy || vals[i].length !== 1) return;
        vals[i] = vals[i] === '0' ? '' : hai(vals[i]); // rời ô khi mới gõ một chữ số: 5 là 05
        if (kiemHet(i)) rung();
        render(); bao();
      });
      d.addEventListener('pointerdown', function () { if (!busy) bs.forEach(function (b, n) { b.classList.toggle('is-cur', n === i); }); });
      d.addEventListener('input', function () {
        if (busy) { render(); return; }
        var v = d.value.replace(/\D/g, ''), old = vals[i];
        if (!v) { vals[i] = ''; kiemHet(-1); render(); bao(); return; }
        if (v.length < old.length && old.indexOf(v) === 0) { vals[i] = v; kiemHet(-1); render(); bao(); return; }
        var add = v;
        if (old) add = v.indexOf(old) === 0 ? v.slice(old.length) : v.slice(-old.length) === old ? v.slice(0, v.length - old.length) : v;
        if (add.length > 2) { dan(d.value); return; }
        var o = i;
        add.split('').forEach(function (c) { if (o >= 0) o = go(o, c); });
        if (!add) render();
        if (o < 0) { cur(-1); d.blur(); } else if (o !== i || document.activeElement !== d) cur(o);
        bao();
      });
      d.addEventListener('paste', function (e) {
        var t = e.clipboardData && e.clipboardData.getData('text');
        if (!t) return;
        e.preventDefault();
        if (!busy) dan(t);
      });
      d.addEventListener('keydown', function (e) {
        if (busy) return;
        if (e.key === 'Backspace') {
          e.preventDefault();
          var j = vals[i] ? i : i - 1;
          if (j < 0) return;
          vals[j] = vals[j].slice(0, -1); kiemHet(-1); render(); cur(j); bao();
        } else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); cur(i - 1); }
        else if (e.key === 'ArrowRight' && i < T - 1) { e.preventDefault(); cur(i + 1); }
        else if (e.key === 'Enter' && opts.enter) { e.preventDefault(); opts.enter(); }
      });
    });
    row.addEventListener('focus', function () { var j = -1; loiO.forEach(function (l, i) { if (l && j < 0) j = i; }); if (j < 0) j = vals.indexOf(''); cur(j < 0 ? 0 : j); });
    return {
      GiaTri: ketQua,
      Dat: function (so, db) { gen++; busy = false; row.classList.remove('is-busy', 'is-merge'); vals = vals.map(function (v, i) { var n = CO && i === N ? db : so[i]; return n ? hai(n) : ''; }); kiemHet(-1); render(vals.map(function (v, i) { return i; })); bao(); },
      Xoa: function () { gen++; vals = vals.map(function () { return ''; }); loiO = loiO.map(function () { return ''; }); render(); bao(); },
      Toi: function () { row.focus(); },
      Rung: rung,
      Tinh: function (hen) {
        gen++; busy = true; row.classList.add('is-busy');
        var t0 = performance.now(), g = gen;
        var xongViec = function (duoc) {
          if (g !== gen) return;
          setTimeout(function () { // để các ô kịp gợn hết một nhịp dù máy tính xong rất nhanh
            if (g !== gen || !root.isConnected) return;
            row.classList.remove('is-busy');
            if (!duoc) { busy = false; rung(); return; }
            var giua = row.offsetWidth / 2;
            bs.forEach(function (b, k) { b.style.setProperty('--mx', (giua - b.offsetLeft - b.offsetWidth / 2).toFixed(1) + 'px'); b.style.setProperty('--d', Math.abs((T - 1) / 2 - k) * 2); });
            row.classList.add('is-merge');
            later(function () { row.classList.remove('is-merge'); busy = false; }, rm ? 400 : 1500);
          }, rm ? 0 : Math.max(0, 700 - (performance.now() - t0)));
        };
        hen.then(function () { xongViec(true); }, function () { xongViec(false); });
      }
    };
  }
};

// Chuyển từ Lucian UX/UI Prompt #043 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#043
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Phân trang co giãn.
 *   CMS.PhanTrangCoGian.Tao(el, {
 *     tong: 4, trang: 0, so: '#so-trang',                 // so: chỗ đặt số trang lớn (tùy chọn)
 *     muc: function () { return mảng phần tử của trang },  // các mục sẽ đổi nội dung lần lượt
 *     ve: function (el, k, p) { … },                       // vẽ lại mục thứ k theo trang p; được gọi lúc mục đó đang ẩn
 *     xong: function (p) { … }
 *   });
 */
CMS.PhanTrangCoGian = {
  Tao: function (goc, opts) {
    var pager = $(goc)[0], N = opts.tong, cur = opts.trang || 0, front = 0;
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var mui = function (d, ten, v) { return '<button class="ptc-ar" type="button" data-d="' + d + '" aria-label="' + ten + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + v + '"/></svg></button>'; };
    var nut = ''; for (var k = 0; k < N; k++) nut += '<button class="ptc-pg" type="button">' + (k + 1) + '</button>';
    pager.className = 'ptc'; pager.setAttribute('role', 'navigation'); pager.setAttribute('aria-label', opts.ten || 'Trang');
    pager.innerHTML = '<span class="ptc-ind" aria-hidden="true"></span>' + mui(-1, 'Trang trước', 'M10 3.5L5.5 8l4.5 4.5') + nut + mui(1, 'Trang sau', 'M6 3.5L10.5 8 6 12.5');
    var hai = function (n) { return (n < 10 ? '0' : '') + n; };
    var so = opts.so ? $(opts.so)[0] : null, nums = [];
    if (so) { so.className = 'ptc-cnt'; so.setAttribute('aria-hidden', 'true'); so.innerHTML = '<span class="ptc-num"><span>' + hai(cur + 1) + '</span><span style="opacity:0">' + hai(cur + 1) + '</span></span><em>/ ' + hai(N) + '</em>'; nums = so.querySelectorAll('.ptc-num span'); }
    var ind = pager.querySelector('.ptc-ind'), pgs = [].slice.call(pager.querySelectorAll('.ptc-pg')), ars = pager.querySelectorAll('.ptc-ar');
    function placeInd(dir) {
      var b = pgs[cur], w = pager.clientWidth;
      pager.classList.toggle('go-r', dir > 0);
      pager.classList.toggle('go-l', dir < 0);
      ind.style.setProperty('--l', b.offsetLeft + 'px');
      ind.style.setProperty('--r', (w - b.offsetLeft - b.offsetWidth) + 'px');
    }
    function roll(p, dir) {
      if (!so) return;
      var out = nums[front], inn = nums[1 - front];
      front = 1 - front;
      inn.textContent = hai(p + 1);
      if (rm) { out.style.opacity = '0'; inn.style.opacity = '1'; inn.style.transform = 'none'; return; }
      inn.style.transition = 'none'; inn.style.transform = 'translateY(' + (dir * 100) + '%)'; inn.style.opacity = '0';
      void inn.offsetWidth;
      inn.style.transition = ''; inn.style.transform = 'none'; inn.style.opacity = '1';
      out.style.transform = 'translateY(' + (-dir * 100) + '%)'; out.style.opacity = '0';
    }
    function mark(p) {
      pgs.forEach(function (b, k) { if (k === p) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); b.setAttribute('aria-label', 'Trang ' + (k + 1)); });
      ars[0].setAttribute('aria-disabled', String(p === 0));
      ars[1].setAttribute('aria-disabled', String(p === N - 1));
    }
    function go(p, focus) {
      if (p < 0 || p > N - 1 || p === cur) return;
      var dir = p > cur ? 1 : -1, muc = opts.muc();
      cur = p; mark(p);
      if (focus) pgs[p].focus({ preventScroll: true });
      placeInd(dir); roll(p, dir);
      if (rm || !document.body.animate) { muc.forEach(function (t, k) { opts.ve(t, k, p); }); if (opts.xong) opts.xong(p); return; }
      var cham = 0;
      muc.forEach(function (t, k) {
        var d = Math.min(k, 7) * 40; // chỉ vài mục trong tầm nhìn cần so le, các mục dưới đổi cùng lúc
        cham = Math.max(cham, d);
        t.animate([
          { opacity: 1, transform: 'none', easing: 'ease-in' },
          { opacity: 0, transform: 'translateX(' + (-dir * 18) + 'px) scale(.92)', offset: .25, easing: 'steps(1,end)' },
          { opacity: 0, transform: 'translateX(' + (dir * 26) + 'px) scale(.92)', offset: .26, easing: 'cubic-bezier(.34,1.4,.64,1)' },
          { opacity: 1, transform: 'none' }
        ], { duration: 640, delay: d, easing: 'linear' });
        clearTimeout(t._ptc);
        t._ptc = setTimeout(function () { opts.ve(t, k, cur); }, d + 165);
      });
      clearTimeout(pager._xong);
      pager._xong = setTimeout(function () { if (opts.xong) opts.xong(cur); }, cham + 190);
    }
    pgs.forEach(function (b, k) { b.addEventListener('click', function () { go(k); }); });
    [].forEach.call(ars, function (a) { a.addEventListener('click', function () { go(cur + Number(a.getAttribute('data-d')), true); }); });
    pager.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); go(cur + d, true); }
    });
    mark(cur); placeInd(0);
    if (window.ResizeObserver) new ResizeObserver(function () { if (!pager.isConnected) return; var c = pager.className; pager.className = 'ptc'; placeInd(0); void ind.offsetWidth; pager.className = c; }).observe(pager);
    return { Toi: go, Trang: function () { return cur; } };
  }
};

// Chuyển từ Lucian UX/UI Prompt #098 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#098
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Chữ số lăn trong một phần tử.
 *   CMS.SoLieuLan.Dat(el, '93,7');           // lần đầu lăn lên từ 0; các lần sau chỉ chữ số khác mới quay
 *   CMS.SoLieuLan.Dat(el, '6,37', true);     // lăn lại từ 0 (khi đổi sang chỉ số khác)
 * Chỉ nhận chuỗi chữ thuần. Trình đọc màn hình đọc nguyên chuỗi, không đọc từng cột.
 */
CMS.SoLieuLan = {
  Dat: function (goc, str, fresh) {
    var el = $(goc)[0]; if (!el) return;
    str = String(str);
    var num = el._sll, rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!num) {
      el.textContent = ''; num = document.createElement('span'); num.className = 'sll'; num.setAttribute('aria-hidden', 'true');
      var doc = document.createElement('span'); doc.className = 'an-chu'; el.appendChild(doc); el.appendChild(num);
      el._sll = num; el._sllDoc = doc; el._sllV = '';
    }
    var shown = el._sllV, cols = num.querySelectorAll('.sll-col');
    if (shown === str && !fresh) return;
    var same = !fresh && shown && shown.replace(/\d/g, '0') === str.replace(/\d/g, '0');
    if (!same) {
      num.innerHTML = '';
      str.split('').forEach(function (ch, i) {
        var s = document.createElement('span');
        if (/\d/.test(ch)) {
          s.className = 'sll-col'; s.style.setProperty('--d', rm ? ch : 0); s.style.setProperty('--i', i);
          s.innerHTML = '<span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span>';
        } else { s.className = 'sll-sym'; s.textContent = ch; }
        num.appendChild(s);
      });
      void num.offsetWidth;
      cols = num.querySelectorAll('.sll-col');
    }
    var j = 0;
    str.split('').forEach(function (ch) { if (/\d/.test(ch)) cols[j++].style.setProperty('--d', ch); });
    el._sllV = str; el._sllDoc.textContent = str;
  }
};

// Chuyển từ Lucian UX/UI Prompt #416 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#416
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Con trượt cho một nhóm nút phân đoạn. Nút đang chọn là nút có aria-pressed="true".
 *   CMS.TabPhanDoan.CapNhat(el);           // gắn con trượt, hoặc trượt tới nút vừa được chọn
 *   CMS.TabPhanDoan.Luot(panel, huong);    // cho phần nội dung lướt vào (huong: 1 từ phải, -1 từ trái)
 * Kéo được con trượt bằng ngón tay (nhóm nút nằm vừa bề ngang): thả ra ở nút nào thì coi như bấm nút đó.
 * Trang vẽ lại cả nhóm nút thì con trượt vẫn chạy tiếp từ vị trí cũ: vị trí được nhớ theo data-khoa (hoặc aria-label) của nhóm.
 */
CMS.TabPhanDoan = {
  Nho: {},

  CapNhat: function (tl) {
    var tabs = [].slice.call(tl.children).filter(function (x) { return x.tagName === 'BUTTON'; });
    var i = -1;
    tabs.forEach(function (t, k) { if (t.getAttribute('aria-pressed') === 'true') i = k; });
    if (i < 0 || !tl.clientWidth) return;
    var khoa = tl.getAttribute('data-khoa') || tl.getAttribute('aria-label') || '', nho = khoa ? CMS.TabPhanDoan.Nho[khoa] : null;
    var th = tl._tpd, moi = !th;
    var W = tl.clientWidth, dich = function (k) { var t = tabs[k]; return { l: t.offsetLeft, r: W - t.offsetLeft - t.offsetWidth }; };
    var dat = function (o) { th.style.setProperty('--l', o.l + 'px'); th.style.setProperty('--r', o.r + 'px'); };
    if (moi) {
      tl.classList.add('tpd');
      th = document.createElement('span'); th.className = 'tpd-th'; th.setAttribute('aria-hidden', 'true');
      th.style.transition = 'none';
      tl.insertBefore(th, tl.firstChild);
      tl._tpd = th; tl._i = nho && nho.i < tabs.length ? nho.i : i;
      if (nho && nho.sl) tl.scrollLeft = nho.sl;
      dat(nho && nho.o ? nho.o : dich(tl._i)); if (nho) nho.o = null; // nho.o: con trượt vừa được thả ở giữa chừng
      void th.offsetWidth; th.style.transition = '';
      CMS.TabPhanDoan.ChoKeo(tl);
      tl.addEventListener('scroll', function () { if (khoa && CMS.TabPhanDoan.Nho[khoa]) CMS.TabPhanDoan.Nho[khoa].sl = tl.scrollLeft; }, { passive: true });
    }
    var dir = i >= tl._i ? 1 : -1;
    // mép đi trước chạy nhanh (.38s), mép sau đuổi theo chậm hơn (.62s)
    th.style.setProperty('--tl', dir > 0 ? '.62s' : '.38s');
    th.style.setProperty('--tr', dir > 0 ? '.38s' : '.62s');
    dat(dich(i));
    if (tl.scrollWidth > W + 2) { // nhóm nút dài hơn màn hình: đưa nút đang chọn vào giữa
      var t = tabs[i], den = Math.max(0, t.offsetLeft - (W - t.offsetWidth) / 2);
      if (Math.abs(den - tl.scrollLeft) > 4) { try { tl.scrollTo({ left: den, behavior: moi ? 'auto' : 'smooth' }); } catch (e) { tl.scrollLeft = den; } }
    }
    tl._i = i;
    if (khoa) CMS.TabPhanDoan.Nho[khoa] = { i: i, sl: tl.scrollLeft };
  },

  ChoKeo: function (tl) {
    var x0 = 0, y0 = 0, keo = -1, nut = [], cu = -1, gan = -1, xt = 0, o = null; // keo: 0 chưa rõ hướng, 1 đang kéo con trượt, -1 thôi
    var chon = function (k) { nut.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === k)); }); };
    tl.addEventListener('touchstart', function (e) {
      nut = [].slice.call(tl.children).filter(function (b) { return b.tagName === 'BUTTON' && !b.disabled; });
      cu = gan = nut.map(function (b) { return b.getAttribute('aria-pressed'); }).indexOf('true');
      keo = e.touches.length > 1 || cu < 0 || tl.scrollWidth > tl.clientWidth + 2 ? -1 : 0;
      x0 = xt = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    tl.addEventListener('touchmove', function (e) {
      if (keo < 0) return;
      var x = e.touches[0].clientX, dx = Math.abs(x - x0), dy = Math.abs(e.touches[0].clientY - y0), th = tl._tpd;
      if (!keo) { if (dx < 6 && dy < 6) return; if (dx <= dy || !e.cancelable) { keo = -1; return; } keo = 1; }
      e.preventDefault();
      var tam = nut.map(function (b) { return b.offsetLeft + b.offsetWidth / 2; }), n = nut.length - 1, k = 0;
      var p = Math.max(tam[0], Math.min(tam[n], x - tl.getBoundingClientRect().left - tl.clientLeft)); // tâm con trượt theo ngón tay
      while (k < n - 1 && p > tam[k + 1]) k++;
      var q = n ? (p - tam[k]) / (tam[k + 1] - tam[k]) : 0, w = nut[k].offsetWidth + (n ? (nut[k + 1].offsetWidth - nut[k].offsetWidth) * q : 0);
      o = { l: p - w / 2, r: tl.clientWidth - p - w / 2 };
      if (Math.abs(x - xt) > .5) { th.style.setProperty('--tl', x > xt ? '.3s' : '.1s'); th.style.setProperty('--tr', x > xt ? '.1s' : '.3s'); xt = x; } // mép đi trước bám tay, mép sau đuổi theo
      th.style.setProperty('--l', o.l.toFixed(1) + 'px'); th.style.setProperty('--r', o.r.toFixed(1) + 'px');
      if (gan !== k + Math.round(q)) { gan = k + Math.round(q); chon(gan); } // chữ dưới con trượt đổi màu theo
    }, { passive: false });
    var tha = function (huy) {
      if (keo !== 1) return; keo = -1;
      chon(cu); if (huy || gan === cu) { CMS.TabPhanDoan.CapNhat(tl); return; }
      var khoa = tl.getAttribute('data-khoa') || tl.getAttribute('aria-label') || '';
      if (khoa) CMS.TabPhanDoan.Nho[khoa] = { i: gan, sl: tl.scrollLeft, o: o };
      nut[gan].click(); // mọi việc của nút vẫn chạy như khi bấm
    };
    tl.addEventListener('touchend', function () { tha(); }, { passive: true });
    tl.addEventListener('touchcancel', function () { tha(true); }, { passive: true });
  },

  Luot: function (el, huong) {
    if (!el) return;
    el.classList.remove('tpd-pn'); el.classList.toggle('tpd-lon', el.offsetHeight > 700); el.style.setProperty('--d', huong < 0 ? -1 : 1);
    void el.offsetWidth; el.classList.add('tpd-pn');
    clearTimeout(el._tpdT);
    el._tpdT = setTimeout(function () { el.classList.remove('tpd-pn'); }, 760); // gỡ để không giữ lớp vẽ riêng
  }
};

// Chuyển từ Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Tab viên thuốc kèm danh sách trượt từng dòng.
 *   CMS.TabVienThuoc.Tao('#xep-hang', { ten: 'Chọn bảng xếp hạng', tab: ['Ra nhiều', 'Ra ít'], chon: 0, dong: function (i) { return ['<b>…</b>', …]; }, doi: function (i) { … } });
 * dong(i) trả về mảng HTML của từng dòng (đã mã hóa sẵn).
 */
CMS.TabVienThuoc = {
  Dem: 0,
  Tao: function (goc, opts) {
    var root = $(goc)[0], rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var uid = 'tvt' + (++CMS.TabVienThuoc.Dem);
    root.classList.add('tvt');
    root.innerHTML = '<div class="tvt-tabs" role="tablist" aria-label="' + opts.ten + '"><span class="tvt-pill" aria-hidden="true"></span>' +
      opts.tab.map(function (t) { return '<button class="tvt-tab" type="button" role="tab" aria-controls="' + uid + '">' + t + '</button>'; }).join('') + '</div><div class="tvt-panel" role="tabpanel" id="' + uid + '"></div>';
    var tabs = [].slice.call(root.querySelectorAll('.tvt-tab')), pill = root.querySelector('.tvt-pill'), panel = root.querySelector('.tvt-panel');
    var cur = opts.chon || 0, list = null;
    function movePill(animate) {
      var t = tabs[cur];
      if (!animate) pill.style.transition = 'none';
      pill.style.setProperty('--x', t.offsetLeft + 'px');
      pill.style.setProperty('--w', t.offsetWidth + 'px');
      if (!animate) { void pill.offsetWidth; pill.style.transition = ''; }
    }
    function make(i) {
      var ul = document.createElement('ul');
      ul.className = 'tvt-list';
      ul.innerHTML = opts.dong(i).map(function (r, k) { return '<li class="tvt-row" style="transition-delay:' + (k * 45) + 'ms">' + r + '</li>'; }).join('');
      return ul;
    }
    function mark() { tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === cur)); t.tabIndex = k === cur ? 0 : -1; }); }
    function select(i, focus) {
      if (i === cur && list) return;
      var dir = i > cur ? 1 : -1;
      cur = i; mark();
      if (focus) tabs[i].focus();
      movePill(true);
      var next = make(i), old = list;
      list = next;
      if (opts.doi) opts.doi(i);
      if (!old || rm) { if (old) old.remove(); panel.appendChild(next); panel.style.height = next.offsetHeight + 'px'; return; }
      Array.prototype.forEach.call(next.children, function (r) { r.style.transform = 'translateX(' + (dir * 70) + '%)'; r.style.opacity = '0'; });
      panel.appendChild(next);
      void next.offsetWidth;
      panel.style.height = next.offsetHeight + 'px';
      Array.prototype.forEach.call(next.children, function (r) { r.style.transform = ''; r.style.opacity = ''; });
      Array.prototype.forEach.call(old.children, function (r) { r.style.transform = 'translateX(' + (-dir * 60) + '%)'; r.style.opacity = '0'; });
      setTimeout(function () { old.remove(); }, 700);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); select((i + d + tabs.length) % tabs.length, true); }
      });
    });
    mark();
    list = make(cur); panel.appendChild(list); panel.style.height = list.offsetHeight + 'px';
    movePill(false);
    if (window.ResizeObserver) new ResizeObserver(function () { if (!root.isConnected) return; movePill(false); if (list) panel.style.height = list.offsetHeight + 'px'; }).observe(root);
    return { Chon: select };
  }
};

// Chuyển từ Lucian UX/UI Prompt #041 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#041
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Thanh tab dưới màn hình: nút tròn và khuyết trên mép thanh trượt tới tab đang chọn theo lực lò xo của bản gốc.
 *   var thanh = CMS.ThanhTabDuoi.Tao('#tabbar', { muc: [{ href: '#a', ten: 'A', icon: '<svg…>' }, { ten: 'Thêm', icon: '…', thuocTinh: 'data-more' }] });
 *   thanh.Chon(2);          // trượt tới tab thứ 3 (tính từ 0)
 *   thanh.Keo(1.4);         // đang vuốt trang: nút tròn đứng ở 40% quãng từ tab thứ hai sang tab thứ ba, biểu tượng nhô và chìm theo
 *   thanh.Tha(2, 3.5);      // thả tay: trượt nốt tới tab thứ 3 theo đúng đà của ngón tay (3.5 tab mỗi giây)
 * Mục có href là liên kết, không có href là nút. Bấm vào thì thanh trượt ngay, không chờ trang vẽ xong.
 */
CMS.ThanhTabDuoi = {
  Tao: function (goc, opts) {
    var root = $(goc)[0], muc = opts.muc;
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Khuyết tròn R=36 quanh nút, hai vai bo r=12; tâm khuyết ở x=1000 của hình rộng 2000
    var duong = 'M-2 0H954.75A12 12 0 0 1 966.06 8A36 36 0 0 0 1033.94 8A12 12 0 0 1 1045.25 0H2002';
    root.classList.add('ttd');
    root.innerHTML = '<span class="ttd-nen" aria-hidden="true"><svg class="ttd-hinh" viewBox="0 0 2000 130" preserveAspectRatio="xMidYMin slice"><path class="n" d="' + duong + 'V260H-2Z"/><path class="v" d="' + duong.replace('M-2 0', 'M-2 .5') + '"/></svg></span>' +
      '<span class="ttd-bong" aria-hidden="true"></span><ul class="ttd-tabs">' + muc.map(function (m) {
        var trong = '<span class="ttd-ic" aria-hidden="true">' + m.icon + '</span><span class="ttd-lab">' + m.ten + '</span>';
        return '<li>' + (m.href ? '<a class="ttd-tab" href="' + m.href + '" draggable="false">' + trong + '</a>' : '<button class="ttd-tab" type="button" ' + (m.thuocTinh || '') + '>' + trong + '</button>') + '</li>';
      }).join('') + '</ul>';
    var tabs = [].slice.call(root.querySelectorAll('.ttd-tab')), chay = [root.querySelector('.ttd-hinh'), root.querySelector('.ttd-bong')], nho = [];
    var x = 0, v = 0, target = 0, raf = 0, cur = -1, truoc = 0, du = 0, tam = null, lech = 0, luc = 0; // tam: tâm các tab, đo một lần lúc bắt đầu kéo
    function center(t) { return t.parentNode.offsetLeft + t.offsetWidth / 2; }
    function dat() { chay.forEach(function (e) { e.style.setProperty('--x', x.toFixed(2) + 'px'); }); } // đặt thẳng vào hai lớp di chuyển, cả thanh không phải tính lại kiểu dáng ở mỗi khung hình
    // Lò xo của bản gốc tính theo từng khung 60 hình/giây; màn hình nhanh hơn thì vẫn bước theo nhịp đó
    function step(now) {
      raf = 0;
      du += Math.min(64, now - truoc); truoc = now;
      while (du >= 16) { du -= 16.67; v += (target - x) * 0.16 - v * 0.42; x += v; }
      if (Math.abs(target - x) > 0.3 || Math.abs(v) > 0.3) { dat(); raf = requestAnimationFrame(step); }
      else { x = target; v = 0; dat(); }
    }
    function chon(i, nhay) {
      if (i < 0 || i >= tabs.length || tam) return; // đang kéo thì ngón tay quyết định
      tabs.forEach(function (t, k) { if (k === i) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
      target = center(tabs[i]);
      if (rm || nhay || cur < 0) { x = target; v = 0; dat(); }
      else if (!raf && target !== x) { truoc = performance.now(); du = 0; raf = requestAnimationFrame(step); }
      cur = i;
    }
    function keo(vt) {
      var dau = !tam; if (dau) { tam = tabs.map(center); root.classList.add('keo'); if (raf) { cancelAnimationFrame(raf); raf = 0; } }
      var a = Math.max(0, Math.min(tabs.length - 1, Math.floor(vt))), b = Math.min(tabs.length - 1, a + 1), den = tam[a] + (tam[b] - tam[a]) * (vt - a);
      if (dau) { lech = x - den; luc = performance.now(); } // bắt giữa lúc nút tròn còn đang trượt: nhập dần vào ngón tay, không nhảy
      x = den + lech * Math.exp((luc - performance.now()) / 70); v = 0; dat();
      tabs.forEach(function (t, k) { var n = Math.max(0, 1 - Math.abs(vt - k)); if (n === nho[k]) return; nho[k] = n; t.style.setProperty('--n', (n * n).toFixed(3)); t.classList.toggle('gan', n > .82); }); // nhô lên khi nút tròn đã tới sát, đổi màu khi đã nằm gọn trong nút
    }
    function tha(i, toc) {
      if (tam) {
        v = Math.abs(tam[i] - x) > 1 ? toc * Math.abs(tam[1] - tam[0]) / 60 : 0; tam = null; root.classList.remove('keo'); nho = [];
        tabs.forEach(function (t) { t.style.removeProperty('--n'); t.classList.remove('gan'); });
      }
      chon(i);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { if (muc[i].href) chon(i); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); tabs[(i + d + tabs.length) % tabs.length].focus(); }
      });
    });
    window.addEventListener('resize', function () { if (cur >= 0) chon(cur, true); });
    return { Chon: chon, Keo: keo, Tha: tha, DangChon: function () { return cur; } };
  }
};

// Chuyển từ Lucian UX/UI Prompt #228 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#228
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Viền thẻ sáng theo ngón tay (hoặc chuột) cho mọi thẻ trong một vùng.
 *   CMS.VienSang.Tao('#content', '.card');     // gọi một lần; thẻ vẽ thêm về sau cũng ăn
 * Thẻ phải có position: relative. Lớp sáng chỉ được thêm vào thẻ khi chạm tới và gỡ ra khi đã tắt.
 */
CMS.VienSang = {
  Tao: function (vung, chon) {
    var root = $(vung)[0], rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var p = { x: -500, y: -500 }, o = 0, oT = 0, raf = 0, last = 0, C = [], XA = 170;
    function gom() { // các thẻ quanh ngón tay
      var ds = [].slice.call(root.querySelectorAll(chon)).filter(function (el) { return el.offsetParent; });
      ds.forEach(function (el) {
        var r = el.getBoundingClientRect(), gan = p.x > r.left - XA && p.x < r.right + XA && p.y > r.top - XA && p.y < r.bottom + XA;
        if (gan && !el._vs) {
          var s = document.createElement('span'); s.className = 'vs'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<i class="vs-t"></i><span class="vs-v"><i></i></span>';
          el.insertBefore(s, el.firstChild); el._vs = s; C.push(el);
        }
      });
    }
    function apply() {
      C.forEach(function (el) {
        var r = el.getBoundingClientRect(), s = el._vs;
        s.style.setProperty('--cx', (p.x - r.left).toFixed(1) + 'px'); s.style.setProperty('--cy', (p.y - r.top).toFixed(1) + 'px'); s.style.setProperty('--o', o.toFixed(3));
      });
    }
    function frame(now) {
      raf = 0;
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
      o += (oT - o) * (rm ? 1 : Math.min(1, dt * (oT ? 8 : 2.5)));
      apply();
      if (Math.abs(oT - o) > 0.005) { raf = requestAnimationFrame(frame); return; }
      if (!oT) { o = 0; C.forEach(function (el) { if (el._vs) { el._vs.remove(); el._vs = null; } }); C = []; }
    }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function toi(x, y) { if (root.classList.contains('dang-vuot')) { tat(); return; } p = { x: x, y: y }; oT = 1; gom(); kick(); } // đang vuốt lật trang thì thôi, dành sức cho chuyển động
    function tat() { if (oT) { oT = 0; kick(); } }
    // touch* vẫn phát trong lúc cuộn trang (pointer* thì bị hủy), nên ánh sáng đi theo ngón tay cả khi đang vuốt
    root.addEventListener('touchstart', function (e) { toi(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    root.addEventListener('touchmove', function (e) { toi(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    root.addEventListener('touchend', tat, { passive: true }); root.addEventListener('touchcancel', tat, { passive: true });
    root.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') toi(e.clientX, e.clientY); }, { passive: true });
    root.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') tat(); });
  }
};

// Chuyển từ Lucian UX/UI Prompt #287 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#287
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Vòng điểm 0-100.
 *   CMS.VongDiem.Html(84, 'điểm')                 // chuỗi HTML, đặt vào đâu cũng được
 *   CMS.VongDiem.Chay(el, 0)                      // chạy hiệu ứng; tham số thứ hai là thứ tự, các vòng sau trễ hơn .1s
 */
CMS.VongDiem = {
  Html: function (diem, chu, them) {
    return '<div class="vdi" data-diem="' + diem + '"' + (them || '') + '><svg viewBox="0 0 54 54" aria-hidden="true"><circle class="t" cx="27" cy="27" r="23"/><circle class="f" cx="27" cy="27" r="23"/></svg><div class="vdi-so"><b>0</b>' + (chu ? '<small>' + chu + '</small>' : '') + '</div></div>';
  },
  Chay: function (el, k) {
    if (el._chay) return; el._chay = true;
    var v = Math.max(0, Math.min(100, +el.getAttribute('data-diem') || 0)), f = el.querySelector('.f'), b = el.querySelector('b');
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now() + (k || 0) * 100;
    if (!v) { f.style.opacity = 0; }
    f.style.transition = rm ? 'none' : 'stroke-dashoffset 1.1s cubic-bezier(.3,.9,.3,1) ' + ((k || 0) * .1) + 's';
    f.style.strokeDashoffset = (144.5 * (1 - v / 100)).toFixed(1);
    (function chay(now) {
      if (!el.isConnected) return;
      var q = rm ? 1 : Math.max(0, Math.min(1, (now - t0) / 1200)), e = 1 - Math.pow(1 - q, 3);
      b.textContent = Math.round(v * e);
      if (q < 1) requestAnimationFrame(chay);
    })(performance.now());
  }
};

// Chuyển từ Lucian UX/UI Prompt #436 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#436
if (typeof CMS === 'undefined') var CMS = {};

/**
 * Hỏi lại trước khi xóa.
 *   CMS.XacNhanXoa.Hoi({ tieuDe: 'Xóa bộ số này?', noiDung: 'Bộ 03 12 … sẽ bị bỏ khỏi danh sách.', xoa: function () { … } });
 * xoa() chạy khi tờ giấy đã rơi vào thùng, ngay trước lúc hộp thoại đóng. Bấm Hủy, bấm ra ngoài hoặc phím Esc thì không xóa gì.
 */
CMS.XacNhanXoa = {
  Dem: 0,
  Hoi: function (opts) {
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, uid = 'xnx' + (++CMS.XacNhanXoa.Dem), truoc = document.activeElement;
    var root = document.createElement('div'); root.className = 'xnx is-pre';
    root.innerHTML = '<div class="xnx-d" role="alertdialog" aria-modal="true" tabindex="-1" aria-labelledby="' + uid + 't" aria-describedby="' + uid + 'p"><div class="xnx-ic" aria-hidden="true">' +
      '<svg viewBox="0 0 32 32"><defs><clipPath id="' + uid + 'c"><rect x="-10" y="-30" width="52" height="40.5"/></clipPath></defs>' +
      '<g clip-path="url(#' + uid + 'c)"><g class="doc"><path d="M12.5 -1.5h5l3 3v8h-8z"/><path d="M14.5 3.5h3.5M14.5 6h3.5" stroke-width="1.2"/></g></g>' +
      '<g class="lid"><path d="M5.5 9.5h21"/><path d="M12.5 9V7a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 19.5 7v2"/></g>' +
      '<g class="bd"><path d="M8 10.5l1.3 14.6a2.4 2.4 0 0 0 2.4 2.2h8.6a2.4 2.4 0 0 0 2.4-2.2L24 10.5"/><path d="M13.5 15v7.5M18.5 15v7.5"/></g></svg></div>' +
      '<h3 id="' + uid + 't"></h3><p id="' + uid + 'p"></p><div class="xnx-bs"><button type="button" class="xnx-no">Hủy</button><button type="button" class="xnx-ok"></button></div></div>';
    var d = root.firstChild, no = root.querySelector('.xnx-no'), ok = root.querySelector('.xnx-ok'), busy = false;
    root.querySelector('h3').textContent = opts.tieuDe; root.querySelector('p').textContent = opts.noiDung; ok.textContent = opts.nut || 'Xóa';
    function later(fn, ms) { setTimeout(function () { if (root.isConnected) fn(); }, ms); }
    function dong() {
      root.classList.add('is-gone');
      later(function () { root.remove(); if (truoc && truoc.isConnected && truoc.focus) truoc.focus({ preventScroll: true }); }, rm ? 10 : 330);
    }
    function cancel() { if (busy) return; busy = true; dong(); }
    no.addEventListener('click', cancel);
    root.addEventListener('click', function (e) { if (e.target === root) cancel(); });
    root.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false }); // không cho cuộn trang phía sau
    ok.addEventListener('click', function () {
      if (busy) return;
      busy = true;
      [ok, no].forEach(function (b) { b.setAttribute('aria-disabled', 'true'); });
      root.classList.add('is-del');
      later(function () { dong(); opts.xoa(); }, rm ? 200 : 1350);
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); return; }
      if (e.key === 'Tab') {
        var a = document.activeElement;
        if (e.shiftKey && (a === no || a === d)) { e.preventDefault(); ok.focus({ preventScroll: true }); }
        else if (!e.shiftKey && a === ok) { e.preventDefault(); no.focus({ preventScroll: true }); }
      }
    });
    document.body.appendChild(root);
    void d.offsetWidth; root.classList.remove('is-pre');
    no.focus({ preventScroll: true });
  }
};
