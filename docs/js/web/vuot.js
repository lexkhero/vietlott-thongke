/* Vuốt ngang để lật trang: trang đi sát theo ngón tay, trang kế bên lộ dần từ mép; thả tay thì trôi tiếp đúng đà của ngón tay
 * rồi dừng êm. Chạm lại lúc trang còn đang trôi thì trang dừng dưới ngón tay, nên vuốt liền mấy trang không phải chờ.
 *
 *   var vuot = VLVuot.Tao(vung, {
 *     duoc: function (t) { … },       // cú chạm t này có được lật trang không (màn hình rộng, đang gõ phím thì không)
 *     hien: function () { … },        // phần tử của trang đang mở
 *     ke:   function (h) { … },       // phần tử của trang ở phía h (1: trang sau, -1: trang trước), đã cuộn sẵn tới chỗ của nó; hết trang thì null
 *     bam:  function (el) { … },      // vừa bắt đầu kéo, ngón tay đặt ở phần tử el
 *     di:   function (p) { … },       // đang kéo: phần đường đã đi, từ -1 đến 1 (dương là về phía trang sau)
 *     tha:  function (h, v) { … },    // vừa thả tay: sẽ sang trang h, 0 là quay về; v là tốc độ, tính bằng số trang mỗi giây
 *     xong: function (h) { … }        // đã dừng hẳn; h khác 0 thì đổi trang đang mở sang trang h
 *   });
 *   vuot.DangBan();                   // đang kéo hoặc đang trôi
 *   vuot.Dung();                      // có lệnh khác xen vào (bấm tab…): cho trang tới đích ngay, không chạy nốt
 *
 * vung: vùng nhận cú vuốt. Trang kế bên phải là một khung nằm cố định đè khít màn hình (CSS .trang.ke), được gắn lớp .lo khi lộ ra.
 * Lúc thả tay, chuyển động do bộ phận đồ họa của máy chạy (Web Animations) nên JavaScript có bận cũng không khựng.
 * Máy bật "Giảm chuyển động" thì thả tay là sang trang ngay. */
