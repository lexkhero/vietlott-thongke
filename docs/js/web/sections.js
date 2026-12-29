/* Thống kê Vietlott - các màn hình phân tích: Phân tích, Đề xuất bộ số, Tối ưu nhiều vé, Kiểm chứng, Xác suất & tiền thưởng.
 * Đăng ký vào app.js qua window.VLUI. Dữ liệu lấy qua /api/... (shim.js tính ngay trên máy từ các engine trong js/engine.js). */
(function ($) {
  'use strict';
  var U = window.VLUI, S = U.S, VL = window.VL;
  var esc = U.esc, pad2 = U.pad2, pad5 = U.pad5, fi = U.fi, fd = U.fd, fpct = U.fpct, fprob = U.fprob, fdate = U.fdate;
  var money = U.money, moneyShort = U.moneyShort, ballsHtml = U.ballsHtml, head = U.head, badge = U.badge;

  // Trạng thái riêng của các mục này (giữ khi chuyển mục)
  var X = {
    tab: 'tan-suat', win: 0, unit: 'year', explore: null,
    strat: 'rare', count: 5, seed: 1, diversify: true, useW: false, weights: {}, prop: null,
    budget: 100000, pfStrat: 'rare', pfSeed: 1, pf: null, curve: 'ensemble', luu: null, moLuu: false
  };
  var PICKS_KEY = 'vietlott-picks';

  /* ============================================================ tiện ích */
  var term = U.term, qm = U.qm, howto = U.howto, lv = U.lv;
  function pv(p) { return p == null ? '–' : p < 0.0001 ? '< 0,01%' : fpct(p); }
  function zf(z) { return (z >= 0 ? '+' : '−') + fd(Math.abs(z), 2); }
  function zCls(z) { return z >= 2 ? 'pos' : z <= -2 ? 'neg' : ''; }
  function ratio(x) { return fd(x * 100, x >= 0.1 ? 0 : 1) + '%'; }
  // Số liệu kỹ thuật: chỉ hiện khi bật "Hiện thêm số liệu kỹ thuật"
  function tech(html) { return '<span class="tech">' + html + '</span>'; }
  // Tỷ lệ so với giá vé -> số tiền nhận lại trên một vé 10.000đ (làm tròn 100đ)
  function back(r) { return money(Math.round(r * 100) * 100); }
  // Lãi/lỗ (roi = −0,86 nghĩa là lỗ 86%) -> số tiền thu về khi bỏ ra 100.000đ (làm tròn 1.000đ)
  function thuVe(roi) { return money(Math.max(0, Math.round((1 + roi) * 100)) * 1000); }
  // Mức "dễ gặp nếu quay ngẫu nhiên" nói bằng lời (p đã hiệu chỉnh)
  function chance(p) { return p == null ? '–' : p >= 0.2 ? 'thường gặp' : p >= 0.05 ? 'khá thường gặp' : p >= 0.01 ? 'ít gặp' : 'hiếm gặp'; }
  function kpi(k, v, sub, cls) { return '<div class="kpi ' + (cls || '') + '"><span class="k">' + k + '</span><b' + (/txt/.test(cls || '') ? ' class="txt"' : '') + '>' + v + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; }
  function fact(k, v, cls, phu) { return '<div class="fact' + (cls ? ' ' + cls : '') + '"><span class="k">' + k + '</span><span class="v">' + v + '</span>' + (phu ? '<small>' + phu + '</small>' : '') + '</div>'; }
  // heads: chuỗi hoặc { h, r: canh phải, t: số liệu kỹ thuật, k: cột kết luận (trên điện thoại nằm góc phải của thẻ) }; ô: html hoặc { v: html, c: lớp css }
  // kieu (cách xếp thẻ trên điện thoại): 'hai' hai cột, 'gon' vẫn là bảng, 'nhan1' cột đầu cũng cần nhãn
  function table(heads, rows, cls, kieu) {
    var hs = heads.map(function (h) { return typeof h === 'string' ? { h: h } : h; }), coKl = hs.some(function (h) { return h.k; });
    var loai = (kieu || '') + (hs[0].h === 'Số' && kieu !== 'gon' ? ' bong' : '');
    var lopO = function (h, them) { return ((h.r ? 'r ' : '') + (h.t ? 'tech ' : '') + (h.k ? 'kl ' : '') + (them || '')).trim(); };
    return '<div class="table-wrap' + (cls ? ' ' + cls : '') + '"><table class="data' + (loai ? ' ' + loai : '') + '"><thead><tr>' +
      hs.map(function (h) { var c = lopO(h); return '<th' + (c ? ' class="' + c + '"' : '') + '>' + esc(h.h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) {
        var ten = String(r[0] != null && typeof r[0] === 'object' ? r[0].v : r[0]).replace(/<[^>]+>/g, '');
        return '<tr' + (coKl ? ' class="co-kl' + (ten.length > 25 ? ' dai' : '') + '"' : '') + '>' + r.map(function (c, i) {
          var o = c != null && typeof c === 'object', cc = lopO(hs[i] || {}, o && c.c ? c.c : '');
          return '<td' + (cc ? ' class="' + cc + '"' : '') + '>' + (o ? c.v : c) + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  function seg(name, items, cur, ten) {
    return '<div class="seg" role="group" data-khoa="' + name + '" aria-label="' + esc(ten || '') + '">' + items.map(function (it) {
      return '<button type="button" data-seg="' + name + '" data-v="' + it[0] + '" aria-pressed="' + (String(it[0]) === String(cur)) + '">' + esc(it[1]) + '</button>';
    }).join('') + '</div>';
  }
  function meter(label, pct, hint, i) {
    return '<div class="meter" style="--i:' + (i || 0) + '"' + (hint ? ' data-tip="' + esc(hint) + '"' : '') + '><span class="m-l">' + esc(label) + '</span><span class="m-t"><span class="m-f" style="width:' +
      (pct * 100).toFixed(1) + '%"></span></span><span class="m-v">' + fd(pct * 100, 0) + '</span></div>';
  }
  // Bảng số dạng phiếu; bấm ô mở hồ sơ của số (app.js)
  function grid(cells) {
    return '<div class="slip">' + cells.map(function (c) {
      return '<div class="cell ' + (c.cls || '') + '" tabindex="0" role="button" data-num="' + c.n + '" data-tip="' + esc(c.tip || '') + '"><span class="c-n">' + pad2(c.n) + '</span><span class="c-v">' + c.val + '</span></div>';
    }).join('') + '</div>';
  }
  var HEAT_LEGEND = '<div class="legend"><span><span class="sw" style="background:var(--cold-2)"></span>Thấp hơn hẳn</span><span><span class="sw" style="background:var(--cold-1)"></span>Thấp hơn</span>' +
    '<span><span class="sw" style="background:var(--mid)"></span>Gần trung bình</span><span><span class="sw" style="background:var(--hot-1)"></span>Cao hơn</span><span><span class="sw" style="background:var(--hot-2)"></span>Cao hơn hẳn</span></div>';
  function numList(title, arr, txt) {
    return '<section class="panel"><h3>' + title + '</h3><div class="mini-list" style="margin-top:12px">' + arr.map(function (r) {
      return '<div class="mini-row"><button type="button" class="num-btn" data-num="' + r.n + '" aria-label="Hồ sơ số ' + pad2(r.n) + '">' + U.ball(r.n, 'sm') + '</button><span>' + txt(r) + '</span></div>';
    }).join('') + '</div></section>';
  }
  function more(title, html, mo) { return '<details class="more"' + (mo ? ' open' : '') + '><summary><span>' + esc(title) + '</span>' + U.MUI + '</summary><div class="noi">' + html + '</div></details>'; }
  // Bảng dài: hiện sẵn n dòng đầu, các dòng còn lại nằm trong phần gập
  function gapBang(heads, rows, n, ten, kieu) { return table(heads, rows.slice(0, n), '', kieu) + (rows.length > n ? more('Xem thêm ' + (rows.length - n) + ' ' + ten, table(heads, rows.slice(n), '', kieu)) : ''); }
  // "1,1 triệu đồng" -> "1,1 triệu" cho ô hẹp
  function gon(t) { return t.replace(/ đồng$/, ''); }

  // Tải dữ liệu cho một phần của trang (trang đang mở hoặc trang kế bên đang vẽ sẵn); bỏ kết quả nếu trong lúc chờ đã đổi loại vé, phạm vi
  // hoặc trang đã vẽ lại. Đang lật trang thì chờ trang đứng yên rồi mới đưa nội dung vào.
  // Lần đầu hiện khung chờ; các lần sau giữ nội dung cũ (mờ đi) tới khi có nội dung mới để trang không giật.
  function load(urls, sel, render, kieu) {
    var code = S.game, last = S.last, list = $.isArray(urls) ? urls : [urls], $s = $(sel);
    var co = $s.children().length > 0 && !$s.children('.kct.is-loading').length, lan = ($s.data('lan') || 0) + 1;
    $s.data('lan', lan);
    if (co) $s.addClass('loading'); else $s.html(CMS.KhungChoTai.Html(kieu || 'the'));
    return $.when.apply($, list.map(function (u) { return U.getJson(u); })).done(function () {
      var kq = arguments;
      U.khiRanh(function () {
        if (!$s[0] || !$s[0].isConnected || $s.data('lan') !== lan) return;
        if (S.game !== code || S.last !== last) { U.cuTrang($s[0]); return; }
        var html;
        try { html = render.apply(null, kq); } catch (e) { html = '<div class="alert error">Không hiển thị được mục này: ' + esc(e.message) + '</div>'; }
        if (co) $s.html('<div class="fade-in">' + html + '</div>'); else CMS.KhungChoTai.Thay($s[0], html);
        $s.removeClass('loading'); VLHU.Quet($s);
      });
    }).fail(function (m) {
      if ($s.data('lan') !== lan) return;
      if (!$s.closest('.hien').length) U.cuTrang($s[0]); // trang đang ẩn: lúc mở tới tự thử lại
      $s.removeClass('loading').html('<div class="alert error">' + esc(m) + ' <button type="button" class="btn btn-light btn-sm" data-retry="1">' + U.fa('rotate') + 'Thử lại</button></div>');
    });
  }

  // Mỗi dòng một giá trị kèm khoảng dao động, có vạch mốc dọc. rows: [{ label, v, lo, hi, hl, tip }]. Màn hình hẹp thì tên nằm trên vạch để không bị cắt chữ
  function ciChart(rows, ref, opt) {
    opt = opt || {};
    var W = U.chartW(1), hep = W < 480, rowH = hep ? 42 : 27, L = hep ? 7 : Math.min(250, Math.round(W * 0.34)), R = hep ? 7 : 60, T = 4, B = 24, H = T + B + rows.length * rowH;
    var lo = ref, hi = ref;
    rows.forEach(function (r) { lo = Math.min(lo, r.lo); hi = Math.max(hi, r.hi); });
    if (opt.band) { lo = Math.min(lo, opt.band[0]); hi = Math.max(hi, opt.band[1]); }
    var pad = (hi - lo) * 0.04 || 0.01; lo -= pad; hi += pad;
    var px = function (x) { return L + (W - L - R) * (x - lo) / (hi - lo); }, fmt = opt.fmt || function (t) { return fd(t, 2); };
    var s = '<svg class="ci-bd" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt.title || 'Biểu đồ') + '">';
    var nen = function (y, h, bo) { // dải "95% người chọn bừa" và vạch mốc
      return (opt.band ? '<rect class="band" rx="' + bo + '" x="' + px(opt.band[0]).toFixed(1) + '" y="' + y + '" width="' + (px(opt.band[1]) - px(opt.band[0])).toFixed(1) + '" height="' + h + '"/>' : '') +
        '<line class="ref" x1="' + px(ref).toFixed(1) + '" x2="' + px(ref).toFixed(1) + '" y1="' + y + '" y2="' + (y + h) + '"/>';
    };
    if (!hep) s += nen(T, rows.length * rowH, 8);
    rows.forEach(function (r, i) {
      var y0 = T + i * rowH, y = y0 + (hep ? 29 : rowH / 2), yt = y0 + (hep ? 15 : rowH / 2 + 4.5);
      s += '<g class="' + (r.hl ? 'hl' : '') + '">' + (hep ? nen(y0 + 21, 16, 5) : '') + '<text class="nhan" x="' + (hep ? L : L - 14) + '" y="' + yt + '" text-anchor="' + (hep ? 'start' : 'end') + '">' + esc(r.label) + '</text><text class="gt" x="' + W + '" y="' + yt + '" text-anchor="end">' + fmt(r.v) + '</text>' +
        '<g class="nhom" style="--i:' + i + ';--tu:' + (px(ref) - px(r.v)).toFixed(1) + 'px"><line class="ci" x1="' + px(r.lo).toFixed(1) + '" x2="' + px(r.hi).toFixed(1) + '" y1="' + y + '" y2="' + y + '"/><circle class="dot" r="6" cx="' + px(r.v).toFixed(1) + '" cy="' + y + '"/></g>' +
        '<rect class="hit" x="0" y="' + y0 + '" width="' + W + '" height="' + rowH + '" data-tip="' + esc(r.tip || '') + '"/></g>';
    });
    [lo + pad, hi - pad].forEach(function (t, j) { s += '<text class="tick" x="' + px(t) + '" y="' + (H - 6) + '" text-anchor="' + (j ? 'end' : 'start') + '">' + fmt(t) + '</text>'; });
    return s + '<text class="tick" x="' + px(ref) + '" y="' + (H - 6) + '" text-anchor="middle">' + fmt(ref) + '</text></svg>';
  }

  /* ============================================================ TỔNG QUAN: 4 ô tình trạng có hình minh họa, dải kỳ chia giải */
  function ring(frac, cls, inner) {
    var r = 22, c = 2 * Math.PI * r;
    return '<svg viewBox="0 0 56 56" aria-hidden="true"><circle class="g-track" cx="28" cy="28" r="' + r + '"/><circle class="g-val ' + (cls || '') + '" cx="28" cy="28" r="' + r +
      '" style="--het:' + (c * frac).toFixed(1) + '" stroke-dasharray="' + (c * frac).toFixed(1) + ' ' + (c + 1).toFixed(1) + '" transform="rotate(-90 28 28)"/>' + (inner || '') + '</svg>';
  }
  function gonTien(v) { return v >= 1e9 ? fd(v / 1e9, 1) + ' tỷ' : fi(Math.round(v / 1e6)) + ' triệu'; }
  function dots(list, cols) { return '<div class="dots" style="--c:' + (cols || 8) + '">' + list.map(function (c, i) { return '<i class="' + c + '" style="--i:' + i + '"></i>'; }).join('') + '</div>'; }
  // Một ô tình trạng; toi: mục mở ra khi bấm vào ô (nút ? trong ô vẫn bấm riêng được)
  function stat(vis, k, b, small, toi, tenToi) { return '<div class="stat">' + (toi ? '<a class="phu" href="#' + toi + '" aria-label="' + esc(tenToi) + '"></a>' : '') + '<div class="stat-vis">' + vis + '</div><span class="k">' + k + '</span><b>' + b + '</b><small>' + small + '</small></div>'; }
  function overviewExtra(ins, pr) {
    var bt = ins.backtest, q = ins.quality, ts = ins.tests, out = { roll: '', stats: '' };
    var st = pr.forecast && pr.forecast.rolldown;
    if (st && st.pending) {
      var rn = U.game().next && U.game().next.roll, at = new Date(st.rollDate + 'T' + st.rollTime + ':00').getTime(), rs = pr.forecast.rollStats || {};
      out.roll = '<div class="rollbar"><div class="rb-cd"><b data-cd="' + at + '" data-cd-text>…</b><small>nữa tới kỳ chia giải</small></div>' +
        '<h3>' + esc(st.rollTime.replace(':00', 'h')) + ' ngày ' + fdate(st.rollDate) + ' (kỳ #' + pad5(st.rollNo) + ') ' + qm('chia-giai', 'Kỳ chia giải') + '</h3>' +
        '<p>Độc Đắc đã vượt ' + moneyShort(st.over) + ' mà chưa ai trúng. Nếu tới kỳ đó vẫn không ai trúng, toàn bộ ' + (rn ? 'khoảng ' + moneyShort(rn.jackpot) : 'Độc Đắc') + ' được chia cho các giải Nhất đến Năm.' +
        (rn ? ' Tính trung bình một vé 10.000đ nhận lại khoảng <b>' + money(Math.round(rn.net / 100) * 100) + '</b> sau thuế, bộ ít người chọn khoảng <b>' + money(Math.round(rn.quiet / 100) * 100) + '</b>.' : '') + '</p><div class="nut-hang">' +
        '<a class="btn btn-light btn-sm" href="#xac-suat">' + U.fa('coins') + 'Xem chi tiết</a><a class="btn btn-light btn-sm" href="#de-xuat">' + U.fa('wand-magic-sparkles') + 'Đề xuất bộ số</a></div></div>';
    }
    var okChecks = q.checks.filter(function (c) { return c.ok; }).length, h = '';
    h += stat(ring(q.errors ? okChecks / q.checks.length : 1, q.errors ? '' : 'good', q.errors ? '' : '<path class="g-check" d="M19 28.5 25.5 34.5 37.5 22"/>'),
      'Chất lượng dữ liệu', q.errors ? fi(q.errors) + ' lỗi' : okChecks + '/' + q.checks.length, q.errors ? 'cần xem lại dữ liệu' : 'phép kiểm tra đạt; ' + fi(q.draws) + ' kỳ, không thiếu kỳ nào' + (q.warnings ? '; ' + q.warnings + ' điểm cần xem' : ''));
    if (ts) {
      var flagged = ts.flaggedItems || [], list = [];
      for (var i = 0; i < ts.total; i++) list.push(i < ts.total - flagged.length ? 'ok' : (flagged[i - ts.total + flagged.length].level || 'watch'));
      h += stat(dots(list), 'Độ ngẫu nhiên ' + qm('kiem-tra', 'Phép kiểm tra độ ngẫu nhiên'), (ts.total - flagged.length) + '/' + ts.total,
        flagged.length ? 'phép bình thường. Cần theo dõi: ' + esc(flagged[0].question) : 'phép bình thường trên toàn bộ lịch sử', 'phan-tich', 'Mở mục Phân tích');
    }
    var fk = ins.forecast;
    if (fk) h += stat(ring(1 - Math.min(1, fk.jackpot.err / fk.jackpot.simple), 'gold'), 'Dự báo ' + (S.game === '535' ? 'Độc Đắc' : 'jackpot') + ' thường lệch ' + qm('uoc-tinh', 'Số dự báo'), gonTien(fk.jackpot.median), 'thử trên ' + fi(fk.draws) + ' kỳ; sát hơn ' + fd(fk.jackpot.simple / fk.jackpot.err, 1) + ' lần so với cộng mức tăng thường thấy', 'kiem-chung', 'Mở mục Kiểm chứng');
    if (bt) {
      var real = bt.strategies.filter(function (s) { return s.id !== 'random'; }), sig = bt.significant || [];
      h += stat(dots(real.map(function (s) { return sig.indexOf(s.id) >= 0 || sig.indexOf(s.name) >= 0 ? 'watch' : 'off'; })), 'Cách chọn số hơn chọn bừa ' + qm('kiem-chung', 'Kiểm chứng'),
        sig.length + '/' + real.length, 'cách, thử trên ' + fi(bt.draws) + ' kỳ đã quay, so với ' + fi(bt.sims) + ' người chọn bừa', 'kiem-chung', 'Mở mục Kiểm chứng');
    }
    out.stats = h;
    return out;
  }
  function loadOverviewExtra() {
    var code = S.game, $o = $('#ov-stats');
    $.when(U.getJson('/api/insight?game=' + code), U.getJson('/api/prob?game=' + code)).done(function (ins, pr) {
      U.khiRanh(function () {
        if (!$o[0] || !$o[0].isConnected) return;
        if (S.game !== code) { U.cuTrang($o[0]); return; }
        var o;
        try { o = overviewExtra(ins, pr); } catch (e) { o = { roll: '', stats: '' }; }
        $('#ov-roll').html(o.roll ? '<div class="fade-in">' + o.roll + '</div>' : '');
        $o.html(o.stats); VLHU.Quet($o);
      });
    }).fail(function () { $o.remove(); });
  }

  /* ============================================================ PHÂN TÍCH */
  var TABS = [['tan-suat', 'Số lần ra'], ['chu-ky', 'Chu kỳ'], ['cau-truc', 'Dạng kết quả'], ['thoi-gian', 'Thời gian'], ['nhom-so', 'Nhóm số'], ['kiem-dinh', 'Kiểm tra ngẫu nhiên']];
  U.render['phan-tich'] = function () { return '<div class="tabs">' + seg('tab', TABS, X.tab, 'Phần phân tích') + '</div><div id="px-body"></div>'; };
  function loadAnalysis() {
    load('/api/explore?game=' + S.game + '&last=' + S.last, '#px-body', function (x) { X.explore = x; return analysisTab(x); }, 'so');
  }
  function analysisTab(x) {
    if (x.error) return '<div class="alert error">' + esc(x.error) + ' Hãy chọn phạm vi rộng hơn.</div>';
    return ({ 'tan-suat': tabFreq, 'chu-ky': tabCycle, 'cau-truc': tabStruct, 'thoi-gian': tabTime, 'nhom-so': tabGroups, 'kiem-dinh': tabTests }[X.tab] || tabFreq)(x);
  }

  function tabFreq(x) {
    var f = x.freq, W = x.window.draws, p0 = f.expectedRate;
    if (X.win && f.windows.indexOf(X.win) < 0) X.win = 0;
    var w = X.win, n = w || W, e = n * p0, val = function (r) { return w ? r.w[w].c : r.all; }, zz = function (r) { return w ? r.w[w].z : r.z; };
    var wins = [[0, 'Toàn bộ']].concat(f.windows.slice().reverse().map(function (v) { return [v, v + ' kỳ']; }));
    var cells = f.rows.map(function (r) {
      return { n: r.n, val: fi(val(r)) + ' lần', cls: U.heatClass(zz(r)), tip: '<b>Số ' + pad2(r.n) + '</b><br>' + fi(val(r)) + ' lần trong ' + fi(n) + ' kỳ, trung bình ' + fd(e, 1) + ' lần<br>' + (val(r) >= e ? 'Nhiều hơn' : 'Ít hơn') + ' trung bình: ' + lv(zz(r)) };
    });
    var by = f.rows.slice().sort(function (a, b) { return zz(b) - zz(a) || a.n - b.n; });
    var tr = f.rows.slice().sort(function (a, b) { return b.trendZ - a.trendZ; }), tw = f.trendWindow, te = tw * p0;
    var cnt = function (r) { return '<b class="num">' + fi(val(r)) + ' lần</b> <span class="muted">' + (val(r) >= e ? 'hơn' : 'kém') + ' trung bình ' + fd(Math.abs(val(r) - e), 0) + ' lần</span>' + tech(' <span class="muted">(' + zf(zz(r)) + 'σ)</span>'); };
    var tz = function (r) { var c = r.w[tw] ? r.w[tw].c : 0; return '<b class="num">' + fi(c) + ' lần trong ' + tw + ' kỳ</b> <span class="muted">trung bình ' + fd(te, 1) + '</span>' + tech(' <span class="muted">(' + zf(r.trendZ) + 'σ)</span>'); };
    var h = howto('Mỗi ô là một số. Ô đỏ: ra nhiều hơn ' + term('trung-binh', 'mức trung bình') + ', ô xanh: ra ít hơn; màu càng đậm là ' + term('lech', 'lệch càng nhiều') +
      '. Chọn "100 kỳ", "50 kỳ"… để chỉ xét các kỳ gần đây. Bấm vào một ô để xem hồ sơ của số. Số đang ' + term('nong-lanh', 'nóng hay lạnh') + ' không ra nhiều hơn ở kỳ sau.');
    h += '<section class="panel">' + head('Số lần ra ' + (w ? 'trong ' + w + ' kỳ gần nhất' : 'trong toàn bộ phạm vi'), 'Mỗi kỳ, một số có ' + fpct(p0) + ' cơ hội được quay trúng, nên trong ' + fi(n) + ' kỳ mỗi số ra trung bình ' + fd(e, 1) + ' lần.', seg('win', wins, w, 'Khoảng thời gian')) +
      grid(cells) + HEAT_LEGEND + '</section>';
    h += '<div class="grid-2">' + numList('Ra nhiều nhất', by.slice(0, 5), cnt) + numList('Ra ít nhất', by.slice(-5).reverse(), cnt) + '</div>';
    if (f.rows[0].w[tw]) h += '<div class="grid-2">' + numList(tw + ' kỳ gần đây ra nhiều hơn trước', tr.slice(0, 5), tz) + numList(tw + ' kỳ gần đây ra ít hơn trước', tr.slice(-5).reverse(), tz) + '</div>';
    h += '<p class="note">So ' + tw + ' kỳ gần nhất với phần lịch sử còn lại, sau khi đã tính việc xét cùng lúc ' + f.rows.length + ' số ' + qm('nhieu-lan', 'Thử nhiều lần thì dễ gặp may') + ': <b>' + f.trendFlag +
      ' số</b> thay đổi thật sự (không phải do may rủi), <b>' + f.unstable + ' số</b> có số lần ra thất thường giữa ' + f.blocks + ' giai đoạn.</p>';
    var heads = ['Số', { h: 'Toàn bộ', r: 1 }, { h: 'Lệch (σ)', r: 1, t: 1 }].concat(f.windows.slice().reverse().map(function (v) { return { h: v + ' kỳ', r: 1 }; }))
      .concat([{ h: 'Gần đây so với trước (σ)', r: 1, t: 1 }, { h: 'Ổn định (p)', r: 1, t: 1 }]);
    h += '<section class="panel">' + head('Bảng đầy đủ', 'Số lần ra của từng số trong từng khoảng thời gian. Ô tô màu khi lệch nhiều so với trung bình của khoảng đó.') + more('Mở bảng ' + f.rows.length + ' số', table(heads, f.rows.map(function (r) {
      return [U.ball(r.n, 'sm'), fi(r.all), { v: zf(r.z), c: zCls(r.z) }].concat(f.windows.slice().reverse().map(function (v) { return { v: fi(r.w[v].c), c: U.heatClass(r.w[v].z) }; }))
        .concat([{ v: zf(r.trendZ), c: zCls(r.trendZ) }, pv(r.dispP)]);
    }), 'tall')) + '</section>';
    var b = x.bayes, bs = b.rows.slice().sort(function (a, c) { return c.mean - a.mean; });
    h += '<section class="panel tech">' + head('Ước lượng Bayes cho tần suất từng số', 'Tiên nghiệm đặt tại ' + fpct(b.p0) + ' với độ mạnh tương đương ' + b.strength + ' kỳ. Khoảng tin cậy 95% của <b>' +
      b.outside.length + '/' + b.rows.length + ' số</b> không chứa mức lý thuyết (ngẫu nhiên thuần túy đã cho khoảng ' + fd(b.outsideExpected, 1) + ' số). ' + qm('bayes', 'Ước lượng Bayes')) +
      table(['Số', { h: 'Số lần', r: 1 }, { h: 'Tần suất thô', r: 1 }, { h: 'Ước lượng Bayes', r: 1 }, { h: 'Khoảng tin cậy 95%', r: 1 }, { h: 'P(cao hơn lý thuyết)', r: 1 }],
        bs.slice(0, 5).concat(bs.slice(-5)).map(function (r) {
          return [U.ball(r.n, 'sm'), fi(r.c), fpct(r.raw), fpct(r.mean), fpct(r.lo) + ' – ' + fpct(r.hi), fpct(r.pAbove)];
        })) + '<p class="note" style="margin-top:10px">Bảng hiện 5 số có ước lượng cao nhất và 5 số thấp nhất.</p></section>';
    return h;
  }

  function tabCycle(x) {
    var c = x.cycle, t = c.theory, rows = c.rows.slice().sort(function (a, b) { return (b.due || 0) - (a.due || 0); });
    var row = function (r) {
      return [U.ball(r.n, ''), fi(r.wait) + ' kỳ', r.mean == null ? '–' : fd(r.mean, 1) + ' kỳ', r.due == null ? '–' : { v: 'gấp ' + fd(r.due, 1), c: r.due >= 3 ? 'hot-2' : r.due >= 2 ? 'hot-1' : '' },
        r.min == null ? '–' : fi(r.min) + ' kỳ', r.max == null ? '–' : fi(r.max) + ' kỳ', fpct(r.pWait), r.median == null ? '–' : fi(r.median), r.sd == null ? '–' : fd(r.sd, 1)];
    };
    var heads = ['Số', { h: 'Đang vắng', r: 1 }, { h: 'Thường ra lại', r: 1 }, { h: 'So thường lệ', r: 1 }, { h: 'Ngắn nhất', r: 1 }, { h: 'Dài nhất', r: 1 }, { h: 'Dễ gặp', r: 1 }, { h: 'Trung vị', r: 1, t: 1 }, { h: 'Độ lệch chuẩn', r: 1, t: 1 }];
    var h = howto('"Chu kỳ" là số kỳ từ lần ra này đến lần ra sau của một số. Bảng cho biết số nào đang vắng lâu so với thói quen của chính nó. Vắng lâu không có nghĩa là sắp ra: ' + term('doc-lap', 'các kỳ quay không liên quan đến nhau') + '.');
    h += '<div class="kpis k3">' + kpi('Một số thường ra lại sau', fd(t.mean, 1) + ' kỳ', 'tính trung bình, nếu quay ngẫu nhiên') + kpi('Một nửa số lần ra lại trong', fi(t.median) + ' kỳ', 'nửa còn lại phải chờ lâu hơn') +
      kpi('Mức chênh thường gặp', '± ' + fd(t.sd, 1) + ' kỳ', 'khoảng cách giữa hai lần ra dao động rất rộng') + '</div>';
    h += '<section class="panel">' + head('Số đang vắng lâu nhất so với thói quen của chính nó', '"So thường lệ" là số kỳ đang vắng chia cho số kỳ thường ra lại của số đó; gấp 2 nghĩa là đã vắng lâu gấp đôi bình thường. "Dễ gặp": nếu quay ngẫu nhiên, bao nhiêu phần trăm trường hợp một số vắng lâu cỡ đó ' + qm('de-gap', 'Dễ gặp cỡ nào') + '.') +
      table(heads, rows.slice(0, 6).map(row)) + more('Xem thêm 6 số vắng lâu', table(heads, rows.slice(6, 12).map(row))) + more('Mở bảng ' + rows.length + ' số', table(heads, c.rows.map(row), 'tall')) + '</section>';
    h += '<section class="panel">' + head('Chu kỳ theo từng giai đoạn', 'Số kỳ trung bình giữa hai lần ra, tính riêng cho từng phần ba của phạm vi đang chọn.') +
      table(['Giai đoạn', { h: 'Thực\u00a0tế', r: 1 }, { h: 'Nếu ngẫu nhiên', r: 1 }], c.parts.map(function (p) {
        return [fdate(p.from) + ' đến ' + fdate(p.to) + '<br><span class="muted small">đếm ' + fi(p.gaps) + ' lần</span>', p.mean == null ? '–' : fd(p.mean, 2) + ' kỳ', fd(t.mean, 2) + ' kỳ'];
      }), '', 'gon') + '<p class="note" style="margin-top:10px">Số vừa ra và số đã vắng 50 kỳ có cùng cơ hội ra ở kỳ tới. Chu kỳ quan sát được không phải quy luật sẽ lặp lại.</p></section>';
    return h;
  }

  function tabStruct(x) {
    var st = x.structure, W = x.window.draws, k = U.game().nMain, m = st.means, L = st.latest;
    var items = function (arr, lab, day) { return arr.map(function (d) { return { label: String(lab(d)), day: day(d), obs: d.obs, exp: d.exp }; }); };
    var panel = function (title, sub, chart) { return '<section class="panel">' + head(title, sub) + chart + '</section>'; };
    var h = howto('Mỗi biểu đồ so kết quả thật (cột màu) với con số lẽ ra phải thấy nếu quay hoàn toàn ngẫu nhiên (vạch ngang đậm). Vuốt ngón tay trên các cột để đọc từng con số. Cột chạm gần vạch là bình thường. Dạng số nào hay gặp chỉ vì có nhiều cách tạo ra nó, không phải vì dễ trúng hơn.') + '<div class="grid-2">' +
      panel('Số nhỏ trong một kỳ', 'Số lượng số từ 1 đến ' + st.half + ' trong mỗi kỳ.', U.colChart(items(st.low, function (d) { return d.j; }, function (d) { return d.j + ' số nhỏ trong một kỳ'; }), { title: 'Số nhỏ mỗi kỳ', donVi: 'kỳ', tong: 'Tổng số kỳ' })) +
      panel('Cặp số liền nhau', 'Số cặp liền nhau (ví dụ 12–13) trong mỗi kỳ.', U.colChart(items(st.consecutive, function (d) { return d.r; }, function (d) { return d.r + ' cặp liền nhau trong một kỳ'; }), { title: 'Cặp liền nhau', donVi: 'kỳ', tong: 'Tổng số kỳ' })) +
      panel('Theo khoảng chục', 'Tổng số lần ra của các số trong từng khoảng.', U.colChart(items(st.decades, function (d) { return d.label; }, function (d) { return 'Các số ' + d.label; }), { title: 'Theo khoảng chục', donVi: 'lần', tong: 'Tổng số lần ra', labelW: 40 })) +
      panel('Theo đuôi số', 'Tổng số lần ra theo chữ số cuối.', U.colChart(items(st.digits, function (d) { return d.label; }, function (d) { return 'Các số có đuôi ' + d.label; }), { title: 'Theo đuôi số', donVi: 'lần', tong: 'Tổng số lần ra' })) + '</div>';
    var mrow = function (name, o, d) { return [name, fd(o.obs, d), o.theory == null ? '–' : fd(o.theory, d)]; };
    h += '<div class="grid-2 block"><section class="panel">' + head('Trung bình của một kỳ', 'Thực tế trong ' + fi(W) + ' kỳ so với con số lẽ ra phải thấy nếu quay ngẫu nhiên.') +
      table(['Chỉ số', { h: 'Thực\u00a0tế', r: 1 }, { h: 'Nếu ngẫu nhiên', r: 1 }], [mrow('Tổng các số', m.sum, 1), mrow('Mức dao động của tổng (độ lệch chuẩn)', m.sumSd, 1), mrow('Số nhỏ nhất', m.first, 2), mrow('Số lớn nhất', m.last, 2),
        mrow('Khoảng trải (lớn nhất − nhỏ nhất)', m.span, 2), mrow('Độ dàn trải của các số trong một kỳ', m.sd, 2)], '', 'gon') + '</section>' +
      '<section class="panel">' + head('Kỳ gần nhất', 'Đặc điểm cấu trúc của kết quả mới nhất trong phạm vi.') + '<div style="margin:6px 0 12px">' + ballsHtml(L.sorted, null, 'sm') + '</div><div class="facts">' +
      fact('Tổng / trung bình / trung vị', L.sum + ' / ' + fd(L.mean, 1) + ' / ' + fd(L.median, 1)) + fact('Lẻ / chẵn', L.odd + ' / ' + (k - L.odd)) + fact('Nhỏ / lớn', L.low + ' / ' + (k - L.low)) +
      fact('Cặp liền nhau', L.consecutive) + fact('Khoảng cách nhỏ nhất / lớn nhất giữa hai số', L.gapMin + ' / ' + L.gapMax) + fact('Khoảng trải', L.span) + '</div></section></div>';
    h += '<section class="panel block">' + head('Các dạng kết quả theo số lẻ và số nhỏ', 'Số kỳ thực tế của từng dạng so với con số lẽ ra phải thấy nếu quay ngẫu nhiên. Dạng hay gặp chỉ vì có nhiều cách tạo ra nó, không phải vì dễ trúng hơn.') +
      gapBang(['Dạng', { h: 'Thực\u00a0tế', r: 1 }, { h: 'Nếu ngẫu nhiên', r: 1 }], st.classes.map(function (c) {
        return [c.odd + ' lẻ, ' + (k - c.odd) + ' chẵn<br>' + c.low + ' nhỏ, ' + (k - c.low) + ' lớn', fi(c.obs) + ' kỳ<br><span class="muted">' + fpct(c.obs / W) + '</span>', fd(c.exp, 1) + ' kỳ<br><span class="muted">' + fpct(c.p) + '</span>'];
      }), 6, 'dạng', 'gon') + '</section>';
    return h;
  }

  function tabTime(x) {
    var units = [['year', 'Năm'], ['quarter', 'Quý'], ['moy', 'Tháng trong năm'], ['weekday', 'Thứ']];
    if (x.periods.slot) units.push(['slot', 'Khung giờ']);
    if (!x.periods[X.unit]) X.unit = 'year';
    var pt = x.periods[X.unit], M = U.game().max;
    var nums = function (a) { return a.map(function (o) { return '<span class="nowrap">' + pad2(o.n) + ' <span class="muted">(' + o.c + ')</span></span>'; }).join(', '); };
    var h = howto('Chia các kỳ theo năm, quý, tháng, thứ trong tuần (hoặc khung giờ quay) rồi xem trong từng nhóm các số có ra đều nhau không. Nếu máy quay công bằng thì nhóm nào cũng "Bình thường"; một nhóm "Cần theo dõi" giữa nhiều nhóm vẫn có thể chỉ do may rủi ' + qm('nhieu-lan', 'Thử nhiều lần thì dễ gặp may') + '.');
    h += '<section class="panel">' + head('Theo thời gian', 'Mỗi dòng là một nhóm kỳ quay. Trong ngoặc là số lần ra của số đó trong nhóm.', seg('unit', units, X.unit, 'Chia theo')) +
      table(['Nhóm', { h: 'Số kỳ', r: 1 }, { h: 'Kết luận', k: 1 }, { h: 'p', r: 1, t: 1 }, { h: 'p hiệu chỉnh', r: 1, t: 1 }, 'Ra nhiều nhất', 'Ra ít nhất'], pt.rows.map(function (r) {
        return [esc(r.label), fi(r.draws), r.pAdj == null ? '<span class="muted">quá ít kỳ để kết luận</span>' : r.pAdj < 0.05 ? badge('watch', 'Cần theo dõi') : badge('ok', 'Bình thường'),
          pv(r.p), r.pAdj == null ? '–' : pv(r.pAdj), nums(r.hot), nums(r.cold)];
      }), pt.rows.length > 14 ? 'tall' : '', 'mot2') +
      (pt.pooled ? '<p class="note" style="margin-top:10px">Xét chung ' + pt.tested + ' nhóm: ' + (pt.minPAdj < 0.05 ? 'có nhóm khác thường sau khi đã tính việc xét nhiều nhóm, cần theo dõi thêm khi có thêm kỳ quay.' : 'không nhóm nào khác thường.') + tech(' p gộp = ' + pv(pt.pooled.p) + '.') + '</p>'
        : '<p class="note" style="margin-top:10px">Mỗi nhóm có quá ít kỳ để kiểm tra.</p>') + '</section>';
    var yr = x.periods.year.rows.filter(function (r) { return r.z; });
    if (yr.length) {
      var cols = 'grid-template-columns:42px repeat(' + M + ',minmax(19px,1fr))';
      var hr = '<div class="heat-row" style="' + cols + '"><span class="h"></span>';
      for (var n = 1; n <= M; n++) hr += '<span class="h" style="justify-content:center">' + n + '</span>';
      hr += '</div>';
      h += '<section class="panel">' + head('Bảng nhiệt: số × năm', 'Mỗi ô là một số trong một năm; đỏ là năm đó số này ra nhiều hơn trung bình, xanh là ít hơn. Nếu có quy luật thật, một cột sẽ cùng màu qua nhiều năm.') +
        '<div class="heat">' + hr + yr.map(function (r) {
          return '<div class="heat-row" style="' + cols + '"><span class="h">' + esc(r.label) + '</span>' + r.z.map(function (z, i) {
            return '<span class="' + U.heatClass(z) + '" data-tip="' + esc('<b>Số ' + pad2(i + 1) + ', năm ' + r.label + '</b><br>' + (z >= 0 ? 'Nhiều hơn' : 'Ít hơn') + ' trung bình: ' + lv(z)) + '"></span>';
          }).join('') + '</div>';
        }).join('') + '</div>' + HEAT_LEGEND + '</section>';
    }
    return h;
  }

  function tabGroups(x) {
    var p = x.pairs, t3 = x.triples, t4 = x.quads, ov = x.overlaps, W = x.window.draws;
    var prow = function (r) {
      return '<div class="ky"><span class="balls">' + U.ball(r.a, 'sm') + U.ball(r.b, 'sm') + '</span><div class="ky-tien">' + fi(r.c) + ' lần<span>gấp ' + fd(r.lift, 2) + ' trung bình</span></div>' +
        '<div class="ky-duoi"><span>' + (r.since == null ? 'chưa ra cùng nhau' : r.since === 0 ? 'vừa ra cùng nhau kỳ gần nhất' : 'lần gần nhất cách ' + fi(r.since) + ' kỳ') + '</span>' + (r.q < 0.05 ? badge('watch', 'Khác thường') : badge('ok', 'Do may rủi')) + '</div>' +
        '<p class="note tech ky-duoi">support ' + fpct(r.support) + '; confidence ' + fpct(r.confA) + ' / ' + fpct(r.confB) + '; p = ' + pv(r.p) + '; q = ' + pv(r.q) + '</p></div>';
    };
    var pl = function (ds) { return '<div class="recent cot2">' + ds.map(prow).join('') + '</div>'; };
    var h = howto('Đếm số lần mỗi nhóm 2, 3, 4 số ra cùng nhau trong một kỳ, rồi so với ' + term('trung-binh', 'mức trung bình') + '. Có hàng trăm cặp nên luôn có cặp trông "hay đi cùng"; ứng dụng chỉ gọi là khác thường khi đã tính việc ' + term('nhieu-lan', 'xét nhiều cặp cùng lúc') + '.');
    h += '<div class="kpis">' + kpi('Số cặp số', fi(p.nPairs), 'mỗi cặp trung bình ra cùng nhau ' + fd(p.expected, 1) + ' lần') +
      kpi('Cặp trông "hay đi cùng"', fi(p.raw05), 'quay ngẫu nhiên cũng tự sinh ra khoảng ' + fi(p.raw05Expected) + ' cặp như vậy') +
      kpi('Cặp khác thường thật sự', fi(p.fdr05), p.fdr05 ? 'cần theo dõi thêm khi có thêm kỳ quay' : 'sau khi tính việc xét ' + fi(p.nPairs) + ' cặp cùng lúc', p.fdr05 ? 'bad' : 'good') +
      kpi('Cặp hay đi cùng có lặp lại?', Math.abs(p.halves.corr) < 0.15 ? 'Không' : p.halves.corr > 0 ? 'Có một phần' : 'Không', 'so nửa đầu với nửa sau của lịch sử' + tech(': tương quan ' + fd(p.halves.corr, 3) + ', p = ' + pv(p.halves.p))) + '</div>';
    h += '<section class="panel">' + head('Cặp ra cùng nhau nhiều nhất', '"Gấp 1,5 lần" nghĩa là ra cùng nhau nhiều gấp rưỡi mức trung bình ' + fd(p.expected, 1) + ' lần. ' + qm('cap-so', 'Cặp số ra cùng nhau')) +
      pl(p.top.slice(0, 6)) + more('Xem thêm ' + (p.top.length - 6) + ' cặp nhiều nhất', '<div class="table-wrap tall">' + pl(p.top.slice(6)) + '</div>') + more('Xem ' + p.bottom.length + ' cặp ít nhất', '<div class="table-wrap tall">' + pl(p.bottom) + '</div>') + '</section>';
    var gt = function (g, name) {
      var rare = g.pMax < 0.05;
      return '<section class="panel">' + head('Bộ ' + name + ' số ra cùng nhau nhiều nhất', 'Có ' + fi(g.nGroups) + ' bộ ' + name + ' số, mỗi bộ trung bình ra cùng nhau ' + fd(g.expected, g.expected < 1 ? 3 : 2) + ' lần. Có bộ ra cùng nhau ' + g.max + ' lần: nếu quay ngẫu nhiên thì chuyện này <b>' + chance(g.pMax) + '</b>' + tech(' (p = ' + pv(g.pMax) + ')') + (rare ? ', cần theo dõi.' : '.')) +
        table(['Bộ số', { h: 'Ra cùng nhau', r: 1 }], g.top.slice(0, 6).map(function (r) { return ['<span class="balls">' + r.nums.map(function (n) { return U.ball(n, 'sm'); }).join('') + '</span>', '<b>' + fi(r.c) + '</b> lần']; }), '', 'gon') +
        '<div style="margin-top:14px">' + U.colChart(g.dist.map(function (d) { return { label: String(d.c), day: 'Bộ ra cùng nhau ' + d.c + ' lần', obs: d.obs, exp: d.exp }; }), { title: 'Số bộ theo số lần ra cùng nhau', donVi: 'bộ', tong: 'Tổng số bộ' }) + '</div></section>';
    };
    h += '<div class="grid-2">' + gt(t3, 'ba') + gt(t4, 'bốn') + '</div>';
    h += '<section class="panel">' + head('Hai kỳ quay giống nhau bao nhiêu số', 'So từng cặp hai kỳ bất kỳ trong ' + fi(W) + ' kỳ (' + fi(ov.pairs) + ' cặp kỳ): trùng nhau bao nhiêu số, so với con số lẽ ra phải thấy nếu quay ngẫu nhiên.' +
      (ov.identical ? ' Có <b>' + ov.identical + ' cặp kỳ ra giống hệt nhau</b> (nếu quay ngẫu nhiên: khoảng ' + fd(ov.dist[ov.dist.length - 1].exp, 2) + ').' : ' Chưa có hai kỳ nào ra giống hệt nhau.')) +
      table(['Trùng nhau', { h: 'Thực tế (cặp kỳ)', r: 1 }, { h: 'Nếu ngẫu nhiên', r: 1 }], ov.dist.map(function (d) { return [d.m + ' số', fi(d.obs), fd(d.exp, d.exp < 10 ? 2 : 0)]; }), '', 'gon') + '</section>';
    return h;
  }

  function tabTests(x) {
    var v = x.verdict;
    var h = howto('Mỗi dòng là một câu hỏi về kết quả quay. Ứng dụng so dữ liệu thật với điều lẽ ra phải thấy nếu máy quay hoàn toàn ngẫu nhiên. "Bình thường" là không có gì khác thường. "Dễ gặp" cho biết nếu máy quay ngẫu nhiên thì mức lệch như dữ liệu thật xảy ra thường hay hiếm ' + qm('de-gap', 'Dễ gặp cỡ nào') + '.');
    h += '<div class="kpis k3">' + kpi('Số phép kiểm tra', v.total, 'cùng được tính việc làm nhiều phép một lúc ' + qm('nhieu-lan', 'Thử nhiều lần')) +
      kpi('Trông khác thường nếu xét riêng lẻ', v.raw05, 'quay ngẫu nhiên cũng tự sinh ra khoảng ' + fd(v.expectedRaw05, 1) + ' phép như vậy') +
      kpi('Khác thường thật sự', v.flagged, v.flagged ? 'cần theo dõi thêm khi có thêm kỳ quay' : 'không có dấu hiệu bất thường', v.level === 'ok' ? 'good' : 'bad') + '</div>';
    h += '<section class="panel">' + head('Kết quả từng phép kiểm tra', 'Dấu xanh là bình thường. Bấm vào một câu hỏi để xem số liệu.') +
      x.tests.map(function (t) {
        return '<details class="check"' + (t.level === 'ok' ? '' : ' open') + '><summary><span class="v-icon sm ' + t.level + '" aria-hidden="true">' + U.LEVEL[t.level].icon + '</span><span class="q">' + esc(t.question) + '</span>' + U.MUI + '</summary>' +
          '<div class="noi"><div class="s">' + esc(t.facts || '') + '</div><div class="m">Nếu máy quay ngẫu nhiên, mức lệch này <b>' + chance(t.pAdj) + '</b>.' + tech(' ' + esc(t.method || '') + ' p = ' + pv(t.p) + '; p hiệu chỉnh = ' + pv(t.pAdj) + '.') + '</div>' +
          badge(t.level, t.level === 'ok' ? 'Bình thường' : t.level === 'watch' ? 'Cần theo dõi' : 'Bất thường') + '</div></details>';
      }).join('') + '</section>';
    return h;
  }

  /* ============================================================ ĐỀ XUẤT BỘ SỐ */
  function strategies() { return VL.G.STRATEGIES; }
  function stratName(id) { var s = strategies().filter(function (o) { return o.id === id; })[0]; return s ? s.name : id; }
  U.render['de-xuat'] = function () {
    var g = U.game(), groups = [], opts = '';
    strategies().forEach(function (s) { if (groups.indexOf(s.group) < 0) groups.push(s.group); });
    groups.forEach(function (gr) {
      opts += '<optgroup label="' + esc(gr) + '">' + strategies().filter(function (s) { return s.group === gr; }).map(function (s) {
        return '<option value="' + s.id + '"' + (s.id === X.strat ? ' selected' : '') + '>' + esc(s.name) + '</option>';
      }).join('') + '</optgroup>';
    });
    var sliders = VL.G.PARTS.map(function (id) {
      var v = X.weights[id] || 0;
      return '<label style="--v:' + v + '">' + esc(stratName(id)) + ' <b data-wv="' + id + '">' + v + '</b><input type="range" min="0" max="5" step="1" value="' + v + '" data-w="' + id + '"></label>';
    }).join('');
    return U.howto('Mọi bộ số có cùng cơ hội trúng, không cách nào đoán được số sắp ra. Thứ tính được là <b>nếu trúng thì phải chia với bao nhiêu người</b>, nên cách chọn mặc định là các bộ ít người chọn nhất ' + qm('ua-chuong', 'Số được nhiều người chọn') + '. Các cách còn lại để so sánh. Điểm 0–100 cho biết bộ số hợp với cách chọn đến đâu, không phải khả năng trúng.') +
      '<details class="luu" id="dx-luu"' + (X.moLuu ? ' open' : '') + '><summary>' + U.fa('ticket') + '<span><b>Các bộ số đã lưu</b><small id="dx-luu-tt"></small></span>' + U.MUI + '</summary><div class="luu-noi"><div id="dx-picks"></div>' +
      more('Chuyển sang lần cài khác', '<p class="note">Khi thêm lại ứng dụng vào Màn hình chính (để có biểu tượng mới), điện thoại coi đó là ứng dụng mới nên các bộ số đã lưu không đi theo. Sao chép mã ở ứng dụng cũ, rồi dán vào ô này ở ứng dụng mới.</p>' +
        '<div class="set-actions"><button type="button" class="btn btn-light btn-sm" id="pk-chep">' + U.fa('copy') + '<span>Sao chép mã</span></button></div>' +
        '<div id="pk-form"><label class="nhan-o" for="pk-ma" style="margin-top:16px">Mã từ ứng dụng cũ</label><textarea class="inp" id="pk-ma" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><p class="goi-y" id="pk-goi"></p>' +
        '<div class="set-actions"><button type="button" class="btn btn-sm" id="pk-mo">' + U.fa('paste') + 'Khôi phục</button></div></div>').replace('<details class="more"', '<details class="more" id="pk-hop"') + '</div></details>' +
      '<section class="panel"><div class="form-row"><label class="field"><span>Cách chọn số</span><select id="dx-strat"' + (X.useW ? ' disabled' : '') + '>' + opts + '</select></label>' +
      '<div class="field"><span class="nhan-o">Số bộ</span><div class="seg" role="group" aria-label="Số bộ" data-khoa="dx-count">' + [1, 3, 5, 10, 20].map(function (c) { return '<button type="button" data-count="' + c + '" aria-pressed="' + (X.count === c) + '">' + c + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label class="switch"><input type="checkbox" id="dx-div"' + (X.diversify ? ' checked' : '') + '>Các bộ ít trùng nhau</label><p class="goi-y">Bật: các bộ sau tránh trùng số và trùng cặp với bộ trước để phủ được nhiều kết quả hơn.</p></div>' +
      '<div class="nut-hang"><button class="btn btn-sm" type="button" id="dx-go">' + U.fa('wand-magic-sparkles') + 'Đề xuất</button><button class="btn btn-light btn-sm" type="button" id="dx-again">' + U.fa('shuffle') + 'Bộ khác</button></div></div>' +
      more('Tự đặt mức ưu tiên cho từng tiêu chí', '<label class="switch"><input type="checkbox" id="dx-usew"' + (X.useW ? ' checked' : '') + '>Dùng mức ưu tiên bên dưới thay cho cách chọn đã chọn</label><div class="weights">' + sliders +
        '</div><p class="note" style="margin-top:10px">Mỗi tiêu chí được nhân với mức ưu tiên (0 là bỏ qua, 5 là ưu tiên nhất) rồi cộng lại. Cách tự đặt này chưa được thử trên các kỳ đã quay; kết quả thử của từng tiêu chí có ở mục Kiểm chứng.</p>', X.useW) + '</section>' +
      '<div id="dx-out"></div>' +
      '<section class="panel" id="sc-form">' + head('Chấm điểm bộ số của bạn', 'Xem ' + g.nMain + ' số của bạn hợp với từng tiêu chí đến đâu so với các bộ chọn bừa. Điểm không phải khả năng trúng.') +
      '<div id="sc-khung" tabindex="-1"><div id="sc-ma" data-tu-ve></div></div><input type="text" id="sc-nums" class="an-chu" data-ten="Bộ số" tabindex="-1" aria-hidden="true" readonly>' +
      '<p class="goi-y">Gõ liền các số, con trỏ tự sang ô kế. Dán cả dãy số cũng được.' + (U.specialPick(g) ? ' Ô vàng là số đặc biệt, có thể để trống.' : '') + '</p>' +
      '<div class="nut-hang" style="margin-top:14px"><button class="btn btn-sm" type="button" id="sc-go">' + U.fa('gauge-high') + 'Chấm điểm</button><button class="btn btn-light btn-sm" type="button" id="sc-xoa">' + U.fa('eraser') + 'Nhập lại</button></div></section><div id="sc-out"></div>';
  };
  function proposeUrl() {
    return '/api/propose?game=' + S.game + '&last=' + S.last + '&strategy=' + (X.useW ? 'custom' : X.strat) + '&count=' + X.count + '&seed=' + X.seed + '&diversify=' + (X.diversify ? 1 : 0) +
      (X.useW ? '&weights=' + encodeURIComponent(JSON.stringify(X.weights)) : '');
  }
  function runPropose() { load(proposeUrl(), '#dx-out', function (r) { X.prop = r; X.prop.game = S.game; return proposeHtml(r); }, 'bo'); }

  function hon(rec) { return (rec.pHolm != null && rec.pHolm < 0.05) || (rec.aucPHolm != null && rec.aucPHolm < 0.05); }
  // Một dòng nói thẳng cách chọn này đã thử ra sao, đặt trước các bộ số
  function thuDaQua(r) {
    var rec = r.record, e = r.expected, w = r.worth, s0 = r.sets[0], h = '';
    if (r.strategy.id === 'rare' && s0 && s0.crowd != null) {
      h = 'Bộ 1 chỉ có khoảng <b>' + ratio(s0.rival) + '</b> số người chọn so với một bộ trung bình. ' +
        (w && s0.worth ? 'Kỳ tới một vé như vậy nhận lại trung bình <b>' + tienVe(s0.worth) + '</b>, vé thường là ' + tienVe(w.avg) + '. ' : '') + 'Cơ hội trúng thì vẫn như mọi bộ khác.';
    } else {
      h = (rec && e ? 'Thử trên các kỳ đã quay, mỗi vé theo cách này trùng trung bình <b>' + fd(rec.mean, 2) + ' số</b>, chọn bừa là ' + fd(e.hits, 2) + ' số: <b>' + (hon(rec) ? 'khác chọn bừa, cần theo dõi thêm' : 'không hơn chọn bừa') + '</b>.' : 'Cách chọn này chưa được thử trên các kỳ đã quay.') + ' Mọi bộ số có cùng cơ hội trúng.';
    }
    return '<div class="alert info">' + h + '</div>';
  }
  function tienVe(v) { return money(Math.round(v / 10) * 10); }
  function recordHtml(r) {
    var rec = r.record, e = r.expected;
    if (!rec || !e) return '<p class="note" style="margin-top:10px">Cách chọn này chưa có kết quả thử trên các kỳ đã quay.</p>';
    var sig = hon(rec);
    return '<div class="facts" style="margin-top:12px">' +
      fact('Thử trên các kỳ đã quay ' + qm('kiem-chung', 'Kiểm chứng'), 'mỗi vé trùng trung bình ' + fd(rec.mean, 2) + ' số <span class="muted">(chọn bừa: ' + fd(e.hits, 2) + ')</span>') +
      fact('Khoảng dao động ' + qm('khoang', 'Khoảng dao động'), fd(rec.ci[0], 2) + ' đến ' + fd(rec.ci[1], 2) + ' số') +
      fact('Bỏ 100.000đ mua vé theo cách này, thu về ' + qm('thu-ve', 'Thu về trên mỗi 100.000đ'), '<b>' + thuVe(rec.roi) + '</b> <span class="muted">(xếp trên ' + fd(rec.mcWonPct * 100, 0) + '% người chọn bừa)</span>') +
      fact('p sau hiệu chỉnh', rec.pHolm == null ? '–' : pv(rec.pHolm), 'tech') + (rec.auc != null ? fact('AUC (0,5 = như tung đồng xu)', fd(rec.auc, 4), 'tech') : '') +
      fact('Kết luận', sig ? badge('watch', 'Khác chọn bừa, cần theo dõi') : badge('ok', 'Không hơn chọn bừa')) + '</div>';
  }
  // Số vừa ra ở kỳ gần nhất: đánh dấu chấm vàng trên bóng để dễ nhìn thấy
  function lastDraw() { return S.draws && S.draws[0] ? S.draws[0] : null; }
  function prevBalls(main, special) {
    var L = lastDraw(), pm = L ? L.main || [] : [], pb = L ? L.bonus || [] : [];
    var tip = L ? 'Số này vừa ra ở kỳ #' + pad5(L.no) + ' (' + fdate(L.date) + ')' : '';
    var h = '<span class="balls">' + (main || []).map(function (n) { return pm.indexOf(n) >= 0 ? U.ball(n, 'prev', tip) : U.ball(n, ''); }).join('');
    if (special && special.length) h += '<span class="sep" aria-hidden="true"></span>' + special.map(function (n) {
      return pb.indexOf(n) >= 0 ? U.ball(n, 'special prev', 'Số đặc biệt này vừa ra ở kỳ #' + pad5(L.no)) : U.ball(n, 'special', 'Số đặc biệt');
    }).join('');
    return h + '</span>';
  }
  function prevCount(main) { var L = lastDraw(); return L && L.main ? (main || []).filter(function (n) { return L.main.indexOf(n) >= 0; }).length : 0; }
  // opts: { ten: nhãn thay cho "Bộ n", mo: mở sẵn phần điểm từng tiêu chí }
  function setCard(s, i, g, opts) {
    opts = opts || {};
    var k = g.nMain, st = s.structure, sp = s.special ? [s.special] : null;
    var sc = s.score != null ? Math.round(s.score * 100) : null, dong = s.rival;
    var score = sc != null ? CMS.VongDiem.Html(sc, 'điểm', ' data-tip="Điểm theo cách chọn đang dùng: bộ số này hợp với tiêu chí hơn ' + sc + ' trong 100 bộ chọn bừa. KHÔNG phải khả năng trúng."') : '';
    var tp = s.topPairs.length ? 'Cặp trong bộ từng ra cùng nhau nhiều nhất: ' + s.topPairs.map(function (p) { return pad2(p.a) + '–' + pad2(p.b) + ' (' + p.c + ' lần)'; }).join(', ') + '; trung bình một cặp ' + fd(s.pairExpected, 0) + ' lần.' : '';
    return '<div class="set-card lan" style="--b:' + Math.min(i, 4) + '"><div class="set-head"><div><span class="tag">' + (opts.ten || 'Bộ ' + (i + 1)) + '</span><div>' + prevBalls(s.numbers, sp) + '</div></div>' + score + '</div>' +
      '<div class="set-meta">' + (dong != null ? '<span class="' + (dong < 0.85 ? 'vang' : dong > 1.2 ? 'dong' : '') + '" data-tip="So với một bộ số trung bình. Dưới 100%: ít người chọn, nếu trúng giải lớn thì ít phải chia.">Người chọn <b>' + ratio(dong) + '</b> mức trung bình</span>' : '') +
      (s.worth ? '<span data-tip="Tính trung bình ở kỳ tới, đã trừ thuế và tính việc chia giải với người cùng trúng.">Nhận lại <b>' + tienVe(s.worth) + '</b></span>' : '') + '<span>Trùng kỳ trước <b>' + prevCount(s.numbers) + '</b> số</span></div>' +
      more('Điểm theo ' + s.criteria.length + ' tiêu chí', '<p class="note" style="margin-bottom:12px">Tổng ' + st.sum + '; ' + st.odd + ' lẻ, ' + (k - st.odd) + ' chẵn; ' + st.low + ' số nhỏ, ' + (k - st.low) + ' số lớn; ' + (st.consecutive ? st.consecutive + ' cặp liền nhau' : 'không có cặp liền nhau') + '.</p><div class="meters">' + s.criteria.map(function (c, j) { return meter(c.name, c.pct, c.hint + ' Hợp hơn ' + fd(c.pct * 100, 0) + ' trong 100 bộ chọn bừa.', j); }).join('') + '</div>' +
        '<p class="note" style="margin-top:12px">Mỗi thanh là điểm 0–100 theo một tiêu chí; vạch giữa (50) là ngang một bộ chọn bừa. ' + qm('diem', 'Điểm của bộ số') + '</p>' +
        (tp ? '<p class="note" style="margin-top:8px">' + tp + '</p>' : ''), opts.mo) +
      '<div class="set-actions"><button type="button" class="btn btn-light btn-sm" data-check="' + s.numbers.map(pad2).join(' ') + '" data-sp="' + (s.special || '') + '">' + U.fa('clock-rotate-left') + 'Bộ này từng trúng những kỳ nào</button></div></div>';
  }
  function proposeHtml(r) {
    var g = U.game(), m = r.strategy, cv = r.coverage, ex = r.exact, sim = r.sim;
    var L0 = lastDraw(), h = '', nl = r.sets.reduce(function (t, x) { return t + (x.worth || 0); }, 0);
    if (L0) h += '<p class="prev-legend"><span class="ball prev xs" aria-hidden="true"></span><span>Số có chấm vàng đã ra ở kỳ gần nhất (#' + pad5(L0.no) + ', ' + fdate(L0.date) + ').</span></p>';
    h = thuDaQua(r) + h + '<div class="sets">' + r.sets.map(function (s, i) { return setCard(s, i, g); }).join('') + '</div>';
    h += '<section class="panel">' + khungLuu('dx') + '<p class="note luu-mua">Nếu mua thật ' + (r.sets.length > 1 ? r.sets.length + ' vé này' : 'vé này') + ': hết ' + money(ex.cost) + (nl ? ', tính trung bình nhận lại khoảng ' + tienVe(nl) + '. Phần lớn số tiền đó nằm ở các giải rất khó trúng, riêng các giải cố định trả lại ' : '. Tính trung bình, các giải cố định trả lại ') + money(ex.expectedFixed) + '.</p></section>';
    h += '<section class="panel">' + head(m.name, esc(m.desc), '<span class="tag">' + esc(m.group) + '</span>') +
      '<p class="note"><b>Hạn chế:</b> ' + esc(m.limit) + '</p>' + recordHtml(r) + '</section>';
    h += '<div class="kpis">' + kpi('Cơ hội giải cao nhất của cả ' + r.sets.length + ' bộ', '1 trên ' + fi(1 / ex.pJackpot), ex.distinct + ' bộ khác nhau, bộ nào cũng có cơ hội như nhau') +
      kpi('Kỳ có ít nhất 1 bộ trúng giải', fpct(sim.pAny), 'máy tính quay thử ' + fi(sim.sims) + ' kỳ ' + qm('mo-phong', 'Mô phỏng')) +
      kpi('Số được dùng', cv.numbers + ' / ' + cv.numbersTotal, 'các bộ phủ ' + fpct(cv.pairsPct) + ' số cặp số') +
      kpi('Hai bộ trùng nhau', fd(cv.meanOverlap, 1) + ' số', 'hai bộ chọn bừa trùng ' + fd(cv.randomOverlap, 1) + ' số; nhiều nhất: ' + cv.maxOverlap) + '</div>';
    if (r.ranking) {
      h += '<section class="panel">' + head('Xếp hạng các số theo cách chọn này', 'Điểm chỉ dùng để so các số với nhau trong cùng một cách chọn.') + more('Mở bảng xếp hạng', table(['Hạng', 'Số', { h: 'Điểm', r: 1 }], r.ranking.map(function (o, i) {
        return [i + 1, U.ball(o.n, 'sm'), fd(o.score, Math.abs(o.score) >= 100 ? 0 : 3)];
      }), 'tall', 'gon')) + '</section>';
    }
    return h;
  }
  // ---- chấm điểm bộ số tự nhập: ô nhập NhapMa_406, kiểm trước khi chấm bằng CMS.KiemForm
  var nm = null, kfDiem = null;
  // Báo lỗi ngay lúc đang nhập. Dùng chung mã phần tử với câu báo của CMS.KiemForm nên mỗi ô chỉ có một câu
  function baoNgay(kf, o, sau, loi) {
    var id = kf.ma + '_' + o.id, $l = $('#' + id);
    $(sau).add(o).toggleClass('is-invalid', !!loi);
    if (!loi) { $l.remove(); $(o).removeAttr('aria-invalid aria-describedby'); return; }
    if (!$l.length) $l = $('<div class="kf-loi" role="alert"></div>').attr('id', id).insertAfter(sau);
    if ($l.text() !== loi) $l.text(loi);
    $(o).attr({ 'aria-invalid': 'true', 'aria-describedby': id });
  }
  function dungOChamDiem() {
    var g = U.game();
    nm = CMS.NhapMa.Tao('#sc-ma', {
      so: g.nMain, max: g.max, dbMax: U.specialPick(g) ? g.bonusMax : 0, ten: g.nMain + ' số của bạn', khongCo: 'không có trong ' + g.label, enter: runScore,
      doi: function (k) {
        if (!kfDiem) return;
        kfDiem.kiem.CapNhat(); baoNgay(kfDiem, $('#sc-nums')[0], '#sc-khung', k.loi);
        if (k.du) runScore();
      }
    });
    kfDiem = { kiem: CMS.KiemForm.Tao({
      form: '#sc-form', o: { '#sc-nums': { ten: 'Bộ số', khung: '#sc-khung' } },
      quyTac: { '#sc-nums': function () { var k = nm.GiaTri(); return k.loi || (k.thieu ? (k.thieu === g.nMain ? 'Nhập ' + g.nMain + ' số từ 01 đến ' + pad2(g.max) + '.' : 'Còn thiếu ' + k.thieu + ' số nữa mới đủ ' + g.nMain + ' số.') : ''); } }
    }), ma: 'kf' + CMS.KiemForm.Dem };
    $('#sc-khung').on('focus', function () { nm.Toi(); }); // KiemForm đưa con trỏ tới khung, khung chuyển tiếp cho ô còn thiếu hoặc ô sai
  }
  function runScore() {
    if (!nm || !kfDiem.kiem.Kiem()) return;
    var k = nm.GiaTri(), code = S.game;
    var hen = U.getJson('/api/score?game=' + code + '&last=' + S.last + '&numbers=' + encodeURIComponent(k.so.map(pad2).join(' ')) + '&special=' + (k.db || ''));
    nm.Tinh(hen);
    hen.done(function (r) {
      if (S.game !== code) return;
      r.numbers = r.ticket.numbers; r.special = r.ticket.special; r.score = null;
      setTimeout(function () {
        if (S.game !== code) return;
        $('#sc-out').html(setCard(r, 0, U.game(), { ten: 'Bộ số của bạn', mo: true })); VLHU.Quet($('#sc-out'));
        if (document.activeElement && document.activeElement.blur && $(document.activeElement).is('.nm-in')) document.activeElement.blur();
      }, 1500);
    }).fail(function (m) { $('#sc-out').html('<div class="alert error">' + esc(m) + '</div>'); });
  }
  // ---- các bộ số đã lưu (trên máy này): có kết quả của kỳ đã lưu thì dò từng bộ
  function picks() { try { return JSON.parse(localStorage.getItem(PICKS_KEY) || '[]'); } catch (e) { return []; } }
  function savePicks(list) { try { localStorage.setItem(PICKS_KEY, JSON.stringify(list.slice(0, 60))); return true; } catch (e) { return false; } }
  function addPick(game, forNo, label, sets) {
    var list = picks();
    list.unshift({ id: Date.now() + '-' + Math.floor(Math.random() * 1e6), game: game, forNo: forNo, at: new Date().toISOString().slice(0, 10), label: label,
      sets: sets.map(function (s) { return { numbers: (s.numbers || s).slice(), special: s.special || null }; }) });
    return savePicks(list);
  }
  function kyMoi() { return S.draws && S.draws[0] ? S.draws[0].no : U.game().latestNo || 0; }
  // Lúc quay kỳ `no`, nói bằng lời: "hôm nay, 18h". Trống khi đã tới giờ quay mà chưa có kết quả
  function khiQuay(no) {
    var g = U.game(), at = no === kyMoi() + 1 && !U.waitingDraw(g) ? U.drawAt(g, 1) : null, t = at ? U.whenText(at) : '';
    return t.charAt(0).toLowerCase() + t.slice(1);
  }
  function tienTrung(v) { return v >= 1e9 ? moneyShort(v) : money(v); }
  // Các bộ đang có để lưu: ma 'dx' là các bộ đề xuất, còn lại là một phương án ở Tối ưu nhiều vé
  function nguonLuu(ma) {
    var r = ma === 'dx' ? X.prop : X.pf, v = ma !== 'dx' && r ? r.variants.filter(function (o) { return o.id === ma; })[0] : r;
    if (!v || r.game !== S.game) return null;
    return ma === 'dx' ? { no: r.nextNo, ten: r.strategy.name, bo: r.sets, don: 'bộ' } : { no: kyMoi() + 1, ten: v.name, bo: v.tickets, don: 'vé' };
  }
  function khoaBo(ds) { return ds.map(function (s) { return s.numbers.join('.') + '+' + (s.special || ''); }).join(' '); }
  function daLuu(q) { var k = khoaBo(q.bo); return picks().some(function (p) { return p.game === S.game && p.forNo === q.no && khoaBo(p.sets) === k; }); }
  // Nút lưu kèm một câu nói rõ bấm vào thì được gì; lưu rồi thì chính chỗ đó báo khi nào có kết quả và cho mở danh sách
  function khoiLuu(ma) {
    var q = nguonLuu(ma); if (!q) return '';
    var n = q.bo.length, khi = khiQuay(q.no), ky = 'kỳ #' + pad5(q.no), dau1 = ma === 'dx' || ma === X.pf.variants[0].id; // nhiều phương án thì chỉ giải thích ở phương án đầu
    if (daLuu(q)) {
      return '<div class="luu-xong" role="status">' + U.fa('check') + '<p><b>Đã lưu ' + n + ' ' + q.don + ' cho ' + ky + '</b>' + (khi ? 'Quay ' + khi + '. ' : '') + 'Có kết quả là ứng dụng tự dò và báo ở Tổng quan, ngay dưới các quả bóng.</p></div>' +
        '<button type="button" class="btn btn-light btn-sm" data-luu-xem="' + q.no + '">' + U.fa('ticket') + 'Xem các bộ đã lưu</button>';
    }
    return '<button type="button" class="btn btn-sm' + (dau1 ? '' : ' btn-light') + '" data-luu="' + ma + '">' + U.fa('floppy-disk') + 'Lưu ' + (n > 1 ? n + ' ' : '') + q.don + ' này để dò kết quả</button>' +
      (dau1 ? '<p class="note">Có kết quả ' + ky + (khi ? ' (quay ' + khi + ')' : '') + ', ứng dụng tự dò từng ' + q.don + ': trùng mấy số, trúng giải nào. Chỉ là ghi lại, không phải mua vé.</p>' : '');
  }
  function khungLuu(ma) { var h = khoiLuu(ma); return '<div class="luu-khoi" data-khoi="' + ma + '" data-h="' + dau(h) + '">' + h + '</div>'; }
  // Chỉ thay nội dung khi có gì khác: phần đang mở không bị đóng lại, nút đang bấm không bị thay
  function dau(h) { return h.length + '.' + maKiem(h); }
  function dat($o, h) { if ($o.attr('data-h') !== dau(h)) $o.attr('data-h', dau(h)).html(h); }

  // Gộp kết quả dò của nhiều lần lưu: số bộ, số bộ trúng, trùng nhiều nhất, giải cao nhất, tiền vé, tiền trúng
  function gopLuu(ds, kq) {
    var t = { bo: 0, trung: 0, m: 0, tong: 0, giai: '', cao: 0, ve: 0, tien: 0, ky: {} };
    ds.forEach(function (p) {
      var r = kq[p.id]; t.ky[p.forNo] = 1; t.ve += r.cost; t.tien += r.prize;
      r.sets.forEach(function (s) {
        t.bo++; t.tong += s.m; t.m = Math.max(t.m, s.m);
        if (s.tier) { t.trung++; if (s.prize > t.cao || !t.giai) { t.cao = s.prize; t.giai = s.tier; } }
      });
    });
    t.soKy = Object.keys(t.ky).length;
    return t;
  }
  function giaiGon(t) { return esc(t.replace(/^Giải (Khuyến Khích|Độc Đắc)/, '$1')); }
  function loiKhongTrung(t) { return !t.m ? 'không ' + (t.bo > 1 ? 'bộ nào ' : '') + 'trùng số nào' : t.bo > 1 ? 'bộ sát nhất trùng ' + t.m + ' số' : 'trùng ' + t.m + ' số'; }
  // Một bộ đã lưu: số trùng với kết quả giữ màu, số không trùng mờ đi
  function boHtml(s, r, d) {
    var rieng = U.specialPick(U.game()), dacBiet = d && !rieng && d.bonus ? d.bonus[0] : 0;
    var h = '<span class="balls">' + s.numbers.map(function (n) {
      var db = n === dacBiet, co = !d || d.main.indexOf(n) >= 0 || db;
      return U.ball(n, 'sm' + (db ? ' special' : co ? '' : ' flat'), d && co ? (db ? 'Trùng số đặc biệt' : 'Trùng với kết quả') : '');
    }).join('') + (s.special ? '<span class="sep" aria-hidden="true"></span>' + U.ball(s.special, 'sm' + (!d || r.s ? ' special' : ' flat'), 'Số đặc biệt' + (d && r.s ? ', trùng với kết quả' : '')) : '') + '</span>';
    if (d) h += '<span class="luu-kq">' + (r.tier ? '<b>' + giaiGon(r.tier) + '</b>' + tienTrung(r.prize).replace(/ đồng$/, '') : r.m || r.s ? 'trùng ' + (r.m ? r.m + ' số' : '') + (r.s ? (r.m ? ' + ' : '') + 'ĐB' : '') : 'không trùng') + '</span>';
    return '<div class="luu-bo' + (d && r.tier ? ' trung' : '') + '">' + h + '</div>';
  }
  function lanLuuHtml(p, r) {
    var d = r && !r.pending ? r : null, n = p.sets.length, khi = d ? '' : khiQuay(p.forNo), t = d ? gopLuu([p], (function (o) { o[p.id] = d; return o; })({})) : null;
    var ds = p.sets.map(function (s, i) { return { s: s, r: d ? d.sets[i] : null }; });
    if (d) ds.sort(function (a, b) { return b.r.prize - a.r.prize || b.r.m - a.r.m || (b.r.s ? 1 : 0) - (a.r.s ? 1 : 0); }); // bộ trúng và bộ sát nhất lên đầu
    ds = ds.map(function (o) { return boHtml(o.s, o.r, d); });
    return '<div class="pick" data-pick="' + esc(p.id) + '" data-ky="' + p.forNo + '"><h4>Kỳ #' + pad5(p.forNo) + '</h4>' +
      '<button type="button" class="btn btn-light btn-sm" data-pick-del="' + esc(p.id) + '" aria-label="Xóa các bộ số lưu cho kỳ #' + pad5(p.forNo) + '">' + U.fa('trash-can') + 'Xóa</button>' +
      '<p class="note">' + (d ? U.ngayKy({ no: p.forNo, date: d.date }) + '. ' : '') + n + ' bộ' + (p.label ? ' "' + esc(p.label) + '"' : '') + (d ? '' : khi ? '. Quay ' + khi + ', có kết quả là tự dò' : '. Đang chờ kết quả') + '.</p>' +
      (d ? '<div class="luu-ket"><span>Kết quả</span>' + ballsHtml(d.main, d.bonus, 'sm') + '</div><p class="luu-kl' + (t.trung ? ' trung' : '') + '"><b>' + (t.trung ? (n > 1 ? t.trung + ' trong ' + n + ' bộ trúng, cao nhất ' : 'Trúng ') + esc(t.giai) : 'Không trúng, ' + loiKhongTrung(t)) + '.</b> Nếu mua thật: hết ' + money(t.ve) + ', trúng ' + tienTrung(t.tien) + '.</p>' : '') +
      '<div class="luu-ds">' + ds.slice(0, 5).join('') + '</div>' + (ds.length > 5 ? more('Xem thêm ' + (ds.length - 5) + ' bộ', '<div class="luu-ds">' + ds.slice(5).join('') + '</div>') : '') + '</div>';
  }
  // Tổng kết từ hai lần đã dò trở lên: đây là chỗ thấy các bộ đề xuất có hơn chọn bừa hay không.
  // Sai số tính theo số kỳ chứ không theo số bộ, vì các bộ của cùng một kỳ đi cùng nhau: thà nói "chưa rõ" còn hơn khen nhầm.
  function tongLuuHtml(ds, kq) {
    var xong = ds.filter(function (p) { return kq[p.id] && !kq[p.id].pending; }); if (xong.length < 2) return '';
    var g = U.game(), t = gopLuu(xong, kq), k = g.nMain, M = g.max, bua = k * k / M, tb = t.tong / t.bo, sai = 2 * Math.sqrt(bua * (1 - k / M) * (M - k) / (M - 1) / t.soKy);
    return '<div class="facts luu-tong">' + fact('Đã dò', fi(t.bo) + ' bộ, ' + fi(t.soKy) + ' kỳ') +
      fact('Mỗi bộ trùng trung bình', fd(tb, 2) + ' số', '', 'Chọn bừa thì trùng ' + fd(bua, 2) + ' số. ' + (Math.abs(tb - bua) <= sai ? 'Chênh lệch này vẫn trong mức may rủi.' : tb > bua ? 'Đang hơn chọn bừa, cần theo dõi thêm.' : 'Đang kém chọn bừa, cần theo dõi thêm.')) +
      fact('Số bộ trúng giải', fi(t.trung) + ' / ' + fi(t.bo)) + fact('Nếu mua thật', 'hết ' + money(t.ve) + '<br>trúng ' + tienTrung(t.tien)) + '</div>';
  }
  // Những dòng nhắc tới các bộ đã lưu: dưới các quả bóng và ở khung kỳ tới của Tổng quan, đầu trang Đề xuất, các nút lưu
  function veDongLuu() {
    var L = X.luu, kq = L.kq, moi = kyMoi(), tt;
    var coKq = function (p) { return kq[p.id] && !kq[p.id].pending; };
    var vua = L.ds.filter(function (p) { return p.forNo === moi; }), cho = L.ds.filter(function (p) { return p.forNo === moi + 1; }), dang = vua.some(function (p) { return !coKq(p); });
    var dem = function (a) { return a.reduce(function (t, p) { return t + p.sets.length; }, 0); }, nCho = dem(cho), khi = khiQuay(moi + 1), t = vua.length && !dang ? gopLuu(vua, kq) : null;
    var dong = function (ky, chinh, phu, cls) { return '<button type="button" class="luu-dong' + (cls || '') + '" data-luu-xem="' + ky + '">' + U.fa('ticket') + '<span><b>' + chinh + '</b>' + (phu ? '<small>' + phu + '</small>' : '') + '</span>' + U.fa('chevron-right') + '</button>'; };
    $('.stage-luu').each(function () {
      dat($(this), !vua.length ? '' : dang || U.coKyMoi() ? dong(moi, 'Đang dò ' + dem(vua) + ' bộ đã lưu…') : t.trung ? dong(moi, (t.trung > 1 ? t.trung + ' bộ đã lưu trúng, ' : 'Trúng ' + giaiGon(t.giai) + ', ') + tienTrung(t.tien), (t.trung > 1 ? 'Cao nhất ' + giaiGon(t.giai) : t.bo > 1 ? '1 trong ' + t.bo + ' bộ đã lưu' : 'Bộ đã lưu') + ', tính như đã mua vé', ' trung') :
        dong(moi, (t.bo > 1 ? t.bo + ' bộ đã lưu' : 'Bộ đã lưu') + ' không trúng', loiKhongTrung(t).replace(/^./, function (c) { return c.toUpperCase(); })));
    });
    $('.next-luu').each(function () { dat($(this), nCho ? dong(moi + 1, nCho + ' bộ đã lưu ' + (khi ? 'sẽ được dò ở kỳ này' : 'chờ kết quả kỳ #' + pad5(moi + 1))) : ''); });
    if (nCho) tt = nCho + ' bộ chờ dò kỳ #' + pad5(moi + 1) + (khi ? ' (' + khi + ')' : '');
    else if (t) tt = 'Kỳ #' + pad5(moi) + ': ' + (t.trung ? t.trung + ' bộ trúng, ' + tienTrung(t.tien) : t.bo > 1 ? 'không bộ nào trúng' : 'không trúng');
    else tt = L.ds.length ? dem(L.ds) + ' bộ, bấm để xem kết quả dò' : 'Chưa có bộ nào của ' + esc(U.game().label);
    $('#dx-luu-tt').html(tt);
    $('.luu-khoi').each(function () { dat($(this), khoiLuu($(this).attr('data-khoi'))); });
  }
  function veLuu() {
    var ds = X.luu.ds, kq = X.luu.kq, khac = {}, h;
    veDongLuu();
    picks().forEach(function (p) { if (p.game !== S.game) khac[p.game] = 1; });
    var ten = S.games.filter(function (x) { return khac[x.code]; }).map(function (x) { return esc(x.label); }).join(' và ');
    if (!ds.length) h = '<p class="note">Bấm nút lưu dưới các bộ số đề xuất: quay xong, ứng dụng tự dò từng bộ và ghi kết quả vào đây. Lưu nhiều kỳ sẽ thấy các bộ đề xuất có hơn chọn bừa hay không.' + (ten ? ' Bộ đã lưu của ' + ten + ' nằm ở loại vé đó.' : '') + '</p>';
    else h = ds.map(function (p) { return lanLuuHtml(p, kq[p.id]); }), h = tongLuuHtml(ds, kq) + h.slice(0, 5).join('') + (h.length > 5 ? more('Xem ' + (h.length - 5) + ' lần lưu trước', h.slice(5).join('')) : '') + '<p class="note luu-chan">Các bộ này chỉ nằm trên máy của bạn, không gửi đi đâu.</p>';
    dat($('#dx-picks'), h);
  }
  function loadPicks() {
    var code = S.game, het = picks(), co = {}, lan = (X.lanDo = (X.lanDo || 0) + 1);
    var ds = het.filter(function (p) { var k = p.game + p.forNo + khoaBo(p.sets); return co[k] ? false : (co[k] = true); }); // cùng kỳ, cùng các bộ mà lưu nhiều lần thì chỉ giữ một
    if (ds.length < het.length) savePicks(ds);
    ds = ds.filter(function (p) { return p.game === code; });
    demMa();
    X.luu = { game: code, ds: ds, kq: X.luu && X.luu.game === code ? X.luu.kq : {} };
    veLuu();
    if (!ds.length) return;
    U.getJson('/api/picks?data=' + encodeURIComponent(JSON.stringify(ds))).done(function (res) {
      U.khiRanh(function () {
        if (S.game !== code || lan !== X.lanDo) return;
        X.luu.kq = {}; res.forEach(function (r) { X.luu.kq[r.id] = r; });
        veLuu();
      });
    }).fail(function (m) { if (S.game === code) $('#dx-picks').attr('data-h', '').html('<div class="alert error">' + esc(m) + '</div>'); });
  }
  // Mở danh sách các bộ đã lưu ở trang Đề xuất, đứng ngay ở kỳ vừa bấm
  function xemLuu() {
    var ky = $(this).attr('data-luu-xem'), cung = S.section === 'de-xuat';
    X.moLuu = true;
    if (!cung) U.di('de-xuat');
    var $d = $('#dx-luu').prop('open', true), $k = $d.find('.pick[data-ky="' + ky + '"]').first();
    if ($d[0]) VLHU.Cuon($k[0] && $k.prev().length ? $k[0] : $d[0], !cung);
  }

  // ---- chuyển các bộ số đã lưu sang lần cài khác: một chuỗi chữ, có mã kiểm để biết dán thiếu hay sai
  var DAU_MA = 'VL1.', kfMa = null;
  function maKiem(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1679616; return ('000' + h.toString(36)).slice(-4); }
  function dongMa(list) { var s = btoa(unescape(encodeURIComponent(JSON.stringify(list)))); return DAU_MA + maKiem(s) + '.' + s; }
  function moMa(t) { // -> { list } hoặc { loi }
    t = String(t || '').replace(/\s+/g, '');
    if (!t) return { loi: 'Dán mã đã sao chép từ ứng dụng cũ.', trong: true };
    var m = /^VL1\.([0-9a-z]{4})\.([A-Za-z0-9+\/=]+)$/.exec(t), list;
    if (!m) return { loi: t.indexOf(DAU_MA) === 0 ? 'Mã bị thiếu. Hãy sao chép lại toàn bộ mã.' : 'Đây không phải mã của ứng dụng này. Mã bắt đầu bằng "VL1."' };
    if (maKiem(m[2]) !== m[1]) return { loi: 'Mã bị thiếu hoặc sai ký tự. Hãy sao chép lại toàn bộ mã.' };
    try { list = JSON.parse(decodeURIComponent(escape(atob(m[2])))); } catch (e) { return { loi: 'Không đọc được mã này.' }; }
    list = (Array.isArray(list) ? list : []).filter(function (p) {
      var g = p && S.games.filter(function (x) { return x.code === p.game; })[0];
      return g && /^[\w-]{1,40}$/.test(p.id) && p.forNo > 0 && p.forNo % 1 === 0 && Array.isArray(p.sets) && p.sets.length > 0 && p.sets.length <= 200 && p.sets.every(function (s) {
        var a = s && s.numbers;
        return Array.isArray(a) && a.length === g.nMain && a.every(function (n, i) { return n % 1 === 0 && n >= 1 && n <= g.max && a.indexOf(n) === i; }) && (s.special == null || (s.special % 1 === 0 && s.special >= 1 && s.special <= g.bonusMax));
      });
    });
    return list.length ? { list: list } : { loi: 'Mã không có bộ số nào dùng được.' };
  }
  function moiTrongMa(list) { var co = picks().map(function (p) { return p.id; }); return list.filter(function (p) { return co.indexOf(p.id) < 0; }); }
  function xetMa() {
    var o = $('#pk-ma')[0]; if (!o || !kfMa) return;
    var r = moMa(o.value), moi = r.list ? moiTrongMa(r.list).length : 0;
    kfMa.kiem.CapNhat(); baoNgay(kfMa, o, o, r.trong ? '' : r.loi || '');
    $('#pk-goi').text(r.list ? 'Mã có ' + r.list.length + ' lần lưu' + (moi === r.list.length ? '.' : moi ? ', ' + moi + ' lần chưa có trên máy này.' : ', tất cả đã có trên máy này.') : r.trong ? 'Chạm giữ vào ô rồi chọn Dán.' : '');
  }
  function dungOMa() {
    kfMa = { kiem: CMS.KiemForm.Tao({ form: '#pk-form', quyTac: { '#pk-ma': function () { return moMa($('#pk-ma').val()).loi || ''; } } }), ma: 'kf' + CMS.KiemForm.Dem };
    demMa(); xetMa();
  }
  function demMa() { var n = picks().length; $('#pk-chep').prop('disabled', !n).find('span').text(n ? 'Sao chép mã (' + n + ' lần lưu)' : 'Chưa có bộ số nào để sao chép'); }
  function chepMa() {
    var t = dongMa(picks()), xong = function () { U.toast('success', 'Đã sao chép mã. Mở ứng dụng mới, vào Đề xuất, mở "Các bộ số đã lưu" rồi dán vào ô "Mã từ ứng dụng cũ".'); };
    var tay = function () { // trình duyệt không cho ghi bộ nhớ tạm: đặt mã vào ô và bôi đen để tự chép
      var o = $('#pk-ma').val(t)[0]; o.focus(); o.setSelectionRange(0, t.length);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      if (ok) { o.blur(); $(o).val(''); xong(); } else U.toast('info', 'Mã đã được bôi đen, hãy chọn Sao chép.');
      xetMa();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(xong, tay); else tay();
  }
  function khoiPhuc() {
    if (!kfMa || !kfMa.kiem.Kiem()) return;
    var moi = moiTrongMa(moMa($('#pk-ma').val()).list), het = moi.concat(picks()).sort(function (a, b) { return parseInt(b.id, 10) - parseInt(a.id, 10); });
    if (moi.length && !savePicks(het)) { U.toast('error', 'Máy không cho lưu, chưa khôi phục được.'); return; }
    U.toast(moi.length ? 'success' : 'info', moi.length ? 'Đã khôi phục ' + moi.length + ' lần lưu.' : 'Các bộ số trong mã đều đã có trên máy này.');
    $('#pk-ma').val('').blur(); xetMa(); demMa(); loadPicks();
  }

  /* ============================================================ TỐI ƯU NHIỀU VÉ */
  U.render['nhieu-ve'] = function () {
    var tuy = strategies().filter(function (s) { return s.id !== 'random' && s.id !== 'balanced'; }).map(function (s) { return { id: s.id, ten: s.name }; });
    tuy.splice(1, 0, { id: '', ten: 'Không ưu tiên số nào' });
    var opts = tuy.map(function (s) { return '<option value="' + s.id + '"' + (s.id === X.pfStrat ? ' selected' : '') + '>' + esc(s.ten) + '</option>'; }).join('');
    return U.howto('Nhập số tiền định mua. Ứng dụng chia thành vé 10.000đ theo ba cách rồi cho máy quay thử nhiều kỳ để so sánh. Ba cách có <b>cùng cơ hội trúng giải cao nhất</b>; khác nhau ở chỗ bao lâu mới có vé trúng, mỗi lần trúng bao nhiêu vé ' + qm('do-phu', 'Phủ rộng') + ' và có phải chia giải với nhiều người không ' + qm('ua-chuong', 'Số được nhiều người chọn') + '.') + '<section class="panel" id="pf-form"><div class="form-row"><div class="field"><label class="nhan-o" for="pf-budget">Số tiền mua vé</label><div class="inp-dv"><input class="inp" type="text" inputmode="numeric" autocomplete="off" id="pf-budget" data-ten="Số tiền mua vé" value="' + fi(X.budget) + '"></div><p class="goi-y" id="pf-goi"></p>' +
      '<div class="seg" id="pf-nhanh" role="group" aria-label="Chọn nhanh số tiền" data-khoa="pf-nhanh" style="margin-top:9px">' + [50000, 100000, 200000, 500000].map(function (v) { return '<button type="button" data-tien="' + v + '" aria-pressed="' + (v === X.budget) + '">' + fi(v / 1000) + 'k</button>'; }).join('') + '</div></div>' +
      '<label class="field"><span>Ưu tiên số</span><select id="pf-strat">' + opts + '</select></label>' +
      '<div class="nut-hang"><button class="btn btn-sm" type="button" id="pf-go">' + U.fa('calculator') + 'Tính phương án</button><button class="btn btn-light btn-sm" type="button" id="pf-again">' + U.fa('shuffle') + 'Cách khác</button></div></div></section>' +
      '<div id="pf-out"></div>';
  };
  // ---- số tiền mua vé: tự chấm phần nghìn khi gõ, quá mức thì báo ngay, rời ô thì kiểm đủ các điều kiện
  var TIEN = { min: 10000, max: 2000000, buoc: 10000 }, kfTien = null;
  function docTien() { return +String($('#pf-budget').val() || '').replace(/\D/g, '') || 0; }
  function loiTien(v, dangGo) {
    if (v > TIEN.max) return 'Nhiều nhất là ' + money(TIEN.max) + ' (' + fi(TIEN.max / TIEN.buoc) + ' vé).';
    if (dangGo) return '';
    if (!v) return 'Nhập số tiền mua vé.';
    if (v < TIEN.min) return 'Ít nhất là ' + money(TIEN.min) + ' (một vé).';
    if (v % TIEN.buoc) { var a = Math.floor(v / TIEN.buoc) * TIEN.buoc; return 'Mỗi vé 10.000đ nên số tiền phải chẵn chục nghìn, ví dụ ' + money(a) + (a + TIEN.buoc <= TIEN.max ? ' hoặc ' + money(a + TIEN.buoc) : '') + '.'; }
    return '';
  }
  function xetTien(dangGo) {
    var v = docTien(), loi = loiTien(v, dangGo);
    if (kfTien) { kfTien.kiem.CapNhat(); baoNgay(kfTien, $('#pf-budget')[0], $('#pf-budget')[0], loi); }
    $('#pf-goi').text(v >= TIEN.min && !(v % TIEN.buoc) && v <= TIEN.max ? 'Mua được ' + fi(v / TIEN.buoc) + ' vé, mỗi vé 10.000đ.' : 'Từ ' + money(TIEN.min) + ' đến ' + money(TIEN.max) + ', chẵn chục nghìn.');
    $('#pf-nhanh button').each(function () { this.setAttribute('aria-pressed', String(+$(this).attr('data-tien') === v)); });
    if ($('#pf-nhanh [aria-pressed="true"]').length) { $('#pf-nhanh .tpd-th').css('opacity', 1); CMS.TabPhanDoan.CapNhat($('#pf-nhanh')[0]); } else $('#pf-nhanh .tpd-th').css('opacity', 0);
    return !loi;
  }
  function dinhDangTien(o) { // giữ con trỏ đứng đúng chữ số khi thêm dấu chấm phần nghìn
    var phai = o.value.slice(o.selectionStart == null ? o.value.length : o.selectionStart).replace(/\D/g, '').length, so = o.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8);
    o.value = so ? fi(+so) : '';
    var p = o.value.length, c = 0; while (p > 0 && c < phai) { p--; if (/\d/.test(o.value.charAt(p))) c++; }
    try { o.setSelectionRange(p, p); } catch (e) { /* bỏ qua */ }
  }
  function dungOTien() {
    kfTien = { kiem: CMS.KiemForm.Tao({ form: '#pf-form', quyTac: { '#pf-budget': function () { return loiTien(docTien()); } } }), ma: 'kf' + CMS.KiemForm.Dem };
    xetTien();
  }
  function runPortfolio() {
    if (!kfTien || !kfTien.kiem.Kiem()) return;
    X.budget = docTien();
    var n = X.budget / TIEN.buoc;
    load('/api/portfolio?game=' + S.game + '&n=' + n + '&strategy=' + X.pfStrat + '&seed=' + X.pfSeed, '#pf-out', function (r) { X.pf = r; X.pf.game = S.game; return portfolioHtml(r); }, 'bo');
  }
  function portfolioHtml(r) {
    var g = U.game(), v0 = r.variants[0], co = v0.worth != null;
    var nhat = function (f) { return Math.max.apply(null, r.variants.map(f)); }, any = nhat(function (v) { return v.sim.pAny; }), tien = nhat(function (v) { return v.worth || 0; });
    var chiTiet = function (v) {
      var c = v.coverage, s = v.sim, wd = s.winnersDist, three = 0;
      for (var i = 3; i < wd.length; i++) three += wd[i];
      return more('Chi tiết', '<div class="facts">' + fact('Số được phủ', c.numbers + ' / ' + c.numbersTotal) + fact('Cặp số được phủ', fi(c.pairs) + ' <span class="muted">(' + fpct(c.pairsPct) + ')</span>') +
        (c.specialsTotal ? fact('Số đặc biệt được phủ', c.specials + ' / ' + c.specialsTotal) : '') +
        fact('Hai vé trùng nhau (trung bình / nhiều nhất)', fd(c.meanOverlap, 1) + ' / ' + c.maxOverlap + ' số') + (c.duplicates ? fact('Số vé khác nhau', c.distinct + ' (' + c.duplicates + ' vé trùng)') : '') +
        fact('Kỳ có đúng 1 vé trúng', fpct(wd[1] || 0)) + fact('Kỳ có 2 vé trúng', fpct(wd[2] || 0)) + fact('Kỳ có từ 3 vé trúng', fpct(three)) +
        (v.rival != null ? fact('Số người chọn, so với vé trung bình', ratio(v.rival)) : '') + fact('Tiền trúng trung bình khi quay thử', money(Math.round(s.meanPrize))) + fact('Mức dao động của tiền trúng', money(Math.round(s.sdPrize)), 'tech') + '</div>');
    };
    var ve = function (v) { return '<div class="mini-list ve-ds">' + v.tickets.map(function (t) { return '<div>' + ballsHtml(t.numbers, t.special ? [t.special] : null, 'sm') + '</div>'; }).join('') + '</div>'; };
    var h = '<section class="panel">' + head(fi(r.n) + ' vé, ' + money(r.cost), 'Cơ hội trúng giải cao nhất là 1 trên ' + fi(1 / v0.exact.pJackpot) + ', như nhau với mọi cách mua ' + r.n + ' vé khác nhau.') +
      table(['Cách mua', { h: 'Có vé trúng', r: 1 }].concat(co ? [{ h: 'Nhận lại', r: 1 }] : []), r.variants.map(function (v) {
        return ['<b>' + esc(v.name.replace(/ \(.*/, '')) + '</b>', { v: '<b>' + fpct(v.sim.pAny) + '</b>', c: v.sim.pAny >= any - 0.004 ? 'tot' : '' }].concat(co ? [{ v: '<b>' + tienVe(v.worth) + '</b>', c: v.worth >= tien * 0.998 ? 'tot' : '' }] : []);
      }), '', 'gon') + '<p class="note" style="margin-top:10px">"Có vé trúng" là tỷ lệ kỳ có ít nhất một vé trúng, máy quay thử ' + fi(r.sims) + ' kỳ ' + qm('mo-phong', 'Mô phỏng') + '.' +
      (co ? ' "Nhận lại" là mức trung bình ở kỳ tới sau thuế; riêng các giải cố định trả lại ' + money(Math.round(v0.exact.expectedFixed)) + ', cách nào cũng vậy.' : '') + '</p></section>';
    h += '<div class="grid-3">' + r.variants.map(function (v, i) {
      return '<section class="panel">' + head(v.name, esc(v.note)) + (i || v.tickets.length > 20 ? more('Xem ' + v.tickets.length + ' vé', ve(v)) : ve(v)) + chiTiet(v) + khungLuu(v.id) + '</section>';
    }).join('') + '</div>';
    return h + (U.specialPick(g) ? '<p class="note">Với ' + esc(g.label) + ', mua ' + g.bonusMax + ' vé mang đủ ' + g.bonusMax + ' số đặc biệt khác nhau thì kỳ nào cũng có ít nhất một vé trúng (ít nhất là giải Khuyến Khích).</p>' : '');
  }

  /* ============================================================ KIỂM CHỨNG (BACKTEST) */
  U.render['kiem-chung'] = function () { return '<div id="bt-body"></div>'; };
  function loadBacktest() { load('/api/insight?game=' + S.game, '#bt-body', function (ins) { X.ins = ins; return doanDuocHtml(ins) + backtestHtml(ins.backtest); }); }
  // Đường tích lũy: mỗi điểm là tổng số quả trùng tính từ kỳ đầu, so với chọn bừa; dải nền là nơi 95% người chọn bừa rơi vào
  function curveKhoang(bt) {
    var s = bt.strategies.filter(function (o) { return o.id === X.curve; })[0] || bt.strategies[0], n = s.curve.length, bien = bt.baseline.envelope;
    var ds = s.curve.map(function (v, i) { return { y: v, lo: -bien[i], hi: bien[i], k: Math.round((i + 1) * bt.draws / n) }; });
    return [{ ten: 'Tất cả', diem: ds }, { ten: 'Nửa sau', diem: ds.slice(Math.floor(n / 2)) }, { ten: '1/4 cuối', diem: ds.slice(Math.floor(n * 3 / 4)) }];
  }
  function curveHtml(bt) {
    return VLHU.Cho('BieuDoDuong', {
      tieuDe: 'Số quả trùng cộng dồn so với chọn bừa', khoang: curveKhoang(bt), moc: 0, vung: true, truc: function (v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + fi(Math.abs(v)); },
      doc: function (d) {
        var ngoai = Math.abs(d.y) > d.hi;
        return { nhan: 'Sau ' + fi(d.k) + ' kỳ đã thử', gia: (d.y >= 0 ? '+' : '−') + fd(Math.abs(d.y), 1) + ' số trùng', dam: ngoai ? (d.y > 0 ? 'trên dải nền' : 'dưới dải nền') : 'trong dải nền', phu: 'dải nền: ±' + fd(d.hi, 0) + ' số', the: 'kỳ thử ' + fi(d.k) };
      }
    }, 320) + '<div class="legend"><span><span class="sw" style="background:var(--den)"></span><span id="bt-curve-ten">' + esc(stratTen(bt)) + '</span></span><span><span class="sw" style="background:var(--band)"></span>Nơi 95% người chọn bừa rơi vào</span></div>';
  }
  // Hai thanh cùng thước: cách đơn giản và cách đang dùng, thanh ngắn hơn là sát hơn
  function ss2(ten, cu, moi, chu, tenCu) {
    var m = Math.max(cu, moi);
    return '<div class="ss2"><h3>' + ten + '</h3><div class="ss2-d"><span>' + tenCu + '</span><i style="--v:' + (cu / m).toFixed(3) + '"></i><b>' + chu(cu) + '</b></div>' +
      '<div class="ss2-d moi"><span>Ứng dụng</span><i style="--v:' + (moi / m).toFixed(3) + '"></i><b>' + chu(moi) + '</b></div></div>';
  }
  function doanDuocHtml(ins) {
    var f = ins.forecast, p = ins.popularity, c = p && p.check, g = U.game(); if (!f) return '';
    var pc = function (v) { return fd(v * 100, 1) + '%'; }, ds = f.recent.slice(-8).reverse(), ten = g.code === '535' ? 'Độc Đắc' : g.code === '655' ? 'Jackpot 1' : 'Jackpot';
    return '<section class="panel">' + head('Những gì đoán trước được', 'Trung bình dự báo lệch bao nhiêu, thử trên ' + fi(f.draws) + ' kỳ gần nhất, kỳ nào cũng chỉ dùng dữ liệu có trước nó. Thanh càng ngắn càng sát ' + qm('uoc-tinh', 'Số dự báo') + '.') +
      ss2(ten + ' của kỳ tới', f.jackpot.simple, f.jackpot.err, gonTien, 'Cộng mức tăng thường thấy') + ss2('Số vé sẽ bán ra', f.tickets.simple, f.tickets.err, pc, 'Lấy mức gần đây') +
      (c ? ss2('Số vé trúng ' + esc(c.tier) + ', khi biết bộ số vừa ra', c.errFlat, c.err, pc, 'Coi như chọn đều') : '') +
      more('Dự báo và thực tế ' + ds.length + ' kỳ gần nhất', table(['Kỳ', { h: 'Dự báo', r: 1 }, { h: 'Thật', r: 1 }, { h: 'Lệch', r: 1 }], ds.map(function (x) {
        var d = (x[2] - x[1]) / 1e9; return ['#' + pad5(x[0]), fd(x[2] / 1e9, 2) + ' tỷ', '<b>' + fd(x[1] / 1e9, 2) + '</b> tỷ', (d >= 0 ? '+' : '−') + fd(Math.abs(d), 2)];
      }), '', 'gon')) + '</section><h2 class="ngan">Số nào sẽ ra thì không đoán được</h2>';
  }
  function stratTen(bt) { return (bt.strategies.filter(function (o) { return o.id === X.curve; })[0] || bt.strategies[0]).name + ': số quả trùng cộng dồn, so với chọn bừa'; }
  function backtestHtml(bt) {
    if (!bt) return '<div class="alert info">Chưa đủ số kỳ để kiểm chứng.</div>';
    var e = bt.expected, base = bt.baseline, real = bt.strategies.filter(function (s) { return s.id !== 'random'; });
    var sigOf = function (s) { return s.pHolm != null && s.pHolm < 0.05 && s.z > 0; };
    var h = howto('Với từng kỳ đã quay, ứng dụng chỉ dùng kết quả của các kỳ trước đó để chọn vé theo từng cách, rồi so với kết quả thật. Đồng thời cho ' + fi(base ? bt.sims : 0) + ' người chọn bừa mua vé trên đúng các kỳ đó để làm mốc. Một cách chọn chỉ có giá trị khi trúng nhiều hơn chọn bừa một cách rõ ràng, không phải do may rủi. ' + qm('kiem-chung', 'Kiểm chứng'));
    h += '<div class="kpis">' + kpi('Số kỳ đã thử', fi(bt.draws), fdate(bt.from) + ' – ' + fdate(bt.to) + '; ' + bt.warmup + ' kỳ đầu chỉ dùng làm dữ liệu khởi đầu') +
      kpi('Vé chọn bừa trùng trung bình', fd(e.hits, 2) + ' số', 'mỗi kỳ; ' + fpct(e.pAny) + ' số vé trúng một giải nào đó') +
      kpi('Cách chọn số hơn chọn bừa', bt.significant.length + ' / ' + real.length, bt.significant.length ? 'cần theo dõi thêm' : 'không cách nào hơn chọn bừa một cách rõ ràng', bt.significant.length ? 'bad' : 'good') +
      kpi('Người chọn bừa (người ở giữa)', thuVe(base.roi.median), 'thu về trên mỗi 100.000đ bỏ ra ' + qm('trung-vi', 'Trung vị')) + '</div>';
    h += '<section class="panel">' + head('Mỗi vé trùng trung bình bao nhiêu số', 'Chấm là kết quả của từng cách chọn, vạch ngang hai bên là ' + term('khoang', 'khoảng dao động') + '. Vạch đứt là mức của vé chọn bừa (' + fd(e.hits, 2) + ' số); dải nền là nơi 95% người chọn bừa rơi vào. Chấm nằm trong dải nền nghĩa là không khác chọn bừa.') +
      ciChart(bt.strategies.map(function (s) {
        return { label: s.name, v: s.mean, lo: s.ci[0], hi: s.ci[1], hl: s.id === 'random', tip: '<b>' + esc(s.name) + '</b><br>Mỗi vé trùng trung bình ' + fd(s.mean, 3) + ' số<br>' + (sigOf(s) ? 'Hơn chọn bừa, cần theo dõi' : 'Không hơn chọn bừa') };
      }), e.hits, { band: [base.hits.lo, base.hits.hi], title: 'Số quả trùng trung bình mỗi vé', fmt: function (t) { return fd(t, 2); } }) + '</section>';
    h += '<section class="panel">' + head('Kết quả từng cách chọn số', 'Cột "Thu về" là số tiền trúng khi bỏ ra 100.000đ mua vé theo cách đó ' + qm('thu-ve', 'Thu về trên mỗi 100.000đ') + '. "Xếp trên" là cách đó tốt hơn bao nhiêu phần trăm trong ' + fi(bt.sims) + ' người chọn bừa.') +
      gapBang(['Cách chọn số', { h: 'Trùng mỗi vé', r: 1 }, { h: 'Số vé trúng', r: 1 }, { h: 'Tổng thưởng', r: 1 }, { h: 'Thu về', r: 1 }, { h: 'Xếp trên', r: 1 }, { h: 'Kết luận', k: 1 },
        { h: 'z', r: 1, t: 1 }, { h: 'p', r: 1, t: 1 }, { h: 'p hiệu chỉnh', r: 1, t: 1 }, { h: 'AUC', r: 1, t: 1 }, { h: 'z kiểm chứng độc lập', r: 1, t: 1 }],
        bt.strategies.map(function (s) {
          return [esc(s.name) + ' <span class="tag">' + esc(s.group) + '</span>', fd(s.mean, 2) + ' số', fi(s.wins) + ' <span class="muted">(' + fpct(s.winRate) + ')</span>', gon(moneyShort(s.won)),
            thuVe(s.roi), fd(s.mcWonPct * 100, 0) + '%', s.id === 'random' ? '<span class="muted small">mốc so sánh</span>' : sigOf(s) ? badge('watch', 'Hơn chọn bừa') : badge('ok', 'Như chọn bừa'),
            { v: zf(s.z), c: zCls(s.z) }, pv(s.p), s.pHolm == null ? '–' : { v: pv(s.pHolm), c: s.pHolm < 0.05 ? 'hot-1' : '' }, s.auc == null ? '–' : fd(s.auc, 4), { v: zf(s.hold.z), c: zCls(s.hold.z) }];
        }), 5, 'cách chọn số') + '</section>';
    var sel = bt.selection, held = sel.holdP < 0.05 && sel.holdZ > 0;
    h += '<div class="grid-2"><section class="panel">' + head('Đường tích lũy theo thời gian', 'Đường đi lên đều và thoát khỏi dải nền thì cách chọn đó mới có lợi thế thật. Đường loanh quanh trong dải nền là do may rủi.',
      '<select id="bt-curve" aria-label="Chọn cách chọn số" style="width:100%">' + bt.strategies.map(function (s) { return '<option value="' + s.id + '"' + (s.id === X.curve ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>') +
      '<div id="bt-curve-out">' + curveHtml(bt) + '</div></section>' +
      '<section class="panel">' + head('Chọn cách "tốt nhất" rồi thử lại', 'Thử nhiều cách thì luôn có một cách trông tốt nhờ may mắn. Phép thử công bằng: chọn cách tốt nhất trên ' + fi(sel.trainDraws) + ' kỳ đầu, rồi xem nó làm được gì ở ' + fi(sel.holdDraws) + ' kỳ sau mà nó chưa từng thấy.') +
      '<div class="facts">' + fact('Tốt nhất ở ' + fi(sel.trainDraws) + ' kỳ đầu', esc(sel.name)) + fact('Ở ' + fi(sel.holdDraws) + ' kỳ sau', held ? 'vẫn hơn chọn bừa' : 'không còn hơn chọn bừa') +
      fact('z ở giai đoạn dò tìm / kiểm chứng', zf(sel.trainZ) + ' / ' + zf(sel.holdZ), 'tech') + fact('p ở giai đoạn kiểm chứng', pv(sel.holdP), 'tech') +
      fact('Kết luận', held ? badge('watch', 'Giữ được lợi thế, cần theo dõi') : badge('ok', 'Lợi thế biến mất khi thử lại')) + '</div></section></div>';
    var segW = function (z) { return Math.abs(z) < 1 ? 'ngang' : z > 0 ? (z >= 2 ? 'hơn rõ' : 'hơn chút') : (z <= -2 ? 'kém rõ' : 'kém chút'); };
    h += '<section class="panel">' + head('Có ổn định qua 4 giai đoạn không', 'So với chọn bừa trong từng phần tư thời gian. Cách chọn có giá trị thật phải "hơn" đều đặn; lúc hơn lúc kém là do may rủi.') +
      gapBang(['Cách chọn số'].concat(bt.strategies[0].segments.map(function (sg) { return { h: fdate(sg.from).slice(3) + ' – ' + fdate(sg.to).slice(3), r: 1 }; })), bt.strategies.map(function (s) {
        return [esc(s.name)].concat(s.segments.map(function (sg) { return { v: segW(sg.z) + tech(' (' + zf(sg.z) + ')'), c: U.heatClass(sg.z) }; }));
      }), 5, 'cách chọn số', 'hai') + '</section>';
    var pf = bt.portfolio;
    h += '<div class="grid-2"><section class="panel">' + head('Mua ' + pf.tickets + ' vé mỗi kỳ: phủ rộng hay chọn bừa', 'Phủ rộng là ' + pf.tickets + ' vé không trùng số nhau ' + qm('do-phu', 'Phủ rộng') + '. Kỳ có vé trúng nhiều hơn, nhưng tổng tiền thưởng tính trung bình không tăng.') +
      '<div class="facts">' + fact('Kỳ có ít nhất 1 vé trúng (phủ rộng)', '<b>' + fpct(pf.spread.anyRate) + '</b>') +
      fact('Cùng số vé, chọn bừa', fpct(pf.random.anyRate.median) + ' <span class="muted">(thường từ ' + fpct(pf.random.anyRate.lo) + ' đến ' + fpct(pf.random.anyRate.hi) + ')</span>') +
      fact('Bỏ 100.000đ, phủ rộng thu về', thuVe(pf.spread.roi)) + fact('Bỏ 100.000đ, chọn bừa thu về', thuVe(pf.random.roi.median) + ' <span class="muted">(người ở giữa)</span>') + '</div></section>';
    if (bt.timing && bt.timing.roi) {
      var tm = bt.timing;
      h += '<section class="panel">' + head('Chỉ mua ở kỳ chia giải', 'Mỗi ' + term('chia-giai', 'kỳ chia giải') + ' mua ' + tm.perDraw + ' vé chọn bừa, kỳ khác không mua. Quy tắc chỉ dùng thông tin biết trước kỳ quay; máy tính đóng vai nhiều người chơi.') +
        '<div class="facts">' + fact('Số kỳ chia giải đã có', tm.draws + ' <span class="muted">(' + tm.rolled + ' kỳ thật sự chia, ' + (tm.draws - tm.rolled) + ' kỳ có người trúng Độc Đắc trước)</span>') +
        fact('Tổng tiền mua vé', money(tm.cost)) + fact('Bỏ 100.000đ, người ở giữa thu về', '<b>' + thuVe(tm.roi.median) + '</b>') + fact('Tính trung bình mọi người', thuVe(tm.roi.mean)) +
        fact('Thường từ', thuVe(tm.roi.lo) + ' đến ' + thuVe(tm.roi.hi)) + fact('Số người có lãi', fpct(tm.pProfit)) + fact('So với mua mọi kỳ (người ở giữa)', thuVe(base.roi.median)) + '</div></section>';
    } else {
      h += '<section class="panel">' + head('Cách thử được thiết kế để không tự lừa mình', '') + '<div class="facts">' +
        fact('Chọn vé cho kỳ nào', 'chỉ dùng các kỳ trước kỳ đó') + fact('Tiền thưởng', 'theo bảng giải thật của từng kỳ') +
        fact('Mốc so sánh', fi(bt.sims) + ' người chọn bừa trên đúng các kỳ đó') + fact('Xét nhiều cách cùng lúc', 'đã tính để tránh gặp may ' + qm('nhieu-lan', 'Thử nhiều lần')) + fact('Mở lại có ra kết quả khác?', 'không, máy tính quay thử theo trình tự cố định') + '</div></section>';
    }
    h += '</div><p class="note">Kết luận chỉ đáng tin cho số quả trùng và các giải nhỏ. Giải cao nhất quá hiếm: trong ' + fi(bt.draws) + ' kỳ, một vé gần như chắc chắn không trúng lần nào, nên không có dữ liệu nào đủ để đánh giá cách chọn số nào dễ trúng giải cao nhất hơn.</p>';
    return h;
  }

  /* ============================================================ XÁC SUẤT & KỲ VỌNG */
  U.render['xac-suat'] = function () { return '<div id="pr-body"></div>'; };
  function loadProb() {
    load(['/api/prob?game=' + S.game, '/api/insight?game=' + S.game], '#pr-body', function (pr, ins) { X.pr = pr; return probHtml(pr, ins); });
  }
  function probHtml(pr, ins) {
    var g = U.game(), ev = pr.ev, hs = pr.history.summary, fc = pr.forecast;
    var h = howto('Cơ hội trúng được tính chính xác bằng cách đếm tổ hợp, không phải ước đoán. "Nhận lại" là tổng tiền thưởng chia đều cho mọi vé: cho biết tính trung bình một vé 10.000đ nhận về bao nhiêu ' + qm('nhan-lai', 'Trung bình một vé nhận lại') + '. Dưới 10.000đ là người mua lỗ.');
    h += '<div class="kpis">' + kpi('Số vé khác nhau có thể mua', fi(pr.total), 'vé nào cũng có cơ hội như nhau') + kpi('Trúng một giải bất kỳ', '1 trên ' + fd(1 / pr.pAny, 1), 'tức ' + fpct(pr.pAny) + ' số vé') +
      kpi('Trung bình 1 vé nhận lại', back(ev.net.ratio), 'trên vé 10.000đ ở kỳ tới, đã trừ thuế và tính việc chia giải') +
      kpi('Hòa vốn khi giải cao nhất', ev.breakEvenNet ? '≈ ' + U.moneyParts(ev.breakEvenNet).join(' <i class="dv">') + '</i>' : 'không đạt được', 'đã tính thuế và việc nhiều người cùng trúng ' + qm('hoa-von', 'Hòa vốn')) + '</div>';
    h += '<section class="panel">' + head('Cơ hội trúng từng giải', 'Giá trị giải tích lũy của kỳ tới là ' + term('uoc-tinh', 'số dự báo') + ', theo khoảng ' + U.soVe(fc.tickets) + ' sẽ bán ra.') +
      '<div class="recent">' + pr.tiers.map(function (t, i) {
        return '<div class="ky"><div class="ky-id"><b>' + esc(t.name) + '</b>' + (t.jackpot ? ' <i class="tag">tích lũy</i>' : '') + '<span>1 trên ' + fi(t.oneIn) + '</span></div><div class="ky-tien">' + moneyShort(ev.net.parts[i].value) + '<span>góp ' + money(Math.round(ev.net.parts[i].ev)) + '</span></div>' +
          '<p class="note tech" style="grid-column:1/-1">Số vé trúng: ' + fi(t.ways) + ' / ' + fi(pr.total) + '; xác suất ' + fprob(t.p) + '</p></div>';
      }).join('') + '<div class="ky"><div class="ky-id"><b>Không trúng</b><span>' + fpct(pr.pNone) + ' số vé</span></div><div class="ky-tien"><span class="tech">' + fi(Math.round(pr.pNone * pr.total)) + ' vé</span></div></div></div>' +
      '<p class="note" style="margin-top:12px">Bên phải là giá trị giải ở kỳ tới; "góp" là phần giải đó đóng vào số tiền trung bình một vé 10.000đ nhận lại.</p>' +
      '<div class="facts" style="margin-top:14px">' + fact('Nhận lại trung bình, chưa trừ thuế, coi như không ai cùng trúng', back(ev.nominal.ratio)) +
      fact('Tính thêm việc nhiều người cùng trúng phải chia giải ' + qm('chia-jackpot', 'Chia giải'), back(ev.shared.ratio)) + fact('Trừ thêm thuế 10% phần thưởng vượt 10 triệu ' + qm('thue', 'Thuế'), '<b>' + back(ev.net.ratio) + '</b>') +
      fact('Riêng các giải có số tiền cố định', back(ev.nominal.fixedRatio)) + '</div>' +
      '<div class="set-actions"><button type="button" class="btn btn-light btn-sm" id="pr-verify">' + U.fa('flask') + 'Quay thử 300.000 kỳ để kiểm tra lại</button></div><div id="pr-verify-out" style="margin-top:12px"></div></section>';

    if (fc.rolldown) {
      var st = fc.rolldown, rs = fc.rollStats || {};
      h += '<section class="panel">' + head('Kỳ chia giải ' + qm('chia-giai', 'Kỳ chia giải'), 'Khi Độc Đắc vượt ' + moneyShort(st.over) + ' mà chưa ai trúng, kỳ quay ' + esc(st.rollTime.replace(':00', 'h')) + ' ngày hôm sau là kỳ chia giải: nếu vẫn không ai trúng Độc Đắc thì toàn bộ Độc Đắc chia cho các giải dưới (Nhất 1/3; Nhì, Ba, Tư, Năm mỗi giải 1/6).') +
        (st.pending ? '<div class="callout" style="margin-bottom:14px"><h3>Sắp tới: ' + esc(st.rollTime.replace(':00', 'h')) + ' ngày ' + fdate(st.rollDate) + ', kỳ #' + pad5(st.rollNo) + '</h3><p>Còn ' + st.drawsLeft + ' kỳ nữa. Độc Đắc hiện tại ' + moneyShort(st.jackpot) +
          '. Kỳ đó chỉ thành kỳ chia giải nếu từ giờ đến lúc đó không ai trúng Độc Đắc.</p></div>' : '<p class="note" style="margin-bottom:12px">Hiện chưa có kỳ chia giải nào sắp tới. Độc Đắc đang ở ' + moneyShort(st.jackpot) + '.</p>') +
        '<div class="facts">' + (rs.count ? fact('Số kỳ chia giải đã có', rs.count, '', rs.rolled + ' kỳ chia xuống các giải dưới, ' + (rs.count - rs.rolled) + ' kỳ có người trúng Độc Đắc') +
          fact('Kỳ mà một vé 10.000đ đáng giá trên 10.000đ', '<b>' + rs.above1 + ' / ' + rs.count + '</b>', '', 'tính trung bình mọi vé, chưa trừ thuế') +
          fact('Thấp nhất đến cao nhất', back(rs.min) + ' đến ' + back(rs.max)) + fact('8 kỳ gần đây', back(Math.min.apply(null, rs.recent.map(function (x) { return x.ratio; }))) + ' đến ' + back(Math.max.apply(null, rs.recent.map(function (x) { return x.ratio; }))), '', 'bán trung bình ' + U.soVe(rs.recent.reduce(function (t, x) { return t + x.tickets; }, 0) / rs.recent.length) + ' mỗi kỳ; càng đông người mua thì càng thấp') : '') +
        fact('Kỳ thường, một vé nhận lại', back(hs.meanRatioNormal)) + '</div>';
      if (pr.rollScenarios) {
        h += '<h3 style="margin-top:18px">' + (fc.rollNext ? 'Kỳ chia giải sắp tới' : 'Khi có kỳ chia giải') + ': một vé nhận lại bao nhiêu</h3><p class="note" style="margin:6px 0 10px">Càng nhiều người mua thì phần chia cho mỗi vé càng nhỏ. Tính với Độc Đắc ' + moneyShort(pr.rollBefore) + ' lúc mở bán, sau thuế.' + (fc.rollNext ? ' Dòng đậm là mức dự báo.' : '') + '</p>' +
          table(['Số vé bán ra', { h: 'Độc Đắc', r: 1 }, { h: 'Một vé nhận lại', r: 1 }, { h: 'Không ai trúng Độc Đắc', r: 1, t: 1 }], pr.rollScenarios.map(function (s) {
            var b = s.expected; return [(b ? '<b>' : '') + U.soVe(s.tickets).replace(' vé', '') + (b ? '</b>' : ''), moneyShort(s.jackpot).replace(' đồng', ''), { v: '<b>' + back(s.net) + '</b>', c: s.net >= 1 ? 'hot-1' : '' }, fpct(s.pNoJackpot)];
          }), '', 'gon') + '<p class="note" style="margin-top:8px">Ô tô màu: từ 10.000đ trở lên. Bộ số ít người chọn được chia nhiều hơn mức này, vì ít người cùng trúng.</p>';
      }
      h += '<p class="note" style="margin-top:12px">Nhận lại trung bình cao không có nghĩa là dễ có lãi: phần lớn số tiền nằm ở các giải rất khó trúng, nên đa số người mua ít vé vẫn lỗ. Phần "Chỉ mua ở kỳ chia giải" ở mục Kiểm chứng cho thấy kết quả khi thử thật trên các kỳ đã quay.</p></section>';
    }
    if (pr.cap) {
      h += '<div class="alert info">Quy định trần của ' + esc(g.label) + ': khi ' + esc(pr.tiers[pr.cap.tier].name) + ' vượt ' + moneyShort(pr.cap.max) + ' mà kỳ đó không ai trúng nhưng có người trúng ' + esc(pr.tiers[pr.cap.to].name) +
        ', toàn bộ phần vượt được cộng cho ' + esc(pr.tiers[pr.cap.to].name) + '. Các con số ở trên đã tính quy định này.</div>';
    }
    // Mỗi điểm một kỳ; các kỳ nhận lại quá 30.000đ vẽ ở mức 30.000đ cho dễ nhìn, con số đọc được vẫn là số thật
    var ds = pr.history.series.map(function (r) { return { y: Math.min(r[1], 3), r: r[1], no: r[0], danhDau: !!r[2], jp: r[3], ve: r[4], ngay: r[5] }; }), marks = ds.filter(function (d) { return d.danhDau; });
    var khoang = [{ ten: 'Tất cả', diem: ds }]; [300, 100, 30].forEach(function (n) { if (ds.length > n) khoang.push({ ten: n + ' kỳ', diem: ds.slice(-n) }); });
    var best = hs.best.slice(0, 8);
    h += '<section class="panel">' + head('Mỗi kỳ đã quay, 1 vé nhận lại bao nhiêu', 'Tính từ bảng giải thật và đúng số vé đã bán của từng kỳ (chưa trừ thuế) ' + qm('so-ve', 'Số vé bán ra') + '. Vạch đứt là 10.000đ, mức hòa vốn.' + (marks.length ? ' Chấm vàng là kỳ chia giải.' : '')) +
      VLHU.Cho('BieuDoDuong', { tieuDe: 'Số tiền nhận lại trên vé 10.000đ theo từng kỳ', khoang: khoang, moc: 1, tuKhong: true, truc: function (v) { return v ? fi(v * 10) + 'k' : '0'; },
        doc: function (d) { return { nhan: 'Kỳ #' + pad5(d.no) + ', ' + fdate(d.ngay) + (d.danhDau ? ', kỳ chia giải' : ''), gia: back(d.r), dam: d.r >= 1 ? 'từ mức hòa vốn trở lên' : 'dưới mức hòa vốn', phu: 'giải cao nhất ' + moneyShort(d.jp) + ', bán ' + fi(d.ve) + ' vé', the: fdate(d.ngay), mau: d.r >= 1 ? 'up' : '' }; }
      }, 320) +
      '<div class="kpis" style="margin-top:16px">' + kpi('Trung bình mọi kỳ', back(hs.meanRatio), 'trên vé 10.000đ, ' + fi(hs.draws) + ' kỳ') + kpi('Số kỳ nhận lại từ 10.000đ', fi(hs.above1), 'trong ' + fi(hs.draws) + ' kỳ') +
      kpi('Tỷ lệ trả thưởng thực tế', ratio(hs.payout), 'tổng tiền đã trả thưởng / tiền bán vé (quy định: 55%)') + kpi('Vé bán ra gần đây', fi(hs.meanTickets), 'trung bình mỗi kỳ, 30 kỳ gần nhất') + '</div>' +
      '<h3 style="margin:20px 0 4px">Những kỳ nhận lại nhiều nhất</h3>' + kyTot(best.slice(0, 4)) + (best.length > 4 ? more('Xem thêm ' + (best.length - 4) + ' kỳ', kyTot(best.slice(4))) : '') + '</section>';
    h += '<section class="panel">' + head('Mua nhiều vé khác nhau', 'Cơ hội giải cao nhất tăng đúng theo số vé khác nhau. Cột "có vé trúng" là cơ hội có ít nhất 1 vé trúng khi các vé chọn bừa; mục Tối ưu nhiều vé cho thấy cách mua phủ rộng làm con số này cao hơn.') +
      table(['Số vé', { h: 'Giải cao nhất', r: 1 }, { h: 'Có vé trúng', r: 1 }, { h: 'Số vé trúng trung bình', r: 1, t: 1 }], pr.multi.map(function (m) {
        return ['<b>' + fi(m.n) + '</b><br><span class="muted small">' + money(m.cost) + '</span>', '1 trên ' + fi(1 / m.pJackpot), fpct(m.pAny), fd(m.prizes, 2)];
      }), '', 'gon') + '</section>';
    if (ins && ins.popularity) h += popularityHtml(ins.popularity, g, fc.tickets, pr);
    return h;
  }
  function kyTot(ds) {
    return '<div class="recent">' + ds.map(function (b) {
      return '<div class="ky"><div class="ky-id"><b>#' + pad5(b.no) + '</b>' + (b.rolldown ? ' <i class="tag won">chia giải</i>' : b.jackpotWon ? ' <i class="tag">có người trúng</i>' : '') + '<span>' + fdate(b.date) + '</span></div><div class="ky-tien">' + back(b.ratio) + '<span>1 vé nhận lại</span></div>' +
        '<p class="note" style="grid-column:1/-1">Giải cao nhất ' + moneyShort(b.jackpot) + ', bán ' + (b.exact ? '' : 'khoảng ') + fi(b.tickets) + ' vé</p></div>';
    }).join('') + '</div>';
  }
  function popularityHtml(p, g, tickets, pr) {
    var c = p.check, k = g.nMain, cells = p.numbers.map(function (x) {
      return { n: x.n, val: '×' + fd(x.index, 2), cls: U.heatClass(Math.log(x.index) / 0.035), tip: '<b>Số ' + pad2(x.n) + '</b><br>Được chọn ×' + fd(x.index, 2) + ' so với mức trung bình (thường từ ×' + fd(x.lo, 2) + ' đến ×' + fd(x.hi, 2) + ')<br>' + (x.q < 0.05 ? 'Khác mức trung bình một cách rõ ràng' : 'Chưa đủ chắc chắn là khác mức trung bình') };
    });
    var srt = p.numbers.slice().sort(function (a, b) { return b.index - a.index; }), kh = function (x) { return '<b class="num">×' + fd(x.index, 2) + '</b> <span class="muted">thường từ ×' + fd(x.lo, 2) + ' đến ×' + fd(x.hi, 2) + '</span>'; };
    var h = '<section class="panel" id="dong-nguoi">' + head('Số nào được nhiều người chọn ' + qm('ua-chuong', 'Số được nhiều người chọn'), 'Đo từ đúng số vé bán ra và số vé trúng từng giải của ' + fi(p.draws) + ' kỳ: kỳ nào ra các số đông người chọn thì có nhiều vé trúng hơn bình thường. ×1,00 là mức trung bình, ×1,10 là đông hơn 10%.') +
      grid(cells) + HEAT_LEGEND.replace('Thấp hơn hẳn', 'Vắng hẳn').replace('Thấp hơn', 'Vắng hơn').replace('Cao hơn hẳn', 'Đông hẳn').replace('Cao hơn', 'Đông hơn') +
      '<div class="hai-ds">' + numList('Đông người chọn nhất', srt.slice(0, 5), kh) + numList('Vắng người chọn nhất', srt.slice(-5).reverse(), kh) + '</div>';
    var tq = p.habits.filter(function (x) { return Math.abs(x.z) >= 3; }).sort(function (a, b) { return Math.abs(b.effect) - Math.abs(a.effect); }), lon = tq.length ? Math.abs(tq[0].effect) : 1;
    if (tq.length) h += '<h3 style="margin-top:20px">Thói quen của người chơi</h3><p class="note" style="margin:6px 0 10px">Thanh sang phải là bộ số có đặc điểm này đông người chọn hơn, sang trái là vắng hơn.</p><div class="tq rank">' + tq.map(function (x) {
      return '<div class="tq-d' + (x.effect > 0 ? ' hon' : '') + '"><span>' + esc(x.name) + '</span><i style="--v:' + (Math.abs(x.effect) / lon).toFixed(3) + '"></i><b>' + (x.effect > 0 ? '+' : '−') + fd(Math.abs(x.effect) * 100, 1) + '%</b></div>';
    }).join('') + '</div>';
    if (c) {
      var big = c.big.filter(function (b) { return b.won >= 200; }).slice(-1)[0] || c.big[0];
      h += '<h3 style="margin-top:22px">Có đáng tin không</h3><p class="note" style="margin:6px 0 12px">Đoán số vé trúng ' + esc(c.tier) + ' của ' + fi(c.draws) + ' kỳ chưa biết chỉ lệch trung bình <b>' + fd(c.err * 100, 1) + '%</b>; coi như ai cũng chọn đều thì lệch ' + fd(c.errFlat * 100, 1) + '%.' + tech(' R² ' + fd(c.r2, 2) + '.') +
        (big ? ' Kiểm tra bằng giải khác: chia các kỳ thành ba nhóm theo độ đông đoán trước, rồi đếm số vé trúng ' + esc(big.name) + ' thật.' : '') + '</p>' +
        (big ? U.rankList(big.groups.map(function (x, i) { return { label: '<span class="nhan">' + ['Vắng', 'Vừa', 'Đông'][i] + '</span>', value: x.ratio, text: '×' + fd(x.ratio, 2), tip: 'Nhóm ' + ['vắng', 'vừa', 'đông'][i] + ': ' + fi(x.won) + ' vé trúng ' + esc(big.name) + ', nếu ai cũng chọn đều thì khoảng ' + fi(x.expected) + ' vé' }; }), { ref: 1, lbl: '46px', refLabel: 'Mức nếu ai cũng chọn đều (×1,00)' }) : '') +
        '<p class="note" style="margin-top:12px">Hầu hết các bộ ' + k + ' số nằm từ ×' + fd(p.rivals[0], 2) + ' đến ×' + fd(p.rivals[1], 2) + ' so với một bộ trung bình.</p>';
    }
    if (p.special) {
      h += '<h3 style="margin-top:20px">Số đặc biệt được chọn nhiều hay ít</h3><p class="note" style="margin:6px 0 10px">Tỷ lệ vé chọn từng số đặc biệt. Nếu mọi người chọn đều thì mỗi số chiếm ' + fpct(1 / g.bonusMax) + '.</p>' +
        U.rankList(p.special.map(function (s) { return { label: U.ball(s.s, 'sm special'), value: s.share, text: fpct(s.share), tip: 'Số đặc biệt ' + s.s + ': ' + fpct(s.share) + ' số vé' }; }), { ref: 1 / g.bonusMax, max: Math.max.apply(null, p.special.map(function (s) { return s.share; })), refLabel: 'Mức nếu mọi số được chọn đều nhau' });
    }
    return h + '<p class="note" style="margin-top:14px">Phần này đo thói quen của người chơi, không đo máy quay. Chọn bộ ít người chọn không làm dễ trúng hơn, chỉ nhận được nhiều tiền hơn nếu trúng giải phải chia.</p></section>';
  }
  function runVerify() {
    var $b = $('#pr-verify').attr('aria-disabled', 'true');
    $('#pr-verify-out').html(CMS.KhungChoTai.Html('the'));
    U.getJson('/api/prob-verify?game=' + S.game + '&sims=300000').done(function (r) {
      CMS.KhungChoTai.Thay('#pr-verify-out', table(['Giải', { h: 'Theo công thức', r: 1 }, { h: 'Máy quay thử', r: 1 }, { h: 'Lệch (σ)', r: 1, t: 1 }], r.tiers.map(function (t) {
        var z = t.se > 0 ? (t.obs - t.p) / t.se : 0;
        return [esc(t.name), fprob(t.p), fprob(t.obs), { v: zf(z), c: Math.abs(z) > 3 ? 'hot-2' : '' }];
      }).concat([['<b>Trúng một giải bất kỳ</b>', fpct(r.pAny), fpct(r.obsAny), zf((r.obsAny - r.pAny) / r.seAny)]]), '', 'hai') +
        '<p class="note" style="margin-top:8px">' + fi(r.sims) + ' kỳ quay thử. Hai cột gần nhau là công thức đúng; các giải quá hiếm có thể không xuất hiện lần nào khi quay thử.</p>');
    }).fail(function (m) { $('#pr-verify-out').html('<div class="alert error">' + esc(m) + '</div>'); }).always(function () { $b.removeAttr('aria-disabled'); });
  }

  /* ============================================================ nối vào app.js */
  var LOADERS = {
    'tong-quan': function () { loadOverviewExtra(); loadPicks(); }, 'phan-tich': loadAnalysis, 'kiem-chung': loadBacktest, 'xac-suat': loadProb,
    'de-xuat': function () { dungOChamDiem(); dungOMa(); runPropose(); loadPicks(); }, 'nhieu-ve': function () { dungOTien(); runPortfolio(); }
  };
  U.onRender = function (id) { if (LOADERS[id] && S.stats && !S.stats.error) LOADERS[id](); };
  // Bóng của kỳ mới đang ra thì dòng "đã lưu" ở Tổng quan chỉ ghi Đang dò; quả cuối lăn vào hốc xong mới báo kết quả
  U.kyMoiQuay = function (dang) { setTimeout(U.sauSanKhau, dang ? 0 : 900); };
  U.sauSanKhau = function () { if (X.luu && X.luu.game === S.game) veDongLuu(); }; // tới giờ quay mà chưa có kết quả: "sẽ được dò" đổi thành "chờ kết quả"

  $(function () {
    $('#view')
      .on('click', '[data-seg]', function () {
        var name = $(this).attr('data-seg'), v = $(this).attr('data-v'), $b = $('#px-body'), huong = $(this).index() > $(this).siblings('[aria-pressed="true"]').index() ? 1 : -1;
        if ($(this).attr('aria-pressed') === 'true') return;
        $(this).closest('.seg').children('button').each(function () { this.setAttribute('aria-pressed', String($(this).attr('data-v') === v)); });
        CMS.TabPhanDoan.CapNhat($(this).closest('.seg')[0]);
        if (name === 'tab') X.tab = v; else if (name === 'win') X.win = +v || 0; else if (name === 'unit') X.unit = v;
        if (!X.explore) return;
        var cu = name === 'win' ? VLHU.Nho($b.find('.slip')[0]) : null, y = window.scrollY;
        $b.html(analysisTab(X.explore));
        if (name === 'win') VLHU.LatO($b.find('.slip')[0], cu);
        else if (name === 'unit') { window.scrollTo(0, y); CMS.TabPhanDoan.Luot($b.find('.table-wrap')[0], huong); }
        else { var tren = $('#view .tabs')[0].getBoundingClientRect().top; if (tren < 0) VLHU.Cuon($('#view .tabs')[0]); VLHU.VaoTrang($b[0], huong); }
        VLHU.Quet($b);
      })
      .on('click', '[data-retry]', function () { U.rerender(); })
      .on('change', '#dx-strat', function () { X.strat = $(this).val(); X.seed = 1; runPropose(); })
      .on('click', '[data-count]', function () {
        X.count = +$(this).attr('data-count') || 5;
        $(this).siblings('button').addBack().each(function () { this.setAttribute('aria-pressed', String(+$(this).attr('data-count') === X.count)); });
        CMS.TabPhanDoan.CapNhat($(this).closest('.seg')[0]); runPropose();
      })
      .on('change', '#dx-div', function () { X.diversify = this.checked; runPropose(); })
      .on('change', '#dx-usew', function () { X.useW = this.checked; $('#dx-strat').prop('disabled', X.useW); runPropose(); })
      .on('input change', '[data-w]', function () {
        var id = $(this).attr('data-w'); X.weights[id] = +$(this).val() || 0;
        $('[data-wv="' + id + '"]').text(X.weights[id]).closest('label').css('--v', X.weights[id]);
      })
      .on('change', '[data-w]', function () { if (X.useW) runPropose(); })
      .on('click', '#dx-go', runPropose)
      .on('click', '#dx-again', function () { X.seed++; runPropose(); })
      .on('click', '[data-luu]', function () {
        var q = nguonLuu($(this).attr('data-luu'));
        if (!q || daLuu(q)) return;
        if (!addPick(S.game, q.no, q.ten, q.bo)) { U.flash('error', 'Máy không cho lưu dữ liệu nên chưa lưu được.'); return; }
        loadPicks();
      })
      .on('click', '[data-luu-xem]', xemLuu)
      .on('click', '#pk-chep', chepMa).on('click', '#pk-mo', khoiPhuc).on('input', '#pk-ma', xetMa)
      .on('click', '[data-pick-del]', function () {
        var id = $(this).attr('data-pick-del');
        var p = picks().filter(function (x) { return x.id === id; })[0]; if (!p) return;
        CMS.XacNhanXoa.Hoi({
          tieuDe: 'Xóa bộ số đã lưu?', noiDung: p.sets.length + ' bộ "' + (p.label || 'không tên') + '" lưu cho kỳ #' + pad5(p.forNo) + ' sẽ bị xóa khỏi máy này và không lấy lại được.',
          xoa: function () { savePicks(picks().filter(function (x) { return x.id !== id; })); U.toast('success', 'Đã xóa các bộ số lưu cho kỳ #' + pad5(p.forNo) + '.'); loadPicks(); }
        });
      })
      .on('click', '#sc-go', runScore)
      .on('click', '#sc-xoa', function () { if (nm) { nm.Xoa(); kfDiem.kiem.Xoa(); $('#sc-out').empty(); nm.Toi(); } })
      .on('click', '#pf-go', runPortfolio)
      .on('change', '#pf-strat', function () { X.pfStrat = $(this).val(); runPortfolio(); })
      .on('click', '#pf-again', function () { X.pfSeed++; runPortfolio(); })
      .on('keydown', '#pf-budget', function (e) { if (e.key === 'Enter') { this.blur(); runPortfolio(); } })
      .on('input', '#pf-budget', function () { dinhDangTien(this); xetTien(true); })
      .on('blur', '#pf-budget', function () { xetTien(); })
      .on('click', '[data-tien]', function () { $('#pf-budget').val(fi(+$(this).attr('data-tien'))); xetTien(); runPortfolio(); })
      .on('change', '#bt-curve', function () {
        X.curve = $(this).val();
        var bt = X.ins && X.ins.backtest, o = $('#bt-curve-out .bd')[0]; if (!bt) return;
        if (o && o._bd) { o._bd.Dat(curveKhoang(bt)); $('#bt-curve-ten').text(stratTen(bt)); } else { $('#bt-curve-out').html(curveHtml(bt)); VLHU.Quet($('#bt-curve-out')); }
      })
      .on('click', '#pr-verify', runVerify);
    document.addEventListener('toggle', function (e) { if (e.target.id === 'dx-luu') X.moLuu = e.target.open; }, true); // trang vẽ lại vẫn giữ danh sách đang mở hay đóng
  });
})(jQuery);
