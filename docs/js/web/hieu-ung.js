/* Hiệu ứng dùng chung của trang (không có dữ liệu, không có số liệu nào ở đây):
 *   VLHU.Quet(vung)                 sau mỗi lần vẽ lại: gắn con trượt, biểu đồ, vòng điểm, số lăn, thanh mọc khi vào tầm nhìn
 *   VLHU.Nho(slip) / VLHU.LatO(…)   các ô của bảng số lật (đổi chỉ số) hoặc loang từ ô vừa chạm (đổi số đang xem)
 *   VLHU.Bay(diem, dich)            quả bóng bay từ chỗ vừa chạm tới chỗ dich
 *   VLHU.VaoTrang(view, huong)      các khối đang thấy lướt vào lần lượt từ hướng vừa đi (1: từ phải, -1: từ trái)
 *   VLHU.KeoDong(goc, dong)         kéo bảng trượt xuống để đóng
 *   VLHU.Bao(loai, html, opts)      thông báo nở ra từ tai thỏ
 *   VLHU.Cuon(el, ngay)             cuộn tới một phần của trang; ngay: không trượt
 * Máy bật "Giảm chuyển động" thì mọi thứ hiện thẳng ở trạng thái cuối. */
var VLHU = (function ($) {
  'use strict';
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LO_XO = 'cubic-bezier(.34,1.45,.64,1)', EM = 'cubic-bezier(.2,.8,.2,1)';

  /* ------------------------------------------------ chạy khi phần tử vào tầm nhìn (một lần) */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); var f = e.target._thay; e.target._thay = null; if (f) f(e.target); });
  }, { rootMargin: '0px 0px -7% 0px', threshold: .01 }) : null;
  function KhiThay(el, fn) { if (!io) { fn(el); return; } el._thay = fn; io.observe(el); }

  /* ------------------------------------------------ biểu đồ chờ vẽ: HTML chỉ giữ chỗ, vào tầm nhìn mới dựng */
  var kho = {}, dem = 0;
  function Cho(kieu, opts, cao) { var id = 'bd' + (++dem); kho[id] = [kieu, opts]; return '<div class="bd" data-bd="' + id + '" data-tu-ve style="min-height:' + (cao || 260) + 'px"></div>'; }
  function dung(el) {
    var id = el.getAttribute('data-bd'), k = kho[id]; if (!k) return; delete kho[id];
    try { el._bd = CMS[k[0]].Tao(el, k[1]); } catch (e) { el.innerHTML = '<p class="note">Không vẽ được biểu đồ này.</p>'; }
  }

  /* ------------------------------------------------ quét lại sau khi vẽ */
  var SO_GON = /^[≈±+−×]?\s?\d[\d.,]*(\s?[/]\s?\d[\d.,]*)?[%đ]?$/;
  function Quet(vung) {
    var $v = $(vung);
    $v.find('.seg').addBack('.seg').each(function () { if (this.clientWidth) { CMS.TabPhanDoan.CapNhat(this); MoMep(this); } });
    $v.find('.heat').each(function () { MoMep(this); });
    $v.find('[data-bd]').each(function () { if (!this._cho) { this._cho = true; KhiThay(this, dung); } });
    $v.find('.vdi').each(function (i) { var k = i; if (!this._cho) { this._cho = true; KhiThay(this, function (el) { CMS.VongDiem.Chay(el, k % 6); }); } });
    $v.find('.rank, .meters, .stat, .ci-bd, .strip, .kpis, .slv, .ss2').each(function () { if (!this._cho) { this._cho = true; KhiThay(this, function (el) { el.classList.add('thay'); }); } });
    $v.find('.kpi b:not(.txt), .stat b, .ns-stats b, [data-lan]').each(function () {
      if (this._cho || this.children.length || !SO_GON.test(this.textContent) || this.textContent.length > 11) return;
      this._cho = true; var chu = this.textContent; if (rm) return;
      KhiThay(this, function (el) { CMS.SoLieuLan.Dat(el, chu); });
    });
    $v.find('.slip').each(function () { if (!this._cho) { this._cho = true; if (!this._lat) { tre(this); KhiThay(this, function (el) { el.classList.add('thay'); }); } } });
    CMS.DongThoiGian.Gan(vung);
  }
  // Dải cuộn ngang: mép nào còn nội dung thì mờ dần ở mép đó, cuộn tới đâu đổi tới đó
  function MoMep(el) {
    if (!el._mep) { el._mep = true; el.addEventListener('scroll', function () { MoMep(el); }, { passive: true }); }
    var con = el.scrollWidth - el.clientWidth, x = el.scrollLeft;
    el.classList.toggle('mo-mep', con > 2); if (con <= 2) return;
    el.style.setProperty('--mt', Math.max(0, Math.min(26, x)).toFixed(0) + 'px'); el.style.setProperty('--mp', Math.max(0, Math.min(26, con - x)).toFixed(0) + 'px');
  }
  function soCot(slip) { return getComputedStyle(slip).gridTemplateColumns.split(' ').length || 5; }
  // Bảng số lên màu theo đường chéo, từ góc trên bên trái
  function tre(slip) { var c = soCot(slip); [].forEach.call(slip.children, function (o, i) { o.style.setProperty('--tre', ((Math.floor(i / c) + i % c) * 26) + 'ms'); }); }

  /* ------------------------------------------------ lật ô bảng số */
  function Nho(slip) { return slip ? [].map.call(slip.children, function (o) { return [o.className, o.innerHTML]; }) : null; }
  // cu: kết quả của Nho() lấy trước khi vẽ lại; tu: số thứ tự ô vừa chạm (có thì loang từ ô đó, không có thì lật theo đường chéo)
  function LatO(slip, cu, tu) {
    if (!slip) return;
    slip._lat = true; slip.classList.add('thay', 'xong');
    if (rm || !cu || cu.length !== slip.children.length || !slip.animate) return;
    var c = soCot(slip), cao = window.innerHeight;
    [].forEach.call(slip.children, function (o, i) {
      var moi = [o.className, o.innerHTML], r = o.getBoundingClientRect();
      if ((moi[0] === cu[i][0] && moi[1] === cu[i][1]) || r.bottom < -40 || r.top > cao + 40) return; // ô không đổi hoặc ngoài tầm nhìn thì thôi
      o.className = cu[i][0]; o.innerHTML = cu[i][1];
      var h = Math.floor(i / c), k = i % c, t = tu >= 0 ? Math.hypot(h - Math.floor(tu / c), k - tu % c) * 42 : (h + k) * 24, loang = tu >= 0;
      if (tu >= 0) t = Math.min(t, 420);
      var doi = function () { if (!o.isConnected) return; o.className = moi[0]; o.innerHTML = moi[1]; };
      if (loang) {
        o.animate([{ transform: 'none' }, { transform: 'scale(.84)' }], { duration: 110, delay: t, easing: 'ease-in' }).onfinish = function () { doi(); o.animate([{ transform: 'scale(.84)' }, { transform: 'none' }], { duration: 420, easing: LO_XO }); };
      } else {
        o.animate([{ transform: 'perspective(320px) rotateX(0)' }, { transform: 'perspective(320px) rotateX(-90deg)' }], { duration: 150, delay: t, easing: 'cubic-bezier(.55,0,.9,.6)' }).onfinish = function () { doi(); o.animate([{ transform: 'perspective(320px) rotateX(90deg)' }, { transform: 'perspective(320px) rotateX(0)' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.3,1.25)' }); };
      }
    });
  }

  /* ------------------------------------------------ quả bóng bay */
  // tu: { x, y, r } trên màn hình; dich: phần tử .ball sẽ đứng ở đó; lech: quãng phần tử đích còn trượt tới (px, theo chiều dọc)
  function Bay(tu, dich, lech) {
    if (rm || !tu || !dich || !dich.animate) return;
    var r = dich.getBoundingClientRect(), y1 = r.top - (lech || 0), b = dich.cloneNode(true), k = Math.max(.2, tu.r * 2 / r.width);
    b.className += ' bay'; b.style.cssText = 'left:' + r.left + 'px;top:' + y1 + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    document.body.appendChild(b); dich.style.visibility = 'hidden';
    var dx = tu.x - r.left - r.width / 2, dy = tu.y - y1 - r.height / 2, cao = -Math.min(90, Math.abs(dy) * .25 + 24);
    b.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ') rotate(0)', easing: 'cubic-bezier(.3,.1,.6,1)' },
      { transform: 'translate(' + dx * .4 + 'px,' + (dy * .4 + cao) + 'px) scale(' + (k + 1) / 2 + ') rotate(' + (dx > 0 ? -200 : 200) + 'deg)', offset: .5, easing: 'cubic-bezier(.4,0,.3,1.2)' },
      { transform: 'translate(0,0) scale(1) rotate(' + (dx > 0 ? -360 : 360) + 'deg)' }
    ], { duration: 620 }).onfinish = function () { b.remove(); dich.style.visibility = ''; dich.animate([{ transform: 'scale(1.12,.9)' }, { transform: 'none' }], { duration: 320, easing: LO_XO }); };
  }

  /* ------------------------------------------------ chuyển mục: chỉ các khối đang thấy mới lướt vào, phần dưới đứng yên cho nhẹ máy */
  function VaoTrang(view, huong) {
    if (rm || !view || !view.animate) return;
    var goc = view.querySelector(':scope > .kct > .kct-real') || view, ds = [], cao = window.innerHeight;
    if (!goc.children.length) goc = view;
    (function gom(el, sau) { [].forEach.call(el.children, function (c) { if (ds.length > 7) return; var r = c.getBoundingClientRect(); if (r.top > cao || r.bottom < 0 || !r.height) return; if (sau < 2 && r.height > cao * 1.2 && c.children.length > 1 && !c.classList.contains('panel')) gom(c, sau + 1); else ds.push(c); }); })(goc, 0);
    ds.forEach(function (c, i) { c.animate([{ transform: 'translateX(' + huong * 34 + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: i * 48, easing: 'cubic-bezier(.3,1.3,.45,1)', fill: 'backwards' }); });
  }

  /* ------------------------------------------------ kéo bảng trượt xuống để đóng */
  function KeoDong(goc, dong) {
    var el = goc.querySelector('.sheet'), than = goc.querySelector('.sheet-body'), nen = goc.querySelector('.sheet-backdrop');
    if (!el || !window.matchMedia('(max-width: 860px)').matches) return;
    var y0 = 0, x0 = 0, dy = 0, t0 = 0, keo = 0; // keo: 0 chưa rõ, 1 đang kéo bảng, -1 đang cuộn nội dung
    el.addEventListener('touchstart', function (e) { if (e.touches.length > 1) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0; t0 = performance.now(); keo = e.target.closest('input, select') ? -1 : 0; }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (keo < 0) return;
      var d = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0);
      if (!keo) {
        if (Math.abs(d) < 6 && dx < 6) return;
        var trongThan = than.contains(e.target);
        if (d <= 0 || dx > d || (trongThan && than.scrollTop > 0)) { keo = -1; return; }
        keo = 1; y0 += d; el.classList.add('keo'); d = 0;
      }
      e.preventDefault(); dy = Math.max(0, d); el.style.transform = 'translate3d(0,' + dy + 'px,0)'; nen.style.opacity = Math.max(0, 1 - dy / el.offsetHeight);
    }, { passive: false });
    var tha = function () {
      if (keo !== 1) return; keo = 0;
      var v = dy / Math.max(1, performance.now() - t0); el.classList.remove('keo'); nen.style.opacity = '';
      if (dy > el.offsetHeight * .28 || (v > .55 && dy > 40)) { void el.offsetWidth; el.style.transform = ''; dong(); } else { void el.offsetWidth; el.style.transform = ''; }
    };
    el.addEventListener('touchend', tha); el.addEventListener('touchcancel', tha);
  }

  /* ------------------------------------------------ thông báo nở ra từ tai thỏ */
  function Bao(loai, html, opts) {
    opts = opts || {};
    var $t = $('<div class="toast ' + loai + '"><span class="t-ic"><i class="fa-solid fa-' + (loai === 'error' ? 'triangle-exclamation' : loai === 'success' ? 'check' : 'circle-info') + '" aria-hidden="true"></i></span><span class="t-tx">' + html + '</span></div>');
    if (opts.nut) $('<button type="button" class="t-nut"></button>').text(opts.nut).on('click', function (e) { e.stopPropagation(); dong(); opts.bam(); }).appendTo($t);
    $('#toasts .toast').each(function () { this._dong(); }); // mỗi lúc một thông báo, như phần mở rộng của tai thỏ
    $('#toasts').append($t);
    void $t[0].offsetWidth; $t.addClass('mo');
    var h = 0, dong = function () { clearTimeout(h); $t.removeClass('mo').addClass('out'); setTimeout(function () { $t.remove(); }, rm ? 10 : 420); };
    $t[0]._dong = dong; $t.on('click', dong);
    h = setTimeout(dong, opts.giu || (loai === 'error' ? 7000 : opts.nut ? 6000 : 4200));
    return dong;
  }

  /* ------------------------------------------------ các phần gập mở (details) co giãn chiều cao */
  $(document).on('click', 'details > summary', function (e) {
    var d = this.parentNode, sum = this;
    if (rm || !d.animate || e.target.closest('button, a, input, select')) return;
    e.preventDefault();
    var tu = d.offsetHeight, mo = d.open && !d._dong;
    if (d._an) { d._an.cancel(); }
    if (!mo) { d._dong = false; d.open = true; } else d._dong = true;
    d.classList.toggle('dang-dong', mo);
    var den = mo ? sum.offsetHeight + parseFloat(getComputedStyle(d).paddingTop) + parseFloat(getComputedStyle(d).paddingBottom) : d.offsetHeight;
    d.style.overflow = 'hidden';
    d._an = d.animate([{ height: tu + 'px' }, { height: den + 'px' }], { duration: Math.min(520, 260 + Math.abs(den - tu) * .25), easing: mo ? EM : 'cubic-bezier(.3,1.12,.4,1)' });
    d._an.onfinish = function () { if (mo) d.open = false; xongMo(); };
    d._an.oncancel = xongMo;
    function xongMo() { d.style.overflow = ''; d.classList.remove('dang-dong'); d._dong = false; d._an = null; if (d.open) Quet(d); }
  });

  // Cuộn cho el nằm ngay dưới thanh trên; ngay: tới luôn, không trượt
  function Cuon(el, ngay) {
    if (!el) return;
    var tb = document.querySelector('.topbar'), le = (tb ? tb.offsetHeight : 0) + 14;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - le), behavior: rm || ngay ? 'auto' : 'smooth' });
  }

  return { Quet: Quet, KhiThay: KhiThay, Cho: Cho, Nho: Nho, LatO: LatO, Bay: Bay, VaoTrang: VaoTrang, KeoDong: KeoDong, Bao: Bao, Cuon: Cuon, GiamChuyenDong: rm };
})(jQuery);