var VLVuot = (function () {
  'use strict';
  var NHO = .94, MO = .4;           // trang ở mép: nhỏ còn 94%, mờ còn 40%; vào giữa thì đủ cỡ, đủ nét
  var DO = 7;                       // đi quá 7px mới xét là vuốt ngang hay cuộn dọc
  var W0 = 17, CAN = .92, FPS = 60; // lò xo: độ cứng, độ cản (gần tới hạn nên dừng êm, không lắc)
  // Những chỗ tự dùng cú vuốt ngang của mình
  var RIENG = '.lc, .bdc-bars, .bdd-ch, .nm, input:not([type="checkbox"]), textarea, [data-khong-lat]';

  // Vị trí ở từng khung hình khi trôi từ tu tới den, nhận tiếp tốc độ v (px/giây) của ngón tay. Khung đầu đã đi được một nhịp.
  function LoXo(tu, v, den) {
    var a = [], p = tu, dt = 1 / (FPS * 4), k, max = Math.abs(den - tu) * W0 * 1.15 + 260;
    v = Math.max(-max, Math.min(max, v));
    do {
      for (k = 0; k < 4; k++) { v += (-W0 * W0 * (p - den) - 2 * CAN * W0 * v) * dt; p += v * dt; }
      a.push(p);
    } while (a.length < 48 && (Math.abs(p - den) > .4 || Math.abs(v) > 16));
    a.push(den);
    return a;
  }
  // Hết trang mà vẫn kéo: nặng tay dần như kéo dây cao su
  function CaoSu(d, W) { return (d < 0 ? -1 : 1) * W * (1 - 1 / (Math.abs(d) * .5 / W + 1)); }
  // Thả tay ở x với tốc độ v (px mỗi mili giây) thì sang trang nào: 1 trang sau, -1 trang trước, 0 quay về
  function Chon(x, v, W) {
    var toi = x + v * 170; // chỗ trang sẽ tới nếu trôi thêm một quãng theo đà
    return x < 0 && toi < -W * .4 && v < .15 ? 1 : x > 0 && toi > W * .4 && v > -.15 ? -1 : 0;
  }

  function Tao(vung, o) {
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = 0, H = 0, khoa = -1;    // khoa: 0 chưa rõ hướng, 1 đang lật trang, -1 không phải việc của mình
    var x0 = 0, y0 = 0, x = 0, goc = 0, dich = null, mau = [], cu = null, ke = {}, an = null, giu = false, san = false, chan = 0, canh = 0; // giu: ngón tay đang giữ trang giữa chừng; san: trang đã sẵn sàng để kéo

    function kieu(q, k) { // hình dáng trang lúc trang đang mở lệch q px; k: 0 trang đang mở, 1 trang sau, -1 trang trước
      var p = Math.min(1, Math.abs(q) / W), g = k ? p : ke[q < 0 ? 1 : -1] ? 1 - p : 1; // phía đó hết trang thì chỉ nhích đi, không thu nhỏ
      return { transform: 'translate3d(' + (q + k * W).toFixed(2) + 'px,0,0) scale(' + (NHO + (1 - NHO) * g).toFixed(4) + ')', opacity: (MO + (1 - MO) * g).toFixed(3) };
    }
    function dat(el, s) { el.style.transform = s.transform; el.style.opacity = s.opacity; }
    function ve(q) { dat(cu, kieu(q, 0)); if (ke[1]) dat(ke[1], kieu(q, 1)); if (ke[-1]) dat(ke[-1], kieu(q, -1)); }

    function batDau() {
      W = document.documentElement.clientWidth; H = window.innerHeight; cu = o.hien(); ke = {};
      cu.style.transformOrigin = '50% ' + (H / 2 - cu.getBoundingClientRect().top).toFixed(1) + 'px'; // thu nhỏ quanh giữa màn hình, không phải giữa trang dài
      cu.style.willChange = 'transform'; san = true;
    }
    function lay(h) { // trang phía h sắp lộ ra: đưa nó tới sát mép
      if (ke[h] !== undefined) return;
      var el = ke[h] = o.ke(h) || null; if (!el) return;
      dat(el, kieu(h * -.001, h)); el.classList.add('lo');
    }
    function don() { // mọi trang về trạng thái đứng yên
      [cu, ke[1], ke[-1]].forEach(function (el) {
        if (!el) return;
        el.style.transform = el.style.opacity = el.style.transformOrigin = el.style.willChange = ''; el.classList.remove('lo');
      });
      ke = {}; x = 0; san = false; vung.classList.remove('dang-vuot');
    }

    /* ------------------------------------------------ trôi tiếp sau khi thả tay */
    function troi(v, h) {
      var a = LoXo(x, v, -h * W), ds = [[cu, 0]];
      if (rm || !cu.animate || (!h && Math.abs(x) < .5)) { don(); o.xong(h); return; }
      [1, -1].forEach(function (k) { if (ke[k]) ds.push([ke[k], k]); });
      var w = ds.map(function (d) {
        return d[0].animate(a.map(function (q) { return kieu(q, d[1]); }), { duration: (a.length - 1) * 1000 / FPS, easing: 'linear', fill: 'forwards' });
      });
      an = { a: a, h: h, w: w };
      w[0].onfinish = function () { if (!an || an.w !== w) return; an = null; ngung(w); don(); o.xong(h); };
    }
    function ngung(w) { w.forEach(function (m) { m.onfinish = null; m.cancel(); }); }
    // Chạm lại lúc còn đang trôi: trang dừng ngay dưới ngón tay. Trang sắp tới được tính là trang đang mở, quãng còn lại đo từ nó.
    function bat() {
      var i = Math.min(an.a.length - 1, (an.w[0].currentTime || 0) * FPS / 1000), n = Math.floor(i), q = an.a[n], h = an.h, w = an.w;
      q += ((an.a[n + 1] == null ? q : an.a[n + 1]) - q) * (i - n);
      an = null; ngung(w); don(); if (h) o.xong(h);
      batDau(); x = q + h * W; if (x) lay(x < 0 ? 1 : -1); ve(x);
      giu = true;
    }

    // Từ chỗ chạm trở lên có gì tự cần cú vuốt ngang này không
    function vuong(el, dx) {
      for (; el && el !== vung; el = el.parentElement) {
        if (el.matches(RIENG)) return true;
        if (el.scrollWidth > el.clientWidth + 2) {
          var c = getComputedStyle(el).overflowX; // dải cuộn ngang còn chỗ cuộn về phía đó
          if ((c === 'auto' || c === 'scroll') && (dx < 0 ? el.scrollLeft + el.clientWidth < el.scrollWidth - 2 : el.scrollLeft > 2)) return true;
        } else if (el.classList.contains('tpd') && el.querySelector('[aria-pressed="true"]')) return true; // nhóm nút có con trượt kéo được
      }
      return false;
    }

    function duoi() { return document.elementFromPoint(x0, y0) || dich; } // đúng thứ nằm dưới điểm chạm (có máy nhận sang nút ở gần đó)
    function cham(e) {
      if (e.touches.length > 1) { tha(e, true); khoa = -1; return; }
      var t = e.touches[0];
      chan = 0; khoa = o.duoc(t) ? 0 : -1; if (khoa) return;
      if (an) bat();
      x0 = t.clientX; y0 = t.clientY; dich = e.target; mau = [];
    }
    function keo(e) {
      if (khoa < 0) return;
      var t = e.touches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (!khoa) {
        // Mới nhích mà đã nghiêng về chiều ngang: cho máy tách trang thành lớp riêng trước, tới lúc trang chạy thật thì không vấp
        if (!san && Math.abs(dx) > 2 && Math.abs(dx) > Math.abs(dy) * 1.5 && !vuong(duoi(), dx)) { batDau(); lay(dx < 0 ? 1 : -1); }
        if (Math.abs(dx) < DO && Math.abs(dy) < DO) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.15 || vuong(duoi(), dx)) { buong(); return; }
        khoa = 1; x0 += dx < 0 ? -DO : DO; dx = t.clientX - x0; // bỏ quãng dò hướng để trang không nhảy một bước
        if (!san) batDau();
        vung.classList.add('dang-vuot'); goc = x; giu = false; o.bam(dich);
        // Phần tử đang chạm mà bị vẽ lại giữa chừng thì iPhone không báo nhấc tay nữa: tự thả để trang không bị treo
        canh = setInterval(function () { if (!dich.isConnected) tha({ timeStamp: performance.now() }); }, 120);
      }
      if (e.cancelable) e.preventDefault(); // đã là lật trang thì không cho cuộn dọc xen vào (vừa cuộn xong còn đang trượt thì máy không cho chặn, vẫn lật được)
      var q = goc + dx, luc = e.timeStamp;
      if (q) lay(q < 0 ? 1 : -1);
      x = q && !ke[q < 0 ? 1 : -1] ? CaoSu(q, W) : Math.max(-W, Math.min(W, q));
      ve(x); // đặt ngay trong sự kiện chạm, không hẹn sang khung hình sau, để trang không trễ hơn ngón tay một nhịp
      mau.push([luc, x]); while (mau.length > 2 && luc - mau[0][0] > 90) mau.shift();
      o.di(ke[x < 0 ? 1 : -1] ? -x / W : 0);
    }
    function buong() { khoa = -1; if (san && !giu) don(); if (giu) { giu = false; chan = performance.now() + 350; troi(0, 0); } } // không phải lật trang: trang đang bị giữ thì cho trôi nốt
    function tha(e, huy) {
      if (khoa === 0) buong();
      if (khoa !== 1) return;
      khoa = -1; clearInterval(canh); chan = performance.now() + 350;
      var n = mau.length, v = 0;
      if (!huy && n > 1 && e.timeStamp - mau[n - 1][0] < 80 && mau[n - 1][0] > mau[0][0]) v = (mau[n - 1][1] - mau[0][1]) / (mau[n - 1][0] - mau[0][0]);
      var h = huy ? 0 : Chon(x, v, W); if (h && !ke[h]) h = 0;
      o.tha(h, -v * 1000 / W);
      troi(v * 1000, h);
    }
    vung.addEventListener('touchstart', cham, { passive: true });
    vung.addEventListener('touchmove', keo, { passive: false });
    vung.addEventListener('touchend', function (e) { tha(e); }, { passive: true });
    vung.addEventListener('touchcancel', function (e) { tha(e, true); }, { passive: true });
    // Cú chạm đã dùng để lật hay để giữ trang thì không được tính là bấm
    vung.addEventListener('click', function (e) { if (performance.now() < chan) { e.preventDefault(); e.stopPropagation(); } }, true);

    return {
      DangBan: function () { return khoa === 1 || giu || !!an; },
      Dung: function () {
        if (khoa === 1 || giu) { khoa = -1; giu = false; clearInterval(canh); don(); o.tha(0, 0); o.xong(0); }
        if (an) { var h = an.h; ngung(an.w); an = null; don(); o.xong(h); }
      }
    };
  }
  return { Tao: Tao, LoXo: LoXo, CaoSu: CaoSu, Chon: Chon };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = VLVuot;
