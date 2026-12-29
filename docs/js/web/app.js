/* Thống kê Vietlott - giao diện (jQuery). Dữ liệu lấy từ server.js qua /api/... */
(function ($) {
  'use strict';

  /* ============================================================ trạng thái */
  var DEFAULT_GAMES = [
    { code: '655', label: 'Power 6/55', nMain: 6, max: 55, hasBonus: true, bonusMax: 55, schedule: { days: [2, 4, 6], times: ['18:00'] } },
    { code: '645', label: 'Mega 6/45', nMain: 6, max: 45, hasBonus: false, bonusMax: 0, schedule: { days: [0, 3, 5], times: ['18:00'] } },
    { code: '535', label: 'Lotto 5/35', nMain: 5, max: 35, hasBonus: true, bonusMax: 12, schedule: { days: [0, 1, 2, 3, 4, 5, 6], times: ['13:00', '21:00'] } },
  ];
  var SECTIONS = [
    { id: 'tong-quan', label: 'Tổng quan', scope: true, sub: 'Kết quả mới nhất, kỳ quay tiếp theo và số lần ra của từng số.' },
    { id: 'phan-tich', label: 'Phân tích', scope: true, sub: 'Số nào ra nhiều, ra ít, vắng bao lâu và máy quay có ngẫu nhiên không.' },
    { id: 'cap-so', label: 'Cặp số', scope: true, sub: 'Chọn số cho vé của bạn để xem số nào hay ra cùng nhau và bộ số đó từng trúng kỳ nào.' },
    { id: 'de-xuat', label: 'Đề xuất bộ số', scope: true, sub: 'Chọn bộ số ít người chọn để khi trúng ít phải chia. Mọi bộ số có cùng cơ hội trúng.' },
    { id: 'nhieu-ve', label: 'Tối ưu nhiều vé', scope: false, sub: 'Có một số tiền thì nên mua các vé thế nào để dễ có ít nhất một vé trúng.' },
    { id: 'kiem-chung', label: 'Kiểm chứng', scope: false, sub: 'Những gì đoán trước được, và kết quả thử từng cách chọn số trên các kỳ đã quay.' },
    { id: 'xac-suat', label: 'Xác suất & tiền thưởng', scope: false, sub: 'Cơ hội trúng từng giải, trung bình một vé nhận lại bao nhiêu và những kỳ đáng mua hơn.' },
    { id: 'the-le', label: 'Thể lệ & cách chơi', scope: false, sub: 'Cách chơi, điều kiện trúng từng giải và cơ hội trúng của từng loại vé.' },
    { id: 'lich-su', label: 'Lịch sử kết quả', scope: false, sub: 'Kết quả 60 kỳ quay gần nhất.' },
    { id: 'thuat-ngu', label: 'Giải thích thuật ngữ', scope: false, sub: 'Các từ dùng trong ứng dụng, giải thích bằng lời thường kèm ví dụ.' }
  ];
  // Các mục trên thanh dưới cùng (điện thoại); các mục còn lại nằm trong bảng "Thêm"
  var TAB_MAIN = [['tong-quan', 'Tổng quan'], ['phan-tich', 'Phân tích'], ['cap-so', 'Cặp số'], ['de-xuat', 'Đề xuất']];
  var MORE_SUB = {
    'nhieu-ve': 'Chia một số tiền cho nhiều vé', 'kiem-chung': 'Các cách chọn số có hơn chọn bừa không', 'xac-suat': 'Cơ hội trúng và số tiền nhận lại',
    'the-le': 'Cách chơi và bảng giải', 'lich-su': '60 kỳ quay gần nhất', 'thuat-ngu': 'Lời giải thích cho các từ khó'
  };
  var ICON = {
    'tong-quan': '<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
    'phan-tich': '<path d="M5 19V11"/><path d="M10 19V5"/><path d="M15 19v-6"/><path d="M20 19V9"/>',
    'cap-so': '<circle cx="8.5" cy="12" r="5.5"/><circle cx="15.5" cy="12" r="5.5"/>',
    'de-xuat': '<path d="M12 3.5 14 9l5.5 2-5.5 2-2 5.5-2-5.5L4.5 11 10 9z"/><path d="M19 3v3M17.5 4.5h3"/>',
    'nhieu-ve': '<rect x="3" y="8" width="14" height="11" rx="2"/><path d="M7 5h12a2 2 0 0 1 2 2v9"/>',
    'kiem-chung': '<path d="M4 12.5 9 17.5 20 6.5"/>',
    'xac-suat': '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle class="f" cx="9" cy="9" r="1.4"/><circle class="f" cx="15" cy="15" r="1.4"/><circle class="f" cx="15" cy="9" r="1.4"/><circle class="f" cx="9" cy="15" r="1.4"/>',
    'the-le': '<path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/><path d="M9 9h6M9 13h6"/>',
    'lich-su': '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    'thuat-ngu': '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .8-1 1.5v.5"/><circle class="f" cx="12" cy="16.9" r="1.1"/>',
    more: '<circle class="f" cx="5" cy="12" r="1.8"/><circle class="f" cx="12" cy="12" r="1.8"/><circle class="f" cx="19" cy="12" r="1.8"/>'
  };
  function icon(k, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[k] || '') + '</svg>'; }
  // Biểu tượng Font Awesome (ThanhPhan/fa.css) cho nút bấm
  function fa(k, cls) { return '<i class="fa-solid fa-' + k + (cls ? ' ' + cls : '') + '" aria-hidden="true"></i>'; }
  var MUI = fa('chevron-down', 'muiten');
  var JACKPOT_TIERS = { '655': [0, 1], '645': [0], '535': [0] };
  var S = {
    game: '655', last: 0, section: 'tong-quan', games: DEFAULT_GAMES.slice(),
    stats: null, draws: null, cross: null, gridMetric: 'count', pairOf: null,
    ck: null, sort: {}
  };
  try {
    var saved = JSON.parse(localStorage.getItem('vietlott-ui') || '{}');
    if (saved.game) S.game = saved.game;
    if (saved.last != null) S.last = +saved.last || 0;
  } catch (e) { /* trình duyệt chặn lưu trữ: dùng mặc định */ }
  function save() { try { localStorage.setItem('vietlott-ui', JSON.stringify({ game: S.game, last: S.last })); } catch (e) { /* bỏ qua */ } }

  /* ============================================================ định dạng */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function pad5(n) { return ('0000' + n).slice(-5); }
  function fi(x) { return Math.round(x).toLocaleString('vi-VN'); }
  function fd(x, d) { d = d == null ? 1 : d; return Number(x).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function fpct(x) { var v = x * 100, a = Math.abs(v); return fd(v, a >= 10 ? 0 : a >= 1 ? 1 : 2) + '%'; }
  function fprob(p) { var v = p * 100; if (!(v > 0)) return '0%'; return fd(v, Math.min(10, Math.max(2, 1 - Math.floor(Math.log10(v))))) + '%'; }
  function fdate(s) { return s ? s.split('-').reverse().join('/') : ''; }
  var WD = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  function weekday(s) { return WD[new Date(s + 'T00:00:00').getDay()]; }
  function money(v) { return fi(v) + 'đ'; }
  function moneyShort(v) {
    if (v >= 1e9) return fd(v / 1e9, v >= 1e10 ? 1 : 2) + ' tỷ đồng';
    if (v >= 1e6) return fd(v / 1e6, v >= 1e7 ? 0 : 1) + ' triệu đồng';
    return money(v);
  }
  function toInt(s) { return Number(String(s == null ? '' : s).replace(/[^\d]/g, '')) || 0; }
  function ball(n, cls, tip) { return '<span class="ball ' + (cls || '') + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '>' + pad2(n) + '</span>'; }
  function ballsHtml(main, special, cls) {
    var h = '<span class="balls">' + (main || []).map(function (n) { return ball(n, cls); }).join('');
    if (special && special.length) h += '<span class="sep" aria-hidden="true"></span>' + special.map(function (n) { return ball(n, 'special ' + (cls || ''), 'Số đặc biệt'); }).join('');
    return h + '</span>';
  }
  function game() { return S.games.filter(function (g) { return g.code === S.game; })[0] || S.games[0]; }
  function specialPick(g) { return !!(g.hasBonus && g.bonusMax && g.bonusMax !== g.max); }
  function sections() { return SECTIONS; }
  function tabMain() { return TAB_MAIN; }
  function section() { var l = sections(); return l.filter(function (s) { return s.id === S.section; })[0] || l[0]; }

  // "Thứ Ba, Năm, Bảy lúc 18h" / "Hằng ngày lúc 13h và 21h"
  function scheduleText(g) {
    var s = g.schedule; if (!s) return '';
    if (s.every) return 'Cứ ' + s.every + ' phút một kỳ';
    var times = s.times.map(function (t) { return t.replace(':00', 'h'); }).join(' và ');
    if (s.days.length === 7) return 'Hằng ngày lúc ' + times;
    var names = { 1: 'Hai', 2: 'Ba', 3: 'Tư', 4: 'Năm', 5: 'Sáu', 6: 'Bảy' };
    var wk = s.days.filter(function (d) { return d !== 0; }).sort().map(function (d) { return names[d]; });
    var txt = wk.length ? 'Thứ ' + wk.join(', ') : '';
    if (s.days.indexOf(0) >= 0) txt += (txt ? ' và ' : '') + 'Chủ nhật';
    return txt + ' lúc ' + times;
  }
  // Các thời điểm quay theo lịch: kỳ kế tiếp (sau hiện tại) và kỳ vừa qua (trước hiện tại)
  function drawAt(g, dir) {
    var s = g.schedule; if (!s) return null;
    var now = new Date();
    for (var i = 0; i < 9; i++) {
      var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dir * i);
      if (s.days.indexOf(day.getDay()) < 0) continue;
      var times = dir > 0 ? s.times : s.times.slice().reverse();
      for (var j = 0; j < times.length; j++) {
        var hm = times[j].split(':'), at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), +hm[0], +hm[1]);
        if (dir > 0 ? at > now : at <= now) return at;
      }
    }
    return null;
  }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function hourText(at) { return at.getHours() + 'h' + (at.getMinutes() ? pad2(at.getMinutes()) : ''); }
  function whenText(at) {
    var now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), d1 = new Date(at.getFullYear(), at.getMonth(), at.getDate());
    var i = Math.round((d1 - d0) / 864e5);
    var day = i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : WD[at.getDay()] + ' ' + pad2(at.getDate()) + '/' + pad2(at.getMonth() + 1);
    return day + ', ' + hourText(at);
  }
  function nextDrawText(g) { var at = drawAt(g, 1); return at ? 'Kỳ quay tiếp theo: ' + whenText(at).toLowerCase() + '.' : ''; }
  // Đã tới giờ quay mà dữ liệu chưa có kỳ đó: đang chờ kết quả (thuộc tính tre: đã chờ quá lâu)
  function waitingDraw(g) {
    var at = drawAt(g, -1), d = S.draws && S.draws[0];
    if (!at || !d) return null;
    at.tre = Date.now() - at > 4 * 36e5; // quá 4 giờ: máy tính cập nhật đang tắt, không phải nguồn đăng chậm
    var day = ymd(at), slot = g.schedule.times.indexOf(pad2(at.getHours()) + ':' + pad2(at.getMinutes()));
    if (d.date > day) return null;
    if (d.date === day && S.draws.filter(function (x) { return x.date === day; }).length > slot) return null;
    return at;
  }
  // Đồng hồ đếm ngược: app.js cập nhật mọi phần tử [data-cd] mỗi giây
  function cdParts(ms) {
    var s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return d ? [[d, 'ngày'], [h, 'giờ'], [m, 'phút']] : [[h, 'giờ'], [m, 'phút'], [s % 60, 'giây']];
  }
  function cdInner(el) {
    var ms = +el.getAttribute('data-cd') - Date.now(), p = cdParts(ms);
    if (el.hasAttribute('data-cd-text')) return p.slice(0, 2).map(function (x) { return x[0] + ' ' + x[1]; }).join(' ');
    return p.map(function (x) { return '<span class="cd-u"><b>' + pad2(x[0]) + '</b><small>' + x[1] + '</small></span>'; }).join('<span class="cd-c" aria-hidden="true">:</span>');
  }
  function tickCountdowns() {
    $('[data-cd]').each(function () {
      var html = cdInner(this);
      if (this._cd !== html) { this._cd = html; this.innerHTML = html; }
      if (+this.getAttribute('data-cd') < Date.now() && !this._done) { this._done = true; setTimeout(function () { loadGames(); loadGameData(); }, 1500); }
    });
  }

  /* ============================================================ khung gợi ý (tooltip) */
  var $tip;
  // dinh: mép trên của ô đang chỉ; thiếu chỗ bên dưới thì gợi ý nhảy lên trên ô đó
  function tipShow(html, x, y, dinh) {
    $tip.html(html).prop('hidden', false);
    var w = $tip.outerWidth(), h = $tip.outerHeight(), ve = $('#ve-cua-ban')[0], tab = $('#tabbar')[0];
    var vw = window.innerWidth, vh = window.innerHeight, day = vh - (tab ? tab.offsetHeight : 0) - (ve ? ve.offsetHeight + 24 : 0); // không che thanh vé và thanh mục
    if (x + 14 + w > vw - 8) x = x - w - 28;
    x = Math.max(-6, Math.min(x, vw - w - 22)); // luôn nằm trọn trong màn hình
    if (y + 14 + h > day - 8) y = (dinh == null ? y - 6 : dinh) - h - 22;
    y = Math.max(-6, Math.min(y, vh - h - 22));
    $tip.css({ left: x + 14, top: y + 14 });
  }
  function tipHide() { if ($tip) $tip.prop('hidden', true); }
  function lenDau() { window.scrollTo({ top: 0, behavior: VLHU.GiamChuyenDong ? 'auto' : 'smooth' }); }

  /* ============================================================ tiện ích giao diện */
  function getJson(url, opts) {
    // then(function (d) { return d; }): chỉ trả dữ liệu (không kèm trạng thái, xhr) để $.when nhận đúng giá trị
    return $.ajax($.extend({ url: url, dataType: 'json' }, opts || {})).then(function (d) { return d; }, function (x) {
      var m = x.responseJSON && x.responseJSON.error ? x.responseJSON.error : 'Không tải được dữ liệu (' + (x.status || 'mất kết nối') + ').';
      return $.Deferred().reject(m);
    });
  }
  var baoChung = ''; // hiện ở đầu mọi trang
  function notice(type, html) { baoChung = html ? '<div class="alert ' + type + '">' + html + '</div>' : ''; $('.t-bao').html(baoChung); }
  function head(title, sub, right) {
    return '<div class="panel-head"><div><h2>' + (/<(button|span) /.test(title) ? title : esc(title)) + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (right || '') + '</div>';
  }
  var LEVEL = {
    ok: { icon: '✓', title: 'Kết quả quay phù hợp với quay số ngẫu nhiên' },
    watch: { icon: '!', title: 'Có điểm cần theo dõi' },
    alert: { icon: '✕', title: 'Phát hiện dấu hiệu bất thường' }
  };
  function badge(level, text) { return '<span class="badge ' + level + '"><span aria-hidden="true">' + LEVEL[level].icon + '</span>' + esc(text) + '</span>'; }

  // Mức lệch so với trung bình nói bằng lời (z = số lần độ lệch chuẩn)
  function lv(z) { var a = Math.abs(z); return a < 1 ? 'gần mức trung bình' : a < 2 ? 'hơi lệch, vẫn bình thường' : a < 3 ? 'lệch nhiều' : 'lệch rất nhiều'; }
  // Từ có giải thích: gạch chân chấm, bấm vào mở khung giải thích (nội dung trong terms.js)
  function termOf(id) { var t = window.VLTERMS; return t ? t.items.filter(function (x) { return x.id === id; })[0] : null; }
  function term(id, label) { return '<button type="button" class="term" data-term="' + id + '">' + label + '</button>'; }
  function qm(id, label) { return '<button type="button" class="qm" data-term="' + id + '" aria-label="Giải thích: ' + esc(label || (termOf(id) || {}).name || '') + '">?</button>'; }
  function howto(html) { return '<details class="howto"><summary>' + fa('circle-info') + '<span>Cách đọc trang này</span>' + MUI + '</summary><p>' + html + '</p></details>'; }
  function termBody(t) { return t.text + (t.ex ? '<p class="term-ex"><b>Ví dụ.</b> ' + t.ex + '</p>' : ''); }
  // Bảng sắp xếp được: cols = [{h, v(row), f(row), r: canh phải}]
  function sortTable(id, cols, rows, def) {
    var st = S.sort[id] || (S.sort[id] = { k: def ? def.k : 0, dir: def ? def.dir : 1 });
    var r = rows.slice().sort(function (a, b) {
      var x = cols[st.k].v(a), y = cols[st.k].v(b);
      return (x < y ? -1 : x > y ? 1 : 0) * st.dir;
    });
    // Trên điện thoại bảng thành các thẻ (không có tiêu đề cột), nên sắp xếp bằng ô chọn này
    var sortBar = '<div class="sort-bar"><label>Sắp xếp theo <select class="sort-sel" data-sort-id="' + id + '">' + cols.map(function (c, i) {
      return '<option value="' + i + '"' + (i === st.k ? ' selected' : '') + '>' + esc(c.h) + '</option>';
    }).join('') + '</select></label>' +
      '<button type="button" class="btn btn-light btn-sm sort-dir" data-sort-id="' + id + '">' + (st.dir > 0 ? 'Tăng dần ▲' : 'Giảm dần ▼') + '</button></div>';
    return sortBar + '<table class="data" data-sort="' + id + '"><thead><tr>' + cols.map(function (c, i) {
      return '<th class="sortable' + (c.r ? ' r' : '') + '" data-i="' + i + '" aria-sort="' + (i === st.k ? (st.dir > 0 ? 'ascending' : 'descending') : 'none') + '">' +
        esc(c.h) + (i === st.k ? '<span class="arrow" aria-hidden="true">' + (st.dir > 0 ? '▲' : '▼') + '</span>' : '') + '</th>';
    }).join('') + '</tr></thead><tbody>' + r.map(function (row) {
      return '<tr>' + cols.map(function (c) { return '<td' + (c.r ? ' class="r"' : '') + '>' + c.f(row) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
  }

  /* ============================================================ biểu đồ */
  function niceStep(raw) {
    var p = Math.pow(10, Math.floor(Math.log10(raw || 1))), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }
  // Chiều rộng vùng vẽ biểu đồ (px) theo số cột của lưới chứa nó, để chữ trên biểu đồ giữ cỡ đọc được thay vì bị co theo tỷ lệ.
  function chartW(cols) {
    var win = window.innerWidth || 1200, vw = $('.trang.hien .view').width() || 700;
    var n = cols === 3 ? (win > 1100 ? 3 : win > 860 ? 2 : 1) : cols === 2 ? (win > 860 ? 2 : 1) : 1;
    var pad = win <= 560 ? 34 : 46; // lề trong và viền của khối .panel
    return Math.round(Math.max(260, Math.min(1000, (vw - 20 * (n - 1)) / n - pad)));
  }
  // Biểu đồ cột "thực tế" + vạch "lý thuyết" (ThanhPhan/BieuDoCot_095), dựng khi cuộn tới. items: [{label, day, obs, exp}]
  function colChart(items, opt) {
    opt = opt || {};
    return VLHU.Cho('BieuDoCot', {
      tieuDe: opt.title, donVi: opt.donVi || 'kỳ', tong: opt.tong || 'Tổng cộng', rongNhan: opt.labelW,
      muc: items.map(function (d) { return { nhan: d.label, day: d.day || d.label, tt: d.obs, lt: d.exp }; })
    }, 256) + '<div class="legend"><span><span class="sw" style="background:var(--den)"></span>Thực tế</span><span><span class="ln"></span>Lý thuyết (nếu quay hoàn toàn ngẫu nhiên)</span></div>';
  }
  // Danh sách xếp hạng dạng thanh ngang. rows: [{label, value, text, tip}]
  function rankList(rows, opt) {
    opt = opt || {};
    var max = opt.max || Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([opt.ref || 0, 1]));
    return '<div class="rank" style="--lbl:' + (opt.lbl || '34px') + '">' + rows.map(function (r, i) {
      return '<div class="rank-row" style="--i:' + Math.min(i, 14) + '" data-tip="' + esc(r.tip || '') + '">' + r.label +
        '<div class="rank-track"><div class="rank-bar ' + (opt.cls || '') + '" style="width:' + ((r.value / max) * 100).toFixed(2) + '%"></div>' +
        (opt.ref != null ? '<div class="rank-ref" style="left:' + ((opt.ref / max) * 100).toFixed(2) + '%"></div>' : '') +
        '</div><div class="rank-val">' + r.text + '</div></div>';
    }).join('') + '</div>' + (opt.refLabel ? '<div class="legend"><span><span class="ln"></span>' + esc(opt.refLabel) + '</span></div>' : '');
  }

  /* ============================================================ bảng số kiểu phiếu dự thưởng */
  function heatClass(z) { return z <= -2 ? 'cold-2' : z <= -1 ? 'cold-1' : z < 1 ? '' : z < 2 ? 'hot-1' : 'hot-2'; }
  // Nhãn tổng số lần về (cùng thang với Bảng số): tc-2 ít hẳn, tc-1 ít, th-1 nhiều, th-2 nhiều hẳn
  function totCls(z) { return z <= -2 ? 'tc-2' : z <= -1 ? 'tc-1' : z < 1 ? '' : z < 2 ? 'th-1' : 'th-2'; }
  function ganClass(wait, avg) { var r = wait / avg; return r < 1 ? '' : r < 2 ? 'gan-1' : r < 3 ? 'gan-2' : r < 4 ? 'gan-3' : 'gan-4'; }
  function devText(d) { return d >= 0 ? 'nhiều hơn trung bình ' + fpct(d) : 'ít hơn trung bình ' + fpct(-d); }
  function lastSeen(n) { return n.lastNo ? 'kỳ #' + pad5(n.lastNo) + ', ' + fdate(n.lastDate) : 'chưa ra trong phạm vi này'; }

  // Dòng "gan" của một số: số kỳ chưa ra, lần ra gần nhất, kỷ lục vắng
  function ganLine(n, short) {
    var s = (n.wait === 0 ? 'Gan: vừa ra ở kỳ gần nhất' : 'Gan: đã ' + fi(n.wait) + ' kỳ chưa ra');
    return short ? s.replace('Gan: ', '') : s + '<br>Lần ra gần nhất: ' + lastSeen(n) + '<br>Vắng lâu nhất: ' + fi(n.maxWait) + ' kỳ';
  }
  // metric: 'count' (số lần ra) | 'wait' (số kỳ chưa ra) | 'pair' (ra cùng số S.pairOf)
  // Các số đang có trong vé của bạn (cùng loại vé đang xem)
  function pickedNums() {
    var g = game();
    return S.ck && S.ck.game === S.game ? selNums(S.ck.nums, g) : [];
  }
  function slipHtml(metric) {
    var st = S.stats, M = st.game.max, avg = 1 / st.game.p0;
    var latest = S.draws && S.draws[0] ? S.draws[0].main : [];
    var picked = metric === 'pair' ? pickedNums() : [];
    var cells = st.numbers.map(function (n) {
      var cls = 'cell', val, tip;
      if (metric === 'wait') {
        cls += ' ' + ganClass(n.wait, avg);
        val = n.wait === 0 ? 'vừa ra' : fi(n.wait) + '<span class="u"> kỳ</span>';
        tip = '<b>Số ' + pad2(n.n) + '</b><br>' + (n.wait === 0 ? 'Vừa ra ở kỳ gần nhất' : 'Đã ' + fi(n.wait) + ' kỳ chưa ra') +
          '<br>Lần ra gần nhất: ' + lastSeen(n) + '<br>Vắng lâu nhất: ' + fi(n.maxWait) + ' kỳ';
      } else if (metric === 'pair') {
        var a = S.pairOf;
        if (n.n === a) {
          cls += ' selected'; val = 'đang xem';
          tip = '<b>Số ' + pad2(a) + '</b><br>Số đang chọn<br>Đã về ' + fi(n.count) + ' lần trong ' + fi(st.window.draws) + ' kỳ<br>' + ganLine(n);
        }
        else {
          var idx = (a - 1) * M + (n.n - 1), c = st.pairs.counts[idx], z = st.pairs.heat[idx];
          cls += ' ' + heatClass(z);
          val = fi(c) + ' lần';
          var pw = st.pairs.waits ? st.pairs.waits[idx] : null;
          tip = '<b>Số ' + pad2(a) + ' và số ' + pad2(n.n) + '</b><br>Ra cùng nhau ' + fi(c) + ' lần<br>Trung bình một cặp: ' + fd(st.pairs.note.expected) + ' lần' +
            (pw == null ? '' : '<br>Cặp gan: ' + (pw === 0 ? 'vừa ra cùng nhau ở kỳ gần nhất' : pw >= st.window.draws ? 'chưa ra cùng nhau trong phạm vi này' : 'đã ' + fi(pw) + ' kỳ chưa ra cùng nhau')) +
            '<br>Số ' + pad2(n.n) + ' gan: ' + ganLine(n, true) + '<br>Lần ra gần nhất: ' + lastSeen(n);
        }
        cls += ' clickable';
      } else {
        cls += ' ' + heatClass(n.z);
        val = fi(n.count) + '<span class="u"> lần</span>';
        tip = '<b>Số ' + pad2(n.n) + '</b><br>Ra ' + fi(n.count) + ' lần, trung bình ' + fi(n.expected) + ' lần<br>' + (n.count >= n.expected ? 'Nhiều hơn' : 'Ít hơn') + ' trung bình: ' + lv(n.z) +
          '<br>Lần ra gần nhất: ' + lastSeen(n) + '<br>' + (n.wait === 0 ? 'Vừa ra ở kỳ gần nhất' : 'Đã ' + fi(n.wait) + ' kỳ chưa ra');
      }
      if (latest.indexOf(n.n) >= 0) { cls += ' latest'; tip += '<br>Có trong kết quả kỳ gần nhất'; }
      if (picked.indexOf(n.n) >= 0) { cls += ' picked'; tip += '<br>Đã có trong vé của bạn'; }
      return '<div class="' + cls + '" tabindex="0" data-n="' + n.n + '"' + (metric === 'pair' ? '' : ' data-num="' + n.n + '" role="button" aria-label="Số ' + pad2(n.n) + ', ' + esc(String(val).replace(/<[^>]+>/g, '')) + '"') + ' data-tip="' + esc(tip) + '"><span class="c-n">' + pad2(n.n) +
        '</span><span class="c-v">' + val + '</span>' + (metric === 'pair' ? '<span class="c-g ' + ganClass(n.wait, avg) + '">' + (n.wait === 0 ? 'vừa ra' : 'gan ' + fi(n.wait)) + '</span><span class="c-t ' + totCls(n.z) + '">' + fi(n.count) + '</span>' : '') + '</div>';
    });
    return '<div class="slip" data-metric="' + metric + '">' + cells.join('') + '</div>';
  }
  function slipLegend(metric) {
    if (metric === 'wait') {
      var a = 1 / S.stats.game.p0, r = function (x) { return fi(a * x); };
      return '<div class="legend"><span><span class="sw" style="background:var(--mid)"></span>Dưới ' + r(1) + ' kỳ</span>' +
        '<span><span class="sw" style="background:var(--gan-1)"></span>' + r(1) + '–' + r(2) + ' kỳ</span>' +
        '<span><span class="sw" style="background:var(--gan-2)"></span>' + r(2) + '–' + r(3) + ' kỳ</span>' +
        '<span><span class="sw" style="background:var(--gan-3)"></span>' + r(3) + '–' + r(4) + ' kỳ</span>' +
        '<span><span class="sw" style="background:var(--gan-4)"></span>Trên ' + r(4) + ' kỳ</span>' +
        '<span><span class="dot"></span>Có trong kỳ gần nhất</span></div>';
    }
    return '<div class="legend"><span><span class="sw" style="background:var(--cold-2)"></span>Ít hơn hẳn</span>' +
      '<span><span class="sw" style="background:var(--cold-1)"></span>Ít hơn</span>' +
      '<span><span class="sw" style="background:var(--mid)"></span>Gần trung bình</span>' +
      '<span><span class="sw" style="background:var(--hot-1)"></span>Nhiều hơn</span>' +
      '<span><span class="sw" style="background:var(--hot-2)"></span>Nhiều hơn hẳn</span>' +
      '<span><span class="dot"></span>Có trong kỳ gần nhất</span></div>' +
      '<p class="note" style="margin-top:6px">Mức màu so với dao động ngẫu nhiên thường gặp của một số. Có nhiều số cùng lúc nên vài ô đậm màu vẫn là chuyện bình thường.</p>';
  }

  /* ============================================================ tổng quan */
  function slotOf(d) {
    var g = game(), times = (g.schedule && g.schedule.times) || [], L = S.draws || [], cu = L[L.length - 1];
    if (times.length < 2 || !cu || d.no < cu.no) return '';
    var ngay = L.filter(function (x) { return x.date === d.date; });
    if (d.date === cu.date && ngay.length < times.length) return ''; // ngày cũ nhất đang có bị cắt giữa chừng: không suy ra được giờ quay
    var i = ngay.filter(function (x) { return x.no < d.no; }).length;
    return times[i] ? ' (kỳ ' + times[i].replace(':00', 'h') + ')' : '';
  }
  function moneyParts(v) {
    if (v >= 1e9) return [fd(v / 1e9, v >= 1e10 ? 1 : 2), 'tỷ đồng'];
    if (v >= 1e6) return [fd(v / 1e6, v >= 1e7 ? 0 : 1), 'triệu đồng'];
    return [fi(v), 'đồng'];
  }
  /* Sân khấu: lồng cầu, khay bóng của kỳ mới nhất, giải thưởng, kỳ quay tiếp theo và đồng hồ đếm ngược.
     Khung dựng một lần rồi giữ nguyên, mỗi lần vẽ lại chỉ thay phần chữ: lồng cầu và đồng hồ chạy liền mạch khi đổi loại vé. */
  var LC = null, dongHo = null, dangQuay = false, luotQuay = 0, XEM_KEY = 'vietlott-da-xem';
  // Bóng của kỳ mới nhất còn đang ra, hoặc chưa mở xem lần nào: chỗ khác ở Tổng quan chưa được nói trước kết quả
  var kyMoiQuay = false;
  function coKyMoi() { var d = S.draws && S.draws[0]; return kyMoiQuay || !!d && S.dropKey !== S.game + ':' + d.no && !VLHU.GiamChuyenDong && soDaXem()[S.game] !== d.no; }
  function baoKyMoi(b) { if (b === kyMoiQuay) return; kyMoiQuay = b; if (window.VLUI.kyMoiQuay) window.VLUI.kyMoiQuay(b); }
  function quayXong() { dangQuay = false; baoKyMoi(false); }
  function khungSanKhau() {
    if (LC) return;
    $('#stage').html('<div class="stage-in"><div class="stage-main"><div class="lc-khung">' +
      '<button type="button" class="lc-nut trai" id="lc-tron" aria-label="Trộn bóng trong lồng">' + fa('wind') + '</button>' +
      '<button type="button" class="lc-nut phai" id="lc-nghieng" aria-pressed="false" aria-label="Nghiêng điện thoại để lắc bóng" hidden>' + fa('mobile-screen') + '</button>' +
      '<div class="lc" id="long-cau" role="img" aria-label="Lồng cầu minh họa. Chạm vào một quả bóng để xem hồ sơ của số đó."><span class="lc-den"></span></div><span class="lc-cua" aria-hidden="true"></span></div>' +
      '<div class="rack" id="khay" role="group"></div><div id="stage-info"></div></div>' +
      '<aside class="next" id="stage-next" aria-label="Kỳ quay tiếp theo"><div class="next-head"><span class="next-lb">Kỳ quay tiếp theo</span><b></b></div>' +
      '<div class="next-wait" hidden><span class="pulse" aria-hidden="true"></span><span></span><button type="button" class="btn btn-ghost-light btn-sm" data-update>' + fa('rotate') + 'Tải lại</button></div>' +
      '<div class="dh" id="dong-ho"></div><div class="dhl-pr dhl-vach" id="dong-ho-vach" aria-hidden="true"><i></i></div><div class="next-est"><span></span><b></b></div><p class="next-note"></p><div class="next-luu"></div></aside></div>');
    LC = VLLongCau.Tao($('#long-cau')[0], { cham: function (n, p) { openNumber(n, p); } });
    $('#lc-nghieng').prop('hidden', !LC.CoTheNghieng);
  }
  // Hốc bóng; cho = true: bóng còn trong lồng, sẽ rơi xuống từng quả
  function khayHtml(d, cho) {
    var g = game(), rieng = specialPick(g);
    var o = function (n, sp) {
      var mo = !(sp && rieng); // số đặc biệt của Lotto quay ở lồng riêng (01-12) nên không có hồ sơ như số thường
      return '<span class="hoc' + (sp ? ' sp' : '') + '"><' + (mo ? 'button type="button" data-num="' + n + '"' : 'span') + ' class="ball' + (sp ? ' special' : '') + (cho ? ' cho' : '') + '"' +
        (sp ? ' data-tip="Số đặc biệt"' : '') + ' aria-label="' + (sp ? 'Số đặc biệt ' : 'Số ') + pad2(n) + '">' + pad2(n) + '</' + (mo ? 'button' : 'span') + '></span>';
    };
    return d.main.map(function (n) { return o(n); }).join('') + (d.bonus || []).map(function (n) { return o(n, true); }).join('');
  }
  function datKhay(d, cho) {
    var bonus = d.bonus || [];
    $('#khay').attr('aria-label', 'Kết quả: ' + d.main.map(pad2).join(', ') + (bonus.length ? '; số đặc biệt ' + bonus.map(pad2).join(', ') : ''))
      .attr('style', '--n:' + (d.main.length + bonus.length) + ';--cach:' + (bonus.length ? 10 : 0) + 'px').html(khayHtml(d, cho));
  }
  // Quả thứ i rơi từ cửa đáy lồng rồi lăn về hốc của mình; số vòng quay đúng bằng quãng đường lăn
  function lanVao(i, ngay) {
    var b = $('#khay .ball')[i]; if (!b) return;
    if (ngay) { $(b).removeClass('cho'); return; }
    var k = $('#long-cau')[0].getBoundingClientRect(), r = b.getBoundingClientRect(), dx = k.left + k.width / 2 - r.left - r.width / 2;
    b.style.setProperty('--dx', dx.toFixed(1) + 'px'); b.style.setProperty('--vong', (dx / (r.width / 2) * 57.3).toFixed(0) + 'deg');
    $(b).removeClass('cho').addClass('roi').one('animationend', function () { $(this).removeClass('roi'); });
  }
  function soDaXem() { try { return JSON.parse(localStorage.getItem(XEM_KEY) || '{}'); } catch (e) { return {}; } }
  function daXem(code, no) { // kỳ này đã xem ở lần mở trước chưa (mỗi loại vé nhớ một kỳ)
    var o = soDaXem(), roi = o[code] === no; o[code] = no;
    try { localStorage.setItem(XEM_KEY, JSON.stringify(o)); } catch (e) { /* bỏ qua */ }
    return roi;
  }
  function quayKetQua(d) {
    var g = game(), rieng = specialPick(g), ds = d.main.concat(rieng ? [] : d.bonus || []), luot = ++luotQuay, tong = d.main.length + (d.bonus || []).length;
    dangQuay = true; datKhay(d, true);
    var xong = function () { if (luot !== luotQuay) return; for (var i = ds.length; i < tong; i++) lanVao(i); quayXong(); };
    if (daXem(g.code, d.no) || VLHU.GiamChuyenDong) { // kỳ cũ: bóng lăn ra ngay, không phải chờ
      LC.Tron(false); LC.Dat({ khoa: g.code, max: g.max, bo: ds });
      ds.forEach(function (n, i) { setTimeout(function () { if (luot === luotQuay) lanVao(i, VLHU.GiamChuyenDong); }, VLHU.GiamChuyenDong ? 0 : 160 + i * 70); });
      setTimeout(xong, VLHU.GiamChuyenDong ? 0 : 160 + ds.length * 70);
      return;
    }
    baoKyMoi(true);
    LC.Tron(false); LC.Dat({ khoa: g.code, max: g.max, bo: [] });
    LC.Quay(ds, function (i, ngay) { if (luot === luotQuay) lanVao(i, ngay); }).then(xong);
  }
  function dungQuay() { if (dangQuay) { luotQuay++; LC.BoQua(); quayXong(); } }
  function nghiSanKhau() { if (dangQuay) { dungQuay(); renderStage(true); } else if (LC) LC.Nghi(true); } // rời Tổng quan: đang quay dở thì cho ra kết quả luôn
  function stageInfo(d) {
    var g = game(), prizes = d.prizes || [], tiers = (JACKPOT_TIERS[g.code] || [0]).filter(function (i) { return prizes[i]; });
    var bonus = d.bonus || [], slot = slotOf(d).replace(/[()]/g, '').trim(), $i = $('#stage-info');
    if ($i.attr('data-cot') !== String(tiers.length)) {
      $i.attr('data-cot', tiers.length).html('<div class="stage-meta"></div><div class="stage-luu"></div><div class="stage-prizes" style="--cot:' + Math.max(1, tiers.length) + '">' + tiers.map(function () {
        return '<div class="sp-the"><div class="p-name"></div><div class="p-val"><span></span><small></small></div><div class="p-win"></div></div>';
      }).join('') + '</div><p class="stage-odds"></p>');
    }
    $i.find('.stage-meta').html('<b>Kỳ #' + pad5(d.no) + '</b><span>' + weekday(d.date) + ', ' + fdate(d.date) + '</span>' + (slot ? '<span class="chip">' + esc(slot) + '</span>' : ''));
    var dai = false; // từ 100 tỷ trở lên: thu nhỏ đều cả hai ô để "tỷ đồng" không rớt xuống dòng
    $i.find('.sp-the').each(function (k) {
      var p = prizes[tiers[k]], w = toInt(p[2]), mp = moneyParts(toInt(p[3]));
      $(this).find('.p-name').text(p[0]);
      CMS.SoLieuLan.Dat($(this).find('.p-val > span')[0], mp[0]);
      $(this).find('.p-val small').text(mp[1]);
      if (mp[0].length > 4) dai = true;
      $(this).find('.p-win').toggleClass('won', !!w).text(w ? fi(w) + ' vé trúng' + (w > 1 ? ', mỗi vé nhận số tiền trên' : '') : 'Chưa có người trúng, cộng dồn sang kỳ sau');
    });
    $i.find('.stage-prizes').toggleClass('dai', dai && tiers.length > 1);
    $i.find('.stage-odds').html('Cơ hội trúng giải cao nhất: 1 trên ' + fi(S.stats ? S.stats.game.jackpotOdds : 0) + ' vé ' + qm('co-hoi', 'Cơ hội 1 trên N') + (bonus.length ? '. Quả vàng là ' + term('so-dac-biet', 'số đặc biệt') : '') + '.');
    // kỳ quay tiếp theo
    var at = drawAt(g, 1), wait = waitingDraw(g), est = tiers.length ? estimateJackpot(tiers[0]) : null, $n = $('#stage-next').prop('hidden', !at);
    if (!at) return;
    $n.find('.next-head b').text(whenText(at));
    $n.find('.next-wait').prop('hidden', !wait).toggleClass('tre', !!(wait && wait.tre)).find('span').eq(1).text(!wait ? '' : wait.tre
      ? 'Chưa có kết quả kỳ ' + hourText(wait) + ' ' + WD[wait.getDay()] + ' ' + pad2(wait.getDate()) + '/' + pad2(wait.getMonth() + 1) + '. Sẽ tự có khi máy tính cập nhật chạy lại.' : 'Đang chờ kết quả kỳ ' + hourText(wait));
    var con = at - Date.now(), truoc = drawAt(g, -1), moc = { den: at.getTime(), tu: truoc ? truoc.getTime() : at.getTime() - 864e5, ngay: con >= 864e5 };
    $('#dong-ho').toggleClass('co-ngay', moc.ngay);
    if (dongHo) dongHo.Dat(moc);
    else dongHo = CMS.DongHoLat.Tao('#dong-ho', $.extend({ vach: '#dong-ho-vach', xong: function () { setTimeout(function () { loadGames(); loadGameData(); }, 1500); } }, moc));
    $n.find('.next-est').prop('hidden', !est).html(est ? '<span>' + esc(prizes[tiers[0]][0]) + (wait ? ' kỳ #' + pad5(est.no) : ' kỳ tới') + ' ' + qm('uoc-tinh', 'Số dự báo') + '</span><b>≈ ' + esc(moneyShort(est.value)) + '</b>' : '');
    $n.find('.next-note').prop('hidden', !est).text(!est ? '' : (est.reset ? 'Vừa có người trúng nên giải quay về mức khởi điểm. ' : '') + 'Dự báo theo khoảng ' + soVe(est.tickets) + ' bán ra' + (est.err ? ', thường lệch chừng ' + moneyShort(est.err.jackpot) : '') + '.');
  }
  // nen: trang Tổng quan đang ẩn, chỉ để sẵn phần chữ và khay trống; lúc trang mở ra mới thả bóng
  function renderStage(nen) {
    khungSanKhau(); LC.Nghi(!!nen);
    var g = game(), d = S.draws && S.draws[0];
    if (!d || !S.stats || S.stats.error) { // đang tải: khí thổi bóng trong lồng, khay còn trống
      dungQuay();
      if (S.stats && S.stats.error) return;
      LC.Dat({ khoa: g.code, max: g.max, bo: [] }); LC.Tron(true);
      var n = g.nMain + (g.hasBonus ? 1 : 0), h = '';
      for (var i = 0; i < n; i++) h += '<span class="hoc' + (g.hasBonus && i === n - 1 ? ' sp' : '') + '"></span>';
      $('#khay').attr('aria-label', 'Đang tải kết quả').attr('style', '--n:' + n + ';--cach:' + (g.hasBonus ? 10 : 0) + 'px').html(h);
      return;
    }
    stageInfo(d);
    if (window.VLUI.sauSanKhau) window.VLUI.sauSanKhau();
    var key = g.code + ':' + d.no;
    if (S.dropKey !== key && nen) { LC.Tron(false); LC.Dat({ khoa: g.code, max: g.max, bo: [] }); datKhay(d, true); } else if (S.dropKey !== key) { S.dropKey = key; quayKetQua(d); } else if (!dangQuay) {
      LC.Tron(false); LC.Dat({ khoa: g.code, max: g.max, bo: d.main.concat(specialPick(g) ? [] : d.bonus || []) }); datKhay(d, false);
    }
  }
  function crossText(code) {
    var c = S.cross && S.cross.games && S.cross.games[code];
    if (!c) return '';
    if (c.toolWrong) return ' Đối chiếu với nguồn độc lập: ' + c.toolWrong + ' kỳ cần xem lại.';
    return ' Đã đối chiếu ' + fi(c.compared) + ' kỳ với nguồn độc lập: khớp hoàn toàn.';
  }
  // Một kỳ quay: mã kỳ, ngày, giải cao nhất, các quả bóng. Dùng ở Tổng quan, Lịch sử, Cặp số.
  function ngayKy(d) { // "Thứ Bảy, 26/12/2026"; loại quay hai lần mỗi ngày thì thêm giờ nên viết tắt thứ cho vừa một dòng: "CN 27/12/2026, 13h"
    var gio = slotOf(d).replace(/ \(kỳ (.+)\)/, ', $1');
    return (gio ? 'CN T2 T3 T4 T5 T6 T7'.split(' ')[new Date(d.date + 'T00:00:00').getDay()] + ' ' : weekday(d.date) + ', ') + fdate(d.date) + esc(gio);
  }
  function kyHtml(d, bong, phai, lop) {
    return '<div class="ky' + (lop ? ' ' + lop : '') + '"><div class="ky-id"><b>#' + pad5(d.no) + '</b><span>' + ngayKy(d) + '</span></div><div class="ky-tien">' + phai + '</div>' + bong + '</div>';
  }
  function tienGiai(d) {
    var p = (d.prizes || [])[0], w = p ? toInt(p[2]) : 0;
    return p ? esc(moneyShort(toInt(p[3]))) + '<span' + (w ? ' class="up"' : '') + '>' + (w ? fi(w) + ' vé trúng' : 'chưa có người trúng') + '</span>' : '';
  }
  function bangSoHtml() {
    var st = S.stats, metric = S.gridMetric === 'wait' ? 'wait' : 'count';
    var seg = '<div class="seg" role="group" aria-label="Hiển thị" data-khoa="metric">' + [['count', 'Số lần ra'], ['wait', 'Số kỳ chưa ra']].map(function (o) {
      return '<button type="button" data-metric="' + o[0] + '" aria-pressed="' + (o[0] === metric) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
    return head('Bảng số', metric === 'wait'
      ? 'Mỗi ô là một số và số kỳ liên tiếp gần đây nó chưa ra (' + term('so-gan', 'số gan') + '). Màu càng đậm là vắng càng lâu. Bấm vào một ô để xem hồ sơ của số đó.'
      : 'Mỗi ô là một số và số lần nó đã ra. Ô đỏ: ra nhiều hơn ' + term('trung-binh', 'mức trung bình') + ' (' + fd(st.numbers[0].expected, 0) + ' lần), ô xanh: ra ít hơn. Bấm vào một ô để xem hồ sơ của số đó.', seg) +
      slipHtml(metric) + slipLegend(metric);
  }
  // Một vé 10.000đ ở kỳ tới của cả ba loại: thanh dài theo số tiền nhận lại trung bình (đã trừ thuế), vạch đứt là giá vé
  function soLoaiVe() {
    var ds = S.games.filter(function (g) { return g.next && g.next.net; }); if (ds.length < 2) return '';
    var max = Math.max.apply(null, ds.map(function (g) { return g.next.net; }).concat([10000])) * 1.12;
    var nhat = ds.slice().sort(function (a, b) { return b.next.net - a.next.net; })[0].code;
    return '<section class="panel" id="so-ve">' + head('Kỳ tới, một vé 10.000đ nhận lại bao nhiêu', 'Tính trung bình mọi vé, đã trừ thuế ' + qm('nhan-lai', 'Trung bình một vé nhận lại') + '. Vạch đứt là 10.000đ, mức hòa vốn.') +
      '<div class="slv" style="--moc:' + (10000 / max).toFixed(4) + '">' + ds.map(function (g, i) {
        var n = g.next, at = drawAt(g, 1), r = n.roll, ro = r ? new Date(r.date + 'T' + r.time + ':00') : null;
        return '<button type="button" class="slv-dong" data-loai="' + g.code + '" aria-current="' + (g.code === S.game) + '" style="--v:' + (n.net / max).toFixed(4) + ';--i:' + i + '">' +
          '<span class="slv-ten"><b>' + esc(g.label) + '</b><small>' + (n.scheduled ? 'kỳ chia giải, ' : '') + (at ? esc(whenText(at)) : '') + '</small></span><span class="slv-gia">' + money(Math.round(n.net / 10) * 10) + (g.code === nhat ? '<small>cao nhất</small>' : '') + '</span><span class="slv-th" aria-hidden="true"><i></i></span>' +
          (r && !n.scheduled ? '<span class="slv-them">' + fa('coins') + 'Kỳ chia giải ' + esc(whenText(ro)) + ': khoảng <b>' + money(Math.round(r.net / 100) * 100) + '</b></span>' : '') + '</button>';
      }).join('') + '</div><p class="note" style="margin-top:12px">Số này đổi theo giá trị giải và số vé bán ra. Phần lớn nằm ở giải rất khó trúng, nên mua ít vé thì hầu như luôn lỗ.</p></section>';
  }
  function ghiChuTinh() { var w = S.stats.window; return 'Đang tính trên ' + fi(w.draws) + ' kỳ, từ ' + fdate(w.from) + ' đến ' + fdate(w.to) + '.' + crossText(game().code); }
  function renderOverview() {
    var st = S.stats, w = st.window, v = st.verdict;
    var sk = '<div class="stat"><div class="stat-vis"><i class="xuong" style="width:44px;height:44px;border-radius:50%"></i></div><i class="xuong" style="height:12px;width:80%"></i><i class="xuong" style="height:20px;width:52%;margin:8px 0"></i><i class="xuong" style="height:11px;width:94%"></i></div>';
    var h = '<div id="ov-roll"></div>' + soLoaiVe();
    h += '<section class="panel status"><div class="verdict"><span class="v-icon ' + v.level + '" aria-hidden="true">' + LEVEL[v.level].icon + '</span><div>' +
      '<h2>' + esc(LEVEL[v.level].title) + ' ' + qm('kiem-tra', 'Phép kiểm tra độ ngẫu nhiên') + '</h2><p class="sub">' + esc(v.text) + '</p>' +
      '<p class="note" style="margin-top:6px" id="ov-note">' + esc(ghiChuTinh()) + '</p></div></div>' +
      '<div class="stat-grid" id="ov-stats">' + sk + sk + sk + sk + '</div></section>';
    h += '<section class="panel" id="bang-so">' + bangSoHtml() + '</section>';
    h += '<section class="panel">' + head('Xếp hạng các số', 'Trong ' + fi(w.draws) + ' kỳ. Bấm vào một số để xem hồ sơ.') + '<div id="xep-hang" data-tu-ve></div>' +
      '<p class="note" style="margin-top:14px">Mỗi kỳ quay không liên quan đến kỳ trước ' + qm('doc-lap', 'Các kỳ quay không liên quan đến nhau') + ', nên số ra nhiều hay lâu chưa ra đều có cùng cơ hội ở kỳ tới.</p></section>';
    var rest = (S.draws || []).slice(1, 6);
    if (rest.length) {
      h += '<section class="panel">' + head('Các kỳ trước', '', '<a class="link-more" href="#lich-su">Xem 60 kỳ</a>') + '<div class="recent">' +
        rest.map(function (d) { return kyHtml(d, ballsHtml(d.main, d.bonus, 'sm'), tienGiai(d)); }).join('') + '</div></section>';
    }
    return h;
  }
  // Ba bảng xếp hạng: 0 ra nhiều nhất, 1 ra ít nhất, 2 lâu chưa ra nhất
  function xepHang(i) {
    var ns = S.stats.numbers.slice();
    if (i === 2) ns.sort(function (a, b) { return b.wait - a.wait || a.n - b.n; }); else ns.sort(function (a, b) { return b.count - a.count || a.n - b.n; });
    return (i === 1 ? ns.slice(-5).reverse() : ns.slice(0, 5)).map(function (n) {
      return '<div class="xh-dong"><button type="button" class="num-btn" data-num="' + n.n + '" aria-label="Hồ sơ số ' + pad2(n.n) + '">' + ball(n.n, '') + '</button>' + (i === 2
        ? '<b>' + fi(n.wait) + ' kỳ</b><small>vắng lâu nhất<br>từng có: ' + fi(n.maxWait) + ' kỳ</small>'
        : '<b>' + fi(n.count) + ' lần</b><small>' + (n.count >= n.expected ? 'hơn' : 'kém') + ' trung bình<br>' + fi(Math.abs(n.count - n.expected)) + ' lần</small>') + '</div>';
    });
  }
  // Hồ sơ của một số: mở ở bảng trượt khi bấm vào số trên lồng cầu, bảng số hoặc bảng xếp hạng.
  // diem: { x, y, r } chỗ vừa chạm trên màn hình, quả bóng sẽ bay từ đó lên đầu bảng
  function openNumber(n, diem) {
    var st = S.stats; if (!st || st.error) return;
    var x = st.numbers.filter(function (o) { return o.n === n; })[0]; if (!x) return;
    var M = st.game.max, W = st.window.draws, draws = (S.draws || []).slice().reverse();
    var hits = draws.filter(function (d) { return d.main.indexOf(n) >= 0; }).length;
    var partners = [];
    for (var m = 1; m <= M; m++) if (m !== n) partners.push({ m: m, c: st.pairs.counts[(n - 1) * M + (m - 1)] });
    partners.sort(function (a, b) { return b.c - a.c || a.m - b.m; });
    var eP = st.pairs.note.expected, more = x.count >= x.expected;
    var body = '<div class="ns-head">' + ball(n, 'xl') + '<div><b>' + (Math.abs(x.z) < 1 ? 'Ra gần đúng mức trung bình' : more ? 'Ra nhiều hơn mức trung bình' : 'Ra ít hơn mức trung bình') + '</b>' +
      '<p>' + fi(x.count) + ' lần trong ' + fi(W) + ' kỳ; trung bình mỗi số ra ' + fi(x.expected) + ' lần. Mức lệch: ' + lv(x.z) + ' ' + qm('lech', 'Mức lệch') + '.</p></div></div>' +
      '<div class="ns-stats"><div><span>Số lần ra</span><b>' + fi(x.count) + '</b></div><div><span>Đang vắng</span><b>' + (x.wait ? fi(x.wait) + ' kỳ' : 'vừa ra') + '</b></div>' +
      '<div><span>Vắng lâu nhất</span><b>' + fi(x.maxWait) + ' kỳ</b></div><div><span>Thường ra lại sau</span><b>' + (x.avgGap ? fd(x.avgGap, 1) + ' kỳ' : '–') + '</b></div>' +
      '<div><span>Xếp hạng số lần ra</span><b>' + (x.rank || '–') + ' / ' + M + '</b></div><div><span>Lần ra gần nhất</span><b>' + (x.lastNo ? '#' + pad5(x.lastNo) : '–') + '</b></div></div>';
    if (draws.length) {
      body += '<div class="ns-sec"><h3>' + draws.length + ' kỳ gần nhất <small>ra ' + hits + ' lần</small></h3><div class="strip" role="img" aria-label="Số ' + pad2(n) + ' ra ' + hits + ' lần trong ' + draws.length + ' kỳ gần nhất">' + draws.map(function (d, i) {
        return '<i style="--i:' + i + '"' + (d.main.indexOf(n) >= 0 ? ' class="on"' : '') + '></i>';
      }).join('') + '</div><div class="strip-ax"><span>' + fdate(draws[0].date) + '</span><span>vạch đỏ: kỳ có số ' + pad2(n) + '</span><span>' + fdate(draws[draws.length - 1].date) + '</span></div></div>';
    }
    body += '<div class="ns-sec"><h3>Hay ra cùng các số <small>số lần ra cùng nhau</small></h3>' + rankList(partners.slice(0, 5).map(function (p) {
      return { label: ball(p.m, 'sm'), value: p.c, text: fi(p.c) + ' lần' };
    }), { ref: eP, max: Math.max(partners[0].c, eP) * 1.05, refLabel: 'Trung bình một cặp: ' + fd(eP, 0) + ' lần' }) + '</div>' +
      '<p class="note" style="margin-top:14px">Các con số trên là chuyện đã qua. Ở kỳ tới, số ' + pad2(n) + ' có cùng cơ hội như mọi số khác.</p>' +
      '<div class="ns-actions"><button type="button" class="btn btn-sm" data-add-num="' + n + '">' + fa('plus') + 'Thêm số ' + pad2(n) + ' vào vé của bạn</button><button type="button" class="btn btn-light btn-sm" data-pair-of="' + n + '">' + fa('link') + 'Xem số ' + pad2(n) + ' hay ra cùng số nào</button></div>';
    var $l = openSheet('Số ' + pad2(n) + ', ' + game().label, body);
    var b = $l.find('.ns-head .ball')[0], sh = $l.find('.sheet')[0];
    if (diem && window.innerWidth <= 860) VLHU.Bay(diem, b, sh.getBoundingClientRect().top - (window.innerHeight - sh.offsetHeight));
  }

  /* ============================================================ cặp số */
  /* Dự báo kỳ tới tính sẵn lúc dựng (js/tool/fund.js), nằm trong games.json: số vé, các giải tích lũy, giá trị trung bình một vé.
     Chỉ dùng khi đúng là kỳ liền sau kỳ mới nhất đang hiển thị. */
  function duBao(g) { var d = S.draws && S.draws[0], n = g && g.next; return n && (g.code !== S.game || !d || n.no === d.no + 1) ? n : null; }
  function soVe(n) { return n >= 1e6 ? fd(n / 1e6, 2) + ' triệu vé' : fi(Math.round(n / 1000) * 1000) + ' vé'; }
  function estimateJackpot(i) {
    var g = game(), n = duBao(g), d = S.draws && S.draws[0], k = (JACKPOT_TIERS[g.code] || [0]).indexOf(i);
    if (!n || k < 0 || !n.values[k]) return null;
    return { value: n.values[k], reset: !!(d && d.prizes && d.prizes[i] && toInt(d.prizes[i][2]) > 0), err: n.err, tickets: n.tickets, no: n.no };
  }
  /* thanh thông tin đầu mục Cặp số: giải ước tính + kỳ quay sắp tới */
  function pairInfoHtml() {
    var g = game(), d = S.draws && S.draws[0], at = drawAt(g, 1);
    if (!d) return '';
    var prizes = d.prizes || [], tiers = (JACKPOT_TIERS[g.code] || [0]).filter(function (i) { return prizes[i]; });
    return '<section class="board" aria-label="Giải thưởng và kỳ quay tiếp theo"><div class="board-title"><b>Kỳ tới ' + qm('uoc-tinh', 'Số ước tính') + '</b><span>' + (at ? esc(whenText(at)) : '') + '</span></div>' +
      '<div class="board-prizes" style="--cot:' + Math.max(1, tiers.length) + '">' + tiers.map(function (i) {
        var e = estimateJackpot(i);
        return '<div class="board-prize"><div class="p-name">' + esc(prizes[i][0]) + ' (dự báo)</div><div class="p-val">' + (e && e.value ? '<span>≈ ' + moneyParts(e.value).join('</span> <small>') + '</small>' : 'Chưa có dữ liệu') + '</div>' +
          '<div class="p-win">' + (e && e.reset ? 'Kỳ #' + pad5(d.no) + ' đã có người trúng nên quay về mức khởi điểm' : 'Kỳ #' + pad5(d.no) + ' chưa ai trúng, giải tiếp tục tích lũy') + '</div></div>';
      }).join('') + '</div></section>';
  }
  function renderPairs() {
    var st = S.stats;
    if (!S.pairOf || S.pairOf > st.game.max) S.pairOf = (S.draws && S.draws[0] ? S.draws[0].main[0] : 1);
    return howto('Bấm một ô trong bảng để xem số đó hay ra cùng những số nào: ô đỏ là cặp ra cùng nhau nhiều hơn trung bình, ô xanh là ít hơn. Bấm nút thêm ở thanh vé bên dưới để ghép dần một vé; từ 2 số trở lên thì ứng dụng tìm các kỳ đã có đủ những số đó, đủ vé thì tìm các kỳ vé đó từng trúng giải. ' + qm('cap-so', 'Cặp số ra cùng nhau')) +
      pairInfoHtml() + '<section class="panel" id="pair-box">' + pairBoxHtml() + '</section>' + renderCheck();
  }
  // Bảng "số X hay ra cùng số nào" (vẽ lại riêng khi đổi số đang xem hoặc khi vé thay đổi)
  function pairBoxHtml() {
    return '<div class="pair-dau">' + ball(S.pairOf, '') + '<div><h2>Số ' + pad2(S.pairOf) + ' hay ra cùng số nào?</h2><p>Bấm một ô để đổi số đang xem. Đỏ: ra cùng nhau nhiều hơn trung bình, xanh: ít hơn.</p></div></div>' +
      slipHtml('pair') + '<div id="ve-cua-ban" class="ve">' + ticketRowHtml() + '</div>' + slipLegend('pair') +
      '<div class="legend"><span><span class="sw picked-sw"></span>Đã có trong vé của bạn</span></div>' +
      '<div class="legend"><span><span class="tot-sw th-2"></span>Số về nhiều hơn trung bình hẳn</span><span><span class="tot-sw th-1"></span>Số về nhiều hơn trung bình</span>' +
      '<span><span class="tot-sw tc-1"></span>Số về ít hơn trung bình</span><span><span class="tot-sw tc-2"></span>Số về ít hơn trung bình hẳn</span></div>';
  }
  // Vẽ lại bảng cặp số; tu: thứ tự ô vừa chạm, màu mới loang ra từ ô đó
  function veLaiCap(tu) {
    var cu = VLHU.Nho($('#pair-box .slip')[0]);
    $('#pair-box').html(pairBoxHtml());
    VLHU.LatO($('#pair-box .slip')[0], cu, tu);
    if (tu >= 0) $('#pair-box .pair-dau .ball').addClass('no');
  }

  /* ============================================================ vé của bạn (gộp vào mục Cặp số) */
  function renderCheck() {
    return '<div id="ck-pairs">' + pairPanelHtml(game(), pickedNums()) + '</div><div id="ck-out" class="block"></div>';
  }
  function curSp() { return S.ck && S.ck.game === S.game ? S.ck.sp || '' : ''; }
  // Thanh "vé của bạn": các hốc bóng (bấm quả bóng để bỏ), ô số đặc biệt nếu loại vé cần, nút thêm số đang xem, nút xóa hết
  function ticketRowHtml(moi) {
    var g = game(), sel = pickedNums(), sp = curSp(), h = '<div class="ve-khay" role="group" aria-label="Vé của bạn: ' + (sel.length ? sel.map(pad2).join(', ') : 'chưa chọn số nào') + '">', i, du = sel.length >= g.nMain && (!specialPick(g) || sp);
    for (i = 0; i < g.nMain; i++) {
      h += '<span class="ve-hoc' + (moi && sel[i] === moi ? ' moi' : '') + '">' + (sel[i] ? '<button type="button" class="ball-btn" data-del="' + sel[i] + '" aria-label="Bỏ số ' + pad2(sel[i]) + ' khỏi vé">' + ball(sel[i], '') + '</button>' : '') + '</span>';
    }
    if (specialPick(g)) {
      h += '<span class="ve-hoc sp">' + (sp ? ball(+sp, 'special') : '<span class="trong" aria-hidden="true">ĐB</span>') + '<select id="ck-sp" aria-label="Số đặc biệt"><option value="">Bỏ chọn</option>';
      for (i = 1; i <= g.bonusMax; i++) h += '<option value="' + i + '"' + (String(sp) === String(i) ? ' selected' : '') + '>' + pad2(i) + '</option>';
      h += '</select></span>';
    }
    h += '</div>';
    if (du) h += '<button type="button" class="btn btn-sm" id="ck-xem">' + fa('chevron-down') + 'Kết quả</button>';
    else if (sel.length >= g.nMain) h += '<button type="button" class="btn btn-sm" disabled>Chọn ĐB</button>';
    else if (sel.indexOf(S.pairOf) >= 0) h += '<button type="button" class="btn btn-light btn-sm" id="pair-use" disabled>' + fa('check') + 'Có ' + pad2(S.pairOf) + '</button>';
    else h += '<button type="button" class="btn btn-sm" id="pair-use" aria-label="Thêm số ' + pad2(S.pairOf) + ' vào vé">' + fa('plus') + 'Thêm ' + pad2(S.pairOf) + '</button>';
    if (sel.length || sp) h += '<button type="button" class="icon-btn" id="ck-clear" aria-label="Xóa hết các số trong vé">' + fa('eraser') + '</button>';
    return h;
  }
  // Các số đã chọn (đủ 2 chữ số, trong khoảng cho phép, không trùng) từ chuỗi trong ô nhập
  function selNums(str, g) {
    var d = String(str || '').replace(/\D/g, ''), out = [], i, v;
    for (i = 0; i + 1 < d.length; i += 2) {
      v = +d.substr(i, 2);
      if (v >= 1 && v <= g.max && out.indexOf(v) < 0) out.push(v);
    }
    return out;
  }
  // Thống kê các cặp trong bộ số đang chọn: mỗi cặp đã ra cùng nhau bao nhiêu lần
  function pairPanelHtml(g, sel) {
    var st = S.stats, rows = [], i, j, a, b;
    if (!st || !st.pairs || sel.length < 2) return '';
    var M = st.game.max, eP = st.pairs.note.expected;
    for (i = 0; i < sel.length; i++) {
      for (j = i + 1; j < sel.length; j++) {
        a = sel[i]; b = sel[j];
        rows.push({ a: a, b: b, count: st.pairs.counts[(a - 1) * M + (b - 1)] });
      }
    }
    rows.sort(function (x, y) { return y.count - x.count || x.a - y.a || x.b - y.b; });
    return '<section class="panel">' + head('Các cặp trong bộ số của bạn',
      sel.length + ' số bạn chọn tạo thành ' + rows.length + ' cặp. Số lần mỗi cặp ra cùng nhau trong ' + fi(st.window.draws) + ' kỳ.') +
      rankList(rows.map(function (x) {
        return { label: '<span class="balls">' + ball(x.a, 'sm') + ball(x.b, 'sm') + '</span>', value: x.count, text: fi(x.count) + ' lần',
          tip: '<b>Số ' + pad2(x.a) + ' và số ' + pad2(x.b) + '</b><br>Ra cùng nhau ' + fi(x.count) + ' lần<br>Trung bình một cặp: ' + fd(eP) + ' lần' };
      }), { lbl: '68px', ref: eP, max: Math.max(rows[0].count, eP) * 1.05, refLabel: 'Trung bình một cặp: ' + fd(eP) + ' lần' }) +
      '<p class="note" style="margin-top:12px">Đây chỉ là số liệu quá khứ. Bộ số gồm các cặp hay ra cùng nhau cũng không có cơ hội trúng cao hơn bộ số khác.</p></section>';
  }
  // Cập nhật vé: vẽ lại bảng cặp số, các cặp trong vé rồi tự kiểm tra
  function setTicket(nums, sp, moi) {
    nums.sort(function (a, b) { return a - b; });
    S.ck = { game: S.game, nums: nums.map(pad2).join(' '), sp: sp == null ? curSp() : sp };
    veLaiCap();
    $('#ve-cua-ban').html(ticketRowHtml(moi));
    $('#ck-pairs').html(pairPanelHtml(game(), nums));
    autoCheck();
  }
  // Các kỳ đã có đủ những số đang chọn (từ 2 số trở lên, tính cả số đặc biệt), dùng khi chưa chọn đủ vé
  function partialHtml(g, sel, want, r) {
    var N = r.total, hits = r.hits, k = sel.length, exp = null, i;
    if (k >= 2 && !want) { // xác suất ngẫu nhiên để một kỳ chứa đủ k số đã chọn
      var pr = 1; for (i = 0; i < k; i++) pr *= (g.nMain - i) / (g.max - i);
      exp = N * pr;
    }
    var label = sel.map(pad2).join(', ') + (want ? (sel.length ? ' + ' : '') + 'số đặc biệt ' + pad2(want) : '');
    var h = '<section class="panel">' + head(r.count ? 'Đã có ' + fi(r.count) + ' kỳ chứa đủ các số này' : 'Chưa kỳ nào chứa đủ các số này',
      'Các số ' + label + ' trong ' + fi(N) + ' kỳ.' + (exp != null ? ' Quay ngẫu nhiên thì trung bình khoảng ' + fd(exp, 1) + ' kỳ.' : '') + (r.count ? ' Số có màu là số bạn đã chọn.' : ''));
    if (r.count) {
      var ball2 = function (d) {
        var b = '<span class="balls">' + (d.main || []).map(function (n) { return ball(n, 'sm' + (sel.indexOf(n) >= 0 ? '' : ' flat')); }).join('');
        if (d.bonus && d.bonus.length) b += '<span class="sep" aria-hidden="true"></span>' + d.bonus.map(function (n) { return ball(n, 'sm' + (want && n === want ? ' special' : ' flat'), 'Số đặc biệt'); }).join('');
        return b + '</span>';
      };
      h += '<div class="table-wrap tall"><div class="recent">' + hits.map(function (d) { return kyHtml(d, ball2(d), tienGiai(d)); }).join('') + '</div></div>' +
        (r.count > hits.length ? '<p class="note" style="margin-top:8px">Hiển thị ' + hits.length + ' kỳ gần nhất trong ' + fi(r.count) + ' kỳ.</p>' : '');
    }
    return h + '<p class="note" style="margin-top:10px">Đây chỉ là số liệu quá khứ, không dự báo được kỳ sau.</p></section>';
  }
  function runPartial(sel, sp) {
    var code = S.game, key = sel.map(pad2).join(' ') + '|' + sp;
    $('#ck-more').addClass('loading');
    getJson('/api/contain?game=' + code + '&last=' + S.last + '&numbers=' + encodeURIComponent(sel.map(pad2).join(' ')) + (sp ? '&special=' + sp : ''))
      .done(function (r) {
        var cur = pickedNums().map(pad2).join(' ') + '|' + (specialPick(game()) ? curSp() : '');
        if (S.game === code && cur === key) $('#ck-more').html(partialHtml(game(), sel, sp ? +sp : 0, r));
      })
      .fail(function (m) { $('#ck-more').html('<div class="alert error">' + esc(m) + '</div>'); })
      .always(function () { $('#ck-more').removeClass('loading'); });
  }
  // Tự kiểm tra khi đã chọn đủ số (và số đặc biệt nếu loại này cần); chưa đủ thì liệt kê các kỳ đã có đủ những số đang chọn
  function autoCheck() {
    var g = game(), sel = pickedNums(), sp = curSp(), hint = '';
    if (sel.length === g.nMain && (!specialPick(g) || sp)) { runCheck(); return; }
    if (sel.length && sel.length < g.nMain) hint = 'Đã chọn ' + sel.length + '/' + g.nMain + ' số. Chọn thêm ' + (g.nMain - sel.length) + ' số để xem các kỳ bộ số trúng giải.';
    else if (sel.length === g.nMain && specialPick(g) && !sp) hint = 'Bấm hốc ĐB ở thanh vé để chọn số đặc biệt (từ 1 đến ' + g.bonusMax + '), rồi xem các kỳ bộ số trúng giải.';
    var spv = specialPick(g) ? sp : '', total = sel.length + (spv ? 1 : 0), $m = $('#ck-more');
    if (!$m.length || total < 2) { $('#ck-out').html((hint ? '<div class="alert info" id="ck-hint"></div>' : '') + (total >= 2 ? '<div id="ck-more"></div>' : '')); }
    $('#ck-hint').text(hint);
    if (total >= 2) runPartial(sel, spv);
  }
  function runCheck() {
    var code = S.game, sel = pickedNums(), sp = curSp(), nums = sel.map(pad2).join(' ');
    $('#ck-out').addClass('loading');
    getJson('/api/check?game=' + code + '&last=' + S.last + '&numbers=' + encodeURIComponent(nums) + (sp ? '&special=' + sp : ''))
      .done(function (r) { if (S.game === code && nums === pickedNums().map(pad2).join(' ')) $('#ck-out').html(checkResultHtml(r)); })
      .fail(function (m) { $('#ck-out').html('<div class="alert error">' + esc(m) + '</div>'); })
      .always(function () { $('#ck-out').removeClass('loading'); });
  }
  // Chỉ còn danh sách các kỳ bộ số trúng giải (kèm các số đã quay)
  function checkResultHtml(r) {
    var rp = r.replay;
    if (!rp.best.length) return '<section class="panel">' + head('Chưa trúng kỳ nào', 'Bộ số này chưa trúng giải nào trong phạm vi kỳ đã chọn.') + '</section>';
    var mine = r.ticket.numbers.map(Number), mySp = r.ticket.special ? +r.ticket.special : null;
    // kết quả kỳ đó: số trùng với vé hiện màu, số không trùng hiện mờ
    var drawBalls = function (w) {
      if (!w.main) return '';
      var b = '<span class="balls">' + w.main.map(function (n) { return ball(n, 'sm' + (mine.indexOf(n) >= 0 ? '' : ' flat'), mine.indexOf(n) >= 0 ? 'Trùng với vé của bạn' : ''); }).join('');
      if (w.bonus && w.bonus.length) b += '<span class="sep" aria-hidden="true"></span>' + w.bonus.map(function (n) {
        var hit = mySp != null ? n === mySp : mine.indexOf(n) >= 0;
        return ball(n, 'sm' + (hit ? ' special' : ' flat'), hit ? 'Số đặc biệt trùng với vé của bạn' : 'Số đặc biệt');
      }).join('');
      return b + '</span>';
    };
    return '<section class="panel">' + head('Các kỳ bộ số này trúng giải', rp.winCount + ' lần' + (rp.winCount > rp.best.length ? ', hiển thị ' + rp.best.length + ' lần thưởng cao nhất' : '') + '. Số có màu là số trùng với vé của bạn.') +
      '<div class="table-wrap tall"><div class="recent">' + rp.best.map(function (w) {
        var needSp = /đặc biệt/.test(r.tiers[w.tier].desc);
        return kyHtml(w, drawBalls(w), money(w.prize) + '<span>' + esc(w.name) + '</span><span>trùng ' + w.m + ' số' + (w.s && needSp ? ' và số đặc biệt' : '') + '</span>');
      }).join('') + '</div></div></section>';
  }

  /* ============================================================ gợi ý bộ số */
  /* ============================================================ lịch sử */
  var MOI_TRANG = 15;
  function kyTrongLichSu(d) { return kyHtml(d, ballsHtml(d.main, d.bonus, 'sm') + (d.ve ? '<p class="ky-ve">Đã bán ' + (d.veDung ? '' : 'khoảng ') + '<b>' + fi(d.ve) + '</b> vé</p>' : ''), tienGiai(d)); }
  function khoangTrang(p) { var l = (S.draws || []).slice(p * MOI_TRANG, (p + 1) * MOI_TRANG); return l.length ? fdate(l[l.length - 1].date) + ' đến ' + fdate(l[0].date) : ''; }
  function renderHistory() {
    var list = S.draws || [];
    if (!list.length) return '<p class="empty">Chưa có dữ liệu.</p>';
    return '<div class="ptc-dau" id="ls-dau"><div><small>' + esc(game().label) + '</small><b id="ls-khoang">' + khoangTrang(0) + '</b></div><div id="ls-so"></div></div>' +
      '<div id="ls-ds">' + CMS.DongThoiGian.Html(list.slice(0, MOI_TRANG).map(kyTrongLichSu)) + '</div><div id="ls-trang" data-tu-ve></div>';
  }

  /* ============================================================ thể lệ & cách chơi */
  var RULE_INFO = {
    '655': {
      intro: 'Chọn 6 số khác nhau trong khoảng 1 đến 55. Sau khi quay 6 số chính, hệ thống quay thêm 1 số đặc biệt từ các số còn lại.',
      note: 'Vé được tính là trúng số đặc biệt khi số đặc biệt nằm trong 6 số bạn chọn. Số đặc biệt chỉ dùng cho giải Jackpot 2.',
      patterns: ['Trùng 6 số', 'Trùng 5 số và số đặc biệt', 'Trùng 5 số', 'Trùng 4 số', 'Trùng 3 số']
    },
    '645': {
      intro: 'Chọn 6 số khác nhau trong khoảng 1 đến 45. Không có số đặc biệt.',
      note: 'Chỉ so 6 số chính. Giải Jackpot là giải cao nhất, trùng đủ 6 số.',
      patterns: ['Trùng 6 số', 'Trùng 5 số', 'Trùng 4 số', 'Trùng 3 số']
    },
    '535': {
      intro: 'Chọn 5 số khác nhau trong khoảng 1 đến 35, và chọn thêm 1 số đặc biệt từ 1 đến 12.',
      note: 'Số đặc biệt do bạn chọn. Vé trúng số đặc biệt khi số đó trùng với số đặc biệt của kỳ quay.',
      patterns: ['Trùng 5 số và số đặc biệt', 'Trùng 5 số', 'Trùng 4 số và số đặc biệt', 'Trùng 4 số', 'Trùng 3 số và số đặc biệt', 'Trùng 3 số', 'Trùng 0 đến 2 số và số đặc biệt']
    }
  };
  function combN(n, k) { var r = 1, i; for (i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); }
  function topOdds(g) { return g.code === '535' ? combN(35, 5) * 12 : combN(g.max, g.nMain); }
  function renderRules() {
    var g = game(), info = RULE_INFO[g.code] || RULE_INFO['655'];
    var d = S.draws && S.draws.length ? S.draws[0] : null;
    var prizes = d ? (d.prizes || []) : null;
    var rows = info.patterns.map(function (pat, i) {
      var row = prizes ? (prizes[i] || []) : [], w = toInt(row[2]);
      return '<div class="ky"><div class="ky-id"><b>' + esc(row[0] || 'Giải ' + (i + 1)) + '</b><span>' + esc(pat) + '</span></div>' +
        '<div class="ky-tien">' + (prizes ? money(toInt(row[3])) + '<span' + (w && i < (JACKPOT_TIERS[g.code] || [0]).length ? ' class="up"' : '') + '>' + (w ? fi(w) + ' người trúng' : 'chưa có người trúng') + '</span>' : '—') + '</div></div>';
    }).join('');
    return '<section class="panel">' + head('Cách chơi ' + g.label, info.intro) +
      '<div class="facts">' +
      '<div class="fact"><span class="k">Giá một bộ số</span><span class="v">' + money(10000) + '</span></div>' +
      '<div class="fact"><span class="k">Cơ hội trúng giải cao nhất</span><span class="v">1 trên ' + fi(topOdds(g)) + '</span></div>' +
      '<div class="fact"><span class="k">Lịch quay</span><span class="v">' + esc(scheduleText(g)) + '</span></div></div>' +
      '<p class="note" style="margin-top:12px">' + esc(info.note) + '</p></section>' +
      '<section class="panel">' + head('Bảng giải',
        d ? 'Tiền thưởng của kỳ ' + pad5(d.no) + ' ngày ' + fdate(d.date) + '. Giải Jackpot: nếu nhiều người cùng trúng thì chia đều; nếu không ai trúng thì cộng dồn sang kỳ sau.' : 'Đang tải dữ liệu kỳ quay...') +
      '<div class="recent">' + rows + '</div>' +
      '<p class="note" style="margin-top:12px">Mọi bộ số đều có cùng xác suất trúng như nhau, không có bộ số nào dễ trúng hơn. Thống kê quá khứ không dự đoán được kỳ sau.</p></section>';
  }

  /* ============================================================ bảng trượt, thông báo, giao diện sáng/tối */
  var sheetT = 0;
  function openSheet(title, body, chong) { // chong: đè lên bảng đang mở, đóng lại thì bảng bên dưới còn nguyên
    tipHide();
    var $r = $('#sheet-root'), truoc = document.activeElement;
    clearTimeout(sheetT);
    if (!chong || !$r.children('.open').length) $r.empty();
    var $l = $('<div class="lop"><div class="sheet-backdrop" data-close></div><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="sheet-grab" aria-hidden="true"></div>' +
      '<div class="sheet-head"><h2>' + esc(title) + '</h2><button type="button" class="icon-btn" data-close aria-label="Đóng">' + fa('xmark') + '</button></div>' +
      '<div class="sheet-body">' + body + '</div></div></div>').appendTo($r.addClass('on'));
    $l[0]._truoc = truoc;
    $('body').addClass('sheet-open');
    renderThemeSeg();
    VLHU.KeoDong($l[0], closeSheet);
    requestAnimationFrame(function () { requestAnimationFrame(function () { $l.addClass('open'); $l.find('.sheet-head .icon-btn')[0].focus({ preventScroll: true }); VLHU.Quet($l); }); });
    return $l;
  }
  function closeSheet(het) { // het = true: đóng mọi lớp
    var $r = $('#sheet-root'), $ds = $r.children('.lop:not(.dong)');
    if (!$ds.length) return;
    var $l = het === true ? $ds : $ds.last(), con = $ds.length - $l.length, truoc = $l[0]._truoc;
    $l.removeClass('open').addClass('dong');
    if (!con) $('body').removeClass('sheet-open');
    sheetT = setTimeout(function () { $r.children('.dong').remove(); if (!$r.children().length) $r.removeClass('on'); }, 320);
    if (truoc && document.body.contains(truoc)) try { truoc.focus({ preventScroll: true }); } catch (e) { /* bỏ qua */ }
  }
  function openTerm(id) {
    var t = termOf(id); if (!t) return;
    openSheet(t.name, '<div class="term-body">' + termBody(t) + '</div><p class="term-all"><a href="#thuat-ngu" data-close>Xem tất cả thuật ngữ</a></p>', true);
  }
  function openMore() {
    var items = sections().filter(function (s) { return !tabMain().some(function (t) { return t[0] === s.id; }); });
    var g = game();
    openSheet('Thêm', '<nav class="more-list" aria-label="Các mục khác">' + items.map(function (s, i) {
      return '<a class="more-item" href="#' + s.id + '" data-close style="--i:' + i + '"' + (s.id === S.section ? ' aria-current="page"' : '') + '><span class="mi-ic">' + icon(s.id) + '</span><b>' + esc(s.label) + '</b><small>' + esc(MORE_SUB[s.id] || '') + '</small></a>';
    }).join('') + '</nav>' +
      '<div class="more-set"><span>Giao diện</span><div class="seg theme-seg" data-theme-seg role="group" aria-label="Giao diện" data-khoa="theme"></div></div>' +
      '<div class="more-set"><label class="switch"><input type="checkbox" data-tech-toggle' + (techOn() ? ' checked' : '') + '>Hiện thêm số liệu kỹ thuật (p, z, AUC…) cho người rành thống kê</label></div>' +
      '<div class="more-data"><p>' + (g.latestNo ? 'Đã có ' + fi(g.draws) + ' kỳ ' + esc(g.label) + ', mới nhất là kỳ #' + pad5(g.latestNo) + ' ngày ' + fdate(g.latestDate) + '.' : '') + '</p>' +
      '<button type="button" class="btn btn-light btn-sm" data-update>' + fa('rotate') + 'Cập nhật</button></div>');
  }
  // Thông báo nở ra từ tai thỏ. opts: { nut: 'Hoàn tác', bam: function () { … } }
  function toast(type, html, opts) { return VLHU.Bao(type || 'info', html, opts); }
  function flash(type, html) { toast(type, html); }
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function themeMode() { try { return localStorage.getItem('vietlott-theme') || 'auto'; } catch (e) { return 'auto'; } }
  function applyTheme(m) {
    try { localStorage.setItem('vietlott-theme', m); } catch (e) { /* bỏ qua */ }
    var dark = m === 'dark' || (m === 'auto' && mq && mq.matches), r = document.documentElement;
    r.setAttribute('data-theme', dark ? 'dark' : 'light');
    r.setAttribute('data-theme-mode', m);
    renderThemeSeg();
  }
  function renderThemeSeg() {
    var m = themeMode();
    $('[data-theme-seg]').each(function () {
      if (!this.children.length) {
        $(this).html([['auto', 'Tự động', 'circle-half-stroke'], ['light', 'Sáng', 'sun'], ['dark', 'Tối', 'moon']].map(function (o) {
          return '<button type="button" data-theme-set="' + o[0] + '">' + fa(o[2]) + o[1] + '</button>';
        }).join(''));
      }
      $(this).children('button').each(function () { this.setAttribute('aria-pressed', String($(this).attr('data-theme-set') === m)); });
      if (this.clientWidth) CMS.TabPhanDoan.CapNhat(this);
    });
  }
  function techOn() { return document.documentElement.getAttribute('data-tech') === '1'; }
  function setTech(on) {
    try { localStorage.setItem('vietlott-tech', on ? '1' : '0'); } catch (e) { /* bỏ qua */ }
    document.documentElement.setAttribute('data-tech', on ? '1' : '0');
    $('[data-tech-toggle]').prop('checked', on);
  }
  /* ============================================================ giải thích thuật ngữ */
  function renderTerms() {
    var T = window.VLTERMS;
    if (!T) return '<p class="empty">Chưa tải được bảng thuật ngữ.</p>';
    return howto('Bấm vào tên mục bên dưới để mở lời giải thích. Trên các trang khác, những từ có gạch chân chấm và nút <span class="qm" aria-hidden="true">?</span> cũng mở đúng lời giải thích này.') +
      T.groups.map(function (gr) {
        return '<section class="panel"><h2>' + esc(gr[1]) + '</h2><div class="gl">' + T.items.filter(function (t) { return t.group === gr[0]; }).map(function (t) {
          return '<details class="gl-item" id="tn-' + t.id + '"><summary><span>' + esc(t.name) + '</span>' + MUI + '</summary><div class="term-body">' + termBody(t) + '</div></details>';
        }).join('') + '</div></section>';
      }).join('');
  }

  /* ============================================================ các trang */
  /* Mỗi mục là một trang riêng trong #view, vẽ xong thì giữ lại: quay về là thấy ngay, đúng chỗ đang đọc dở. Lớp CSS của trang:
       hien  trang đang mở, nằm theo dòng chảy như một trang web thường
       ke    trang ngay trước hoặc ngay sau: đã vẽ sẵn, đứng đợi sau nền trời để vuốt tới là lộ ra ngay
       noi   trang vừa được vuốt tới: còn là khung đè trên màn hình trong lúc trang web bên dưới cuộn về đúng chỗ của nó
       xa    các trang còn lại, ẩn hẳn */
  var T = {}, HEP = window.matchMedia('(max-width: 860px)'), CAI_IOS = navigator.standalone === true;
  var vuot = null, henNoi = 0, henSan = 0, huongVuot = 1, dangCham = false, phimTab = false, viecCho = [], loaiSang = 0;
  function muc(id) { return SECTIONS.filter(function (s) { return s.id === id; })[0]; }
  function viTri(id) { return SECTIONS.indexOf(muc(id)); }
  function tabCua(i) { return Math.min(i, TAB_MAIN.length); } // các mục nằm trong bảng "Thêm" dùng chung tab cuối
  function chuan(id) { id = { 'kiem-tra-ve': 'cap-so', 'goi-y': 'de-xuat' }[id] || id; return muc(id) ? id : 'tong-quan'; } // hai mục cũ đã gộp vào mục khác
  function trang(id) {
    if (T[id]) return T[id];
    var sec = muc(id), $t = $('<div class="trang xa" data-trang="' + id + '" aria-hidden="true"><div class="t-in">' + (id === 'tong-quan' ? '<section class="stage toi" id="stage" aria-label="Kết quả kỳ mới nhất"></section>' : '') +
      '<div class="content-head"><div class="ch-title"><h1></h1><p class="page-sub">' + esc(sec.sub) + '</p></div>' +
      (sec.scope ? '<label class="scope"><span>Phạm vi thống kê</span><select class="chon-pham-vi">' + phamViHtml() + '</select></label>' : '') + '</div>' +
      '<div class="t-bao" role="status" aria-live="polite">' + baoChung + '</div><div class="view"></div></div></div>').appendTo('#view');
    return (T[id] = { id: id, el: $t[0], $v: $t.find('.view'), ten: CMS.ChuGonSong.Tao($t.find('h1'), sec.label), khoa: null, phu: '', y: 0 });
  }
  function cat(t, ke) { // cất trang đi: đứng đợi ngay cạnh, hoặc ẩn hẳn
    var lop = 'trang ' + (ke ? 'ke' : 'xa'); if (t.el.className === lop) return;
    t.el.className = lop; t.el.setAttribute('aria-hidden', 'true');
    if (ke) t.el.scrollTop = t.y;
  }
  // Rời trang đang mở: nhớ chỗ đang đọc
  function roiTrang() {
    var t = trang(S.section); t.y = Math.max(0, window.scrollY); t.phu = phuVe(t.id);
    if (t.id === 'tong-quan') nghiSanKhau();
  }
  // Trang t thành trang đang mở, cuộn tới y. vuotToi: nó đang nằm sẵn trên màn hình vì vừa được vuốt tới
  function bayTrang(t, y, vuotToi) {
    cancelAnimationFrame(henNoi); henNoi = 0;
    $('#view').css('height', vuotToi ? t.el.scrollHeight - $('.topbar')[0].offsetHeight + 'px' : ''); // giữ chỗ cho trang đang còn là khung đè
    t.el.className = 'trang hien' + (vuotToi ? ' noi' : ''); t.el.removeAttribute('aria-hidden');
    $.each(T, function (k, x) { if (x !== t && x.el.classList.contains('hien')) cat(x, vuotToi); });
    window.scrollTo(0, y);
  }
  // Đợi vài khung hình cho trang web bên dưới cuộn xong rồi mới thả trang vừa vuốt tới về dòng chảy.
  // Làm ngay trong một nhịp thì iPhone chưa kịp vẽ phần vừa cuộn tới và màn hình nháy trống.
  function thaNoi(xong) {
    var n = 0;
    henNoi = requestAnimationFrame(function dem() {
      n = vuot.DangBan() ? 0 : n + 1;
      if (n < 4) { henNoi = requestAnimationFrame(dem); return; }
      henNoi = 0; trang(S.section).el.classList.remove('noi'); $('#view').css('height', ''); xong();
    });
  }
  // Đang lật trang thì khoan vẽ lại: việc f chờ tới lúc trang đứng yên
  function khiRanh(f) { if (vuot && (vuot.DangBan() || henNoi)) viecCho.push(f); else f(); }
  function lamViecCho() { viecCho.splice(0).forEach(function (f) { f(); }); }

  /* ============================================================ điều phối hiển thị */
  // Các mục mới (phân tích, đề xuất, nhiều vé, kiểm chứng, xác suất) do mobile/src/sections.js đăng ký qua VLUI.render
  var EXTRA = {};
  var RENDER = {
    'tong-quan': renderOverview, 'cap-so': renderPairs, 'the-le': renderRules, 'lich-su': renderHistory, 'thuat-ngu': renderTerms
  };
  // Thanh chọn loại vé và thanh mục dưới được giữ nguyên, chỉ đổi mục đang chọn, để con trượt chạy liền mạch
  var thanhTab = null;
  function renderNav() {
    if (!HEP.matches) veCotTrai();
    var $gs = $('#game-switch');
    if (!$gs.children('button').length) {
      $gs.append(S.games.map(function (g) {
        var p = g.label.split(' ');
        return '<button type="button" class="gs-item" data-game="' + g.code + '">' + esc(p[0]) + (p[1] ? ' <i>' + esc(p[1]) + '</i>' : '') + '</button>';
      }).join(''));
    }
    document.documentElement.setAttribute('data-game', S.game);
    $gs.children('button').each(function () { this.setAttribute('aria-pressed', String($(this).attr('data-game') === S.game)); });
    if ($gs[0].clientWidth) CMS.TabPhanDoan.CapNhat($gs[0]);
    if (!thanhTab) {
      thanhTab = CMS.ThanhTabDuoi.Tao('#tabbar', { muc: tabMain().map(function (t) { return { href: '#' + t[0], ten: esc(t[1]), icon: '<svg viewBox="0 0 24 24">' + ICON[t[0]] + '</svg>' }; })
        .concat([{ ten: 'Thêm', icon: '<svg viewBox="0 0 24 24">' + ICON.more + '</svg>', thuocTinh: 'data-more' }]) });
    }
    thanhTab.Chon(tabCua(viTri(S.section)));
  }
  function veCotTrai() { // cột trái, chỉ có ở màn hình rộng
    $('#game-list').html(S.games.map(function (g) {
      return '<button type="button" class="game-item" data-game="' + g.code + '" aria-current="' + (g.code === S.game) + '">' +
        '<span class="g-name">' + esc(g.label) + '</span><span class="g-when">' + esc(scheduleText(g)) + '</span></button>';
    }).join(''));
    $('#section-nav').html(sections().map(function (s) {
      return '<a class="nav-item" href="#' + s.id + '"' + (s.id === S.section ? ' aria-current="page"' : '') + '>' + icon(s.id) + '<span>' + esc(s.label) + '</span></a>';
    }).join(''));
  }
  function renderStatus() {
    var g = game();
    $('#data-status').html(g.latestNo ? 'Đã có <b>' + fi(g.draws) + ' kỳ</b> ' + esc(g.label) + ', mới nhất là kỳ #' + pad5(g.latestNo) + ' ngày ' + fdate(g.latestDate) + '.' : '');
  }
  function phamViHtml() {
    var g = game(), n = g.draws || 0, opts = [[0, 'Toàn bộ' + (n ? ' (' + fi(n) + ' kỳ)' : '')]];
    [500, 200, 100, 50].forEach(function (x) { if (!n || x < n) opts.push([x, x + ' kỳ gần nhất']); });
    return opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === S.last ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('');
  }
  function renderScope() { $('.chon-pham-vi').html(phamViHtml()); }
  // Đèn nền đứng ở chỗ khác nhau theo từng mục; chuyển mục thì ánh sáng trôi sang chỗ mới
  var DEN = { 'tong-quan': ['0', '0'], 'phan-tich': ['22%', '-4%'], 'cap-so': ['34%', '5%'], 'de-xuat': ['6%', '-6%'], 'nhieu-ve': ['26%', '-8%'], 'kiem-chung': ['-4%', '-6%'], 'xac-suat': ['30%', '-2%'], 'the-le': ['4%', '-10%'], 'lich-su': ['24%', '-9%'], 'thuat-ngu': ['12%', '-12%'] };
  function doiDen(id) { var nen = DEN[id] || ['0', '0'], troi = document.querySelector('.troi'); troi.style.setProperty('--tx', nen[0]); troi.style.setProperty('--ty', nen[1]); }
  // Việc cần làm sau khi HTML của mục đã nằm trong trang
  var SAU = {
    'tong-quan': function () {
      CMS.TabVienThuoc.Tao('#xep-hang', { ten: 'Chọn bảng xếp hạng', tab: ['Ra nhiều', 'Ra ít', 'Lâu chưa ra'], chon: S.tl || 0, dong: xepHang, doi: function (i) { S.tl = i; } });
    },
    'cap-so': function () { if (S.ck && S.ck.game === S.game && S.ck.nums) autoCheck(); },
    'lich-su': function () {
      var list = S.draws || [], n = Math.ceil(list.length / MOI_TRANG);
      if (n < 2) return;
      CMS.PhanTrangCoGian.Tao('#ls-trang', {
        tong: n, so: '#ls-so', ten: 'Trang kết quả',
        muc: function () { VLHU.Cuon($('#ls-dau')[0]); return $('#ls-ds .dtg-cd').get(); },
        ve: function (el, k, p) { var d = list[p * MOI_TRANG + k]; $(el).closest('.dtg-ev').toggle(!!d); if (d) el.innerHTML = kyTrongLichSu(d); },
        xong: function (p) { $('#ls-khoang').text(khoangTrang(p)); CMS.DongThoiGian.Gan($('#ls-ds')); }
      });
    }
  };
  function datView(t, html, thay) {
    if (thay && t.$v.children('.kct.is-loading').length) CMS.KhungChoTai.Thay(t.$v[0], html); else t.$v.html(html);
    VLHU.Quet(t.$v);
  }
  function khungCho(t) { datView(t, CMS.KhungChoTai.Html(t.id === 'phan-tich' || t.id === 'cap-so' ? 'so' : 'the')); }
  // Vẽ nội dung của trang t; nen: trang đang ẩn, vẽ sẵn để lúc vuốt tới là có ngay
  function veTrang(t, nen) {
    var id = t.id, fn = RENDER[id] || EXTRA[id];
    if (id === 'tong-quan') renderStage(nen);
    t.khoa = null;
    if (id !== 'thuat-ngu') {
      if (!S.stats) { khungCho(t); return; }
      if (S.stats.error) { datView(t, '<div class="alert error">' + esc(S.stats.error) + ' Hãy chọn phạm vi rộng hơn.</div>'); return; }
    }
    datView(t, fn ? fn() : '<p class="empty">Mục này chưa sẵn sàng.</p>', !nen);
    t.khoa = khoaVe(id); t.phu = phuVe(id);
    if (SAU[id]) SAU[id]();
    if (window.VLUI.onRender) window.VLUI.onRender(id);
  }
  function khungTrang() {
    document.body.setAttribute('data-section', S.section);
    doiDen(S.section);
    document.title = section().label + ' – ' + game().label + ' – Thống kê Vietlott';
  }
  function renderSection() { // vẽ lại trang đang mở
    var t = trang(S.section), cho = t.$v.children('.kct.is-loading').length;
    khungTrang(); renderScope(); veTrang(t);
    if (loaiSang && t.khoa) { if (!cho) VLHU.VaoTrang(t.$v[0], loaiSang); loaiSang = 0; } // vừa đổi loại vé: nội dung mới lướt vào từ phía loại vừa chọn
    henVeSan();
  }
  // Khóa của nội dung một trang: dữ liệu tải lại mà không có gì mới thì không vẽ lại (đỡ nháy và không chạy lại hiệu ứng)
  function khoaVe(id) {
    if (id === 'thuat-ngu') return id;
    var d = S.draws && S.draws[0];
    return [id, S.game, S.last, d ? d.no + JSON.stringify(d.prizes || []) : 0, S.stats && S.stats.window ? S.stats.window.draws : 0].join('|');
  }
  function phuVe(id) { return id === 'cap-so' ? S.pairOf + JSON.stringify(S.ck) : ''; } // số đang xem và vé đang ghép: trang Cặp số tự vẽ khi mở, chỗ khác đổi thì trang đó mới thành cũ
  function canVe(t) { return t.khoa !== khoaVe(t.id) || t.phu !== phuVe(t.id); }
  // Trang vừa thành trang đang mở: vẽ nếu chưa có hoặc đã cũ, có rồi thì chỉ cho sân khấu chạy tiếp
  function hoanTat(t) {
    if (canVe(t)) veTrang(t); else { if (t.id === 'tong-quan') renderStage(); VLHU.Quet(t.$v); }
    if (t.id !== 'tong-quan' && window.scrollY < 60) t.ten.Song();
    henVeSan();
  }
  // Mở mục id. lui: bấm nút lùi/tiến của trình duyệt nên về đúng chỗ đang đọc dở, không chạy hiệu ứng vào
  function go(id, lui) {
    id = chuan(id); tipHide(); closeSheet(true); vuot.Dung();
    if (id === S.section) return;
    var t = trang(id), huong = viTri(id) > viTri(S.section) ? 1 : -1;
    roiTrang(); S.section = id; huongVuot = huong;
    bayTrang(t, lui ? t.y : 0); khungTrang(); renderNav(); hoanTat(t);
    if (lui) window.scrollTo(0, t.y); else VLHU.VaoTrang(t.$v[0], huong);
    lamViecCho();
  }
  // Đi tới một mục từ trong ứng dụng. Bản cài trên iPhone không ghi lịch sử trang: có lịch sử thì vuốt từ mép màn hình là cử chỉ
  // lùi trang của máy, trang bị trượt hai lần (một lần của máy, một lần của ứng dụng).
  function di(id) {
    id = chuan(id); vuot.Dung();
    if (id !== S.section) history[CAI_IOS ? 'replaceState' : 'pushState'](null, '', '#' + id);
    go(id);
  }
  function moCapSo() { if (S.section === 'cap-so') { closeSheet(true); renderSection(); } else di('cap-so'); }
  function setGame(c) {
    if (!c || c === S.game) return;
    var tt = S.games.map(function (g) { return g.code; });
    loaiSang = tt.indexOf(c) > tt.indexOf(S.game) ? 1 : -1;
    S.game = c; S.stats = null; S.draws = null; S.pairOf = null;
    save(); renderNav(); renderStatus();
    // Dữ liệu loại kia thường đã tính sẵn nên có gần như ngay: giữ nội dung cũ thêm một nhịp, chưa có thì mới hiện khung chờ
    var $v = $('#view').addClass('doi-loai');
    setTimeout(function () { khiRanh(function () { if (S.game === c && !S.stats) renderSection(); }); $v.removeClass('doi-loai'); }, 160);
    loadGameData();
  }

  /* ---------------- vuốt ngang để lật trang (vuot.js), vẽ sẵn trang hai bên */
  function taoVuot() {
    var $lun = $();
    vuot = VLVuot.Tao($('#content')[0], {
      duoc: function (c) { // mở trong trình duyệt thì hai mép màn hình là của cử chỉ lùi/tiến
        return HEP.matches && !$('.lop').length && !document.body.classList.contains('go-phim') && (CAI_IOS || (c.clientX > 24 && c.clientX < window.innerWidth - 24));
      },
      hien: function () { return trang(S.section).el; },
      ke: function (h) {
        var s = SECTIONS[viTri(S.section) + h]; if (!s) return null;
        var t = trang(s.id); cat(t, true);
        if (canVe(t)) { t.khoa = null; t.y = 0; if (t.id === 'tong-quan') renderStage(true); khungCho(t); } // chưa kịp vẽ sẵn: hiện tiêu đề và khung chờ, lật xong thì vẽ nốt
        return t.el;
      },
      bam: function (el) {
        clearTimeout(henSan); tipHide();
        $lun = $(el).closest('.cell, .btn, .icon-btn, .num-btn .ball, .ball-btn .ball, .hoc .ball').addClass('thoi-lun');
      },
      di: function (p) { thanhTab.Keo(tabCua(viTri(S.section) + p)); },
      tha: function (h, v) {
        $lun.removeClass('thoi-lun');
        var i = viTri(S.section) + h;
        thanhTab.Tha(tabCua(i), v);
        doiDen(SECTIONS[i].id);
        document.documentElement.classList.toggle('cuon', (h ? trang(SECTIONS[i].id).y : window.scrollY) > 6);
      },
      xong: function (h) {
        if (!h) { if (!henNoi) { lamViecCho(); henVeSan(); } return; }
        var t = trang(SECTIONS[viTri(S.section) + h].id);
        roiTrang(); S.section = t.id; huongVuot = h;
        bayTrang(t, t.y, true); khungTrang(); renderNav();
        history.replaceState(null, '', '#' + t.id);
        thaNoi(function () { lamViecCho(); hoanTat(t); });
      }
    });
    document.addEventListener('touchstart', function () { dangCham = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (k) { document.addEventListener(k, function (e) { dangCham = e.touches.length > 0; }, { passive: true }); });
    if (HEP.addEventListener) HEP.addEventListener('change', function () { $.each(T, function (k, t) { if (t.id !== S.section) cat(t); }); renderNav(); henVeSan(); });
  }
  // Rảnh tay thì vẽ sẵn trang ngay sau và ngay trước, mỗi lượt một trang, nên vuốt sang là thấy nội dung thật
  function henVeSan(ms) { clearTimeout(henSan); if (HEP.matches && !phimTab) henSan = setTimeout(veSan, ms || 700); }
  function veSan() {
    if (!S.stats || S.stats.error || document.hidden || !window.VLNEN.Co()) return; // có dữ liệu hoặc mở lại ứng dụng thì được hẹn lại; máy không có luồng nền thì thôi, tính trên trang sẽ khựng
    var dang = trang(S.section), i = viTri(S.section);
    if (dangCham || dangQuay || henNoi || vuot.DangBan() || $('.lop').length || dang.$v.find('.kct.is-loading').length) { henVeSan(400); return; }
    var can = [SECTIONS[i + huongVuot], SECTIONS[i - huongVuot]].filter(Boolean).map(function (s) { return trang(s.id); });
    $.each(T, function (k, t) { if (t !== dang && can.indexOf(t) < 0) cat(t); });
    var t = can.filter(function (x) { return canVe(x) || !x.el.classList.contains('ke'); })[0];
    if (!t) { hamNong(); return; }
    if (canVe(t)) { t.y = 0; cat(t, true); t.el.scrollTop = 0; veTrang(t, true); } else cat(t, true);
    henVeSan(250);
  }
  // Tính sẵn ở luồng nền hai loại vé còn lại, để đổi loại vé là có ngay. Đang ở Phân tích thì tính thêm phần phân tích, là phần lâu nhất.
  var daNong = {};
  function hamNong() {
    var viec = [];
    S.games.forEach(function (g) {
      if (!g.latestNo || g.code === S.game) return;
      ['/api/stats?game=' + g.code + '&last=' + S.last, '/api/draws?game=' + g.code + '&limit=60'].concat(S.section === 'phan-tich' ? '/api/explore?game=' + g.code + '&last=' + S.last : [])
        .forEach(function (u) { if (daNong[u] !== g.latestNo) viec.push([u, g.latestNo]); });
    });
    if (viec.length) { daNong[viec[0][0]] = viec[0][1]; getJson(viec[0][0]).always(function () { henVeSan(300); }); } // mỗi lượt một việc, có việc của người dùng thì nhường
  }

  /* ============================================================ tải dữ liệu */
  var loadSeq = 0;
  function loadGameData() {
    var seq = ++loadSeq, code = S.game, last = S.last;
    trang(S.section).$v.addClass('loading');
    return $.when(getJson('/api/stats?game=' + code + '&last=' + last), getJson('/api/draws?game=' + code + '&limit=60'))
      .done(function (st, dr) {
        khiRanh(function () {
          if (seq !== loadSeq) return;
          S.stats = st;
          S.draws = $.isArray(dr) ? dr : [];
          S.loadedAt = Date.now();
          notice('');
          if (trang(S.section).khoa !== khoaVe(S.section)) renderSection(); else { if (S.section === 'tong-quan') renderStage(); henVeSan(); }
        });
      })
      .fail(function (m) {
        if (seq !== loadSeq) return;
        notice('error', esc(m) + ' Hãy kiểm tra kết nối mạng rồi mở lại ứng dụng.');
        if (LC) LC.Tron(false);
      })
      .always(function () { if (seq === loadSeq) $('.view').removeClass('loading'); });
  }
  function loadGames() {
    return getJson('/api/games').done(function (list) {
      if ($.isArray(list) && list.length) {
        S.games = ['655', '645', '535'].map(function (c) { return list.filter(function (g) { return g.code === c; })[0]; }).filter(Boolean);
      }
      renderNav();
      renderStatus();
      renderScope();
    });
  }
  function loadCross() {
    return getJson('/api/crosscheck').done(function (c) {
      S.cross = c && !c.none ? c : null;
      if (S.stats && !S.stats.error) $('#ov-note').text(ghiChuTinh());
    });
  }
  function update() {
    var $b = $('[data-update]');
    if ($b.hasClass('busy')) return;
    $b.addClass('busy').prop('disabled', true);
    if (LC && S.section === 'tong-quan' && !dangQuay) LC.Tron(true);
    var before = S.draws && S.draws[0] ? S.draws[0].no : 0;
    $.ajax({ url: '/api/update?game=all', method: 'POST', dataType: 'json' }).done(function (r) {
      var got = 0;
      $.each(r.result || {}, function (k, v) { got += v.fetched || 0; });
      toast('success', got ? 'Đã có ' + got + ' kỳ mới.' : 'Dữ liệu đã mới nhất' + (before ? ' (kỳ #' + pad5(before) + ')' : '') + '.');
      loadGames().always(loadGameData);
    }).fail(function (x) {
      toast('error', 'Chưa cập nhật được: ' + esc((x.responseJSON && x.responseJSON.error) || 'mất kết nối mạng') + '.');
      if (LC && !dangQuay) LC.Tron(false);
    }).always(function () { $('[data-update]').removeClass('busy').prop('disabled', false); });
  }

  /* ============================================================ cầu nối cho sections.js */
  window.VLUI = {
    S: S, LEVEL: LEVEL, render: EXTRA,
    esc: esc, pad2: pad2, pad5: pad5, fi: fi, fd: fd, fpct: fpct, fprob: fprob, fdate: fdate, weekday: weekday, money: money, moneyShort: moneyShort, toInt: toInt,
    fa: fa, MUI: MUI, ball: ball, ballsHtml: ballsHtml, kyHtml: kyHtml, ngayKy: ngayKy, head: head, badge: badge, colChart: colChart, rankList: rankList, chartW: chartW, niceStep: niceStep, heatClass: heatClass,
    getJson: getJson, game: game, specialPick: specialPick, notice: notice, flash: flash, toast: toast, di: di, rerender: renderSection, khiRanh: khiRanh,
    cuTrang: function (el) { var t = T[$(el).closest('.trang').attr('data-trang')]; if (t) t.khoa = null; }, // lần mở tới phải vẽ lại trang chứa el
    icon: icon, soVe: soVe, duBao: duBao, lv: lv, term: term, qm: qm, howto: howto, openSheet: openSheet, closeSheet: closeSheet, moneyParts: moneyParts,
    drawAt: drawAt, whenText: whenText, waitingDraw: waitingDraw, cdInner: cdInner, coKyMoi: coKyMoi
  };

  /* ============================================================ sự kiện */
  $(function () {
    $tip = $('#tip');
    try { if (!document.documentElement.hasAttribute('data-tech')) document.documentElement.setAttribute('data-tech', localStorage.getItem('vietlott-tech') === '1' ? '1' : '0'); } catch (e) { document.documentElement.setAttribute('data-tech', '0'); }
    renderThemeSeg();
    $('[data-tech-toggle]').prop('checked', techOn());
    if (mq) { var onMq = function () { if (themeMode() === 'auto') applyTheme('auto'); }; if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }
    setInterval(tickCountdowns, 1000);
    // Quay lại tab sau một lúc thì tải lại dữ liệu để hiện kỳ quay mới nhất
    var refreshIfStale = function () {
      if (document.visibilityState === 'hidden' || !S.stats) return;
      henVeSan();
      if (Date.now() - (S.loadedAt || 0) < 60000) return;
      loadGames();
      loadGameData();
    };
    document.addEventListener('visibilitychange', refreshIfStale);
    window.addEventListener('focus', refreshIfStale);
    var hover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    $(document)
      .on('mousemove', '[data-tip]', function (e) { if (!hover) return; var t = $(this).attr('data-tip'); if (t) tipShow(t, e.clientX, e.clientY); else tipHide(); })
      .on('mouseleave', '[data-tip]', tipHide)
      .on('focusin', '[data-tip]', function () { var t = $(this).attr('data-tip'); if (!t) return; var r = this.getBoundingClientRect(); tipShow(t, r.right - 12, r.bottom - 12, r.top); })
      .on('focusout', '[data-tip]', tipHide)
      .on('touchstart', function (e) { if (!$(e.target).closest('[data-tip]').length) tipHide(); })
      // chạm vào ô có gợi ý trên điện thoại (không có chuột): hiện gợi ý ngay chỗ chạm
      .on('click', '[data-tip]', function (e) {
        if (hover || $(e.target).closest('[data-num], button, a, select, input').length) return;
        var t = $(this).attr('data-tip'); if (t) tipShow(t, e.clientX, e.clientY);
      })
      .on('click', '.gs-item, .game-item', function () { setGame(String($(this).attr('data-game'))); })
      .on('click', '.slv-dong', function () { var c = String($(this).attr('data-loai')); if (c !== S.game) { setGame(c); lenDau(); } else di('xac-suat'); })
      .on('click', 'a[href^="#"]', function (e) { // liên kết tới một mục; bấm lại tab của mục đang mở thì lên đầu trang
        var id = this.getAttribute('href').slice(1); if (!muc(id) || e.which > 1 || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        if (id !== S.section) di(id); else if ($(this).hasClass('ttd-tab')) lenDau();
      })
      .on('click', '[data-update]', update)
      .on('click', '[data-more]', openMore)
      .on('click', '[data-close]', function () { closeSheet(this.tagName === 'A'); })
      .on('click', '[data-term]', function (e) { e.preventDefault(); e.stopPropagation(); openTerm($(this).attr('data-term')); })
      .on('click keydown', '[data-num]', function (e) {
        if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        var r = (this.classList.contains('ball') ? this : $(this).find('.ball')[0] || this).getBoundingClientRect();
        openNumber(+$(this).attr('data-num'), { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height, 34) / 2 });
      })
      .on('click', '[data-theme-set]', function () { applyTheme($(this).attr('data-theme-set')); })
      .on('change', '[data-tech-toggle]', function () { setTech(this.checked); })
      .on('click', '[data-pair-of]', function () {
        S.pairOf = +$(this).attr('data-pair-of');
        moCapSo();
      })
      .on('click', '[data-add-num]', function () {
        var n = +$(this).attr('data-add-num'), g = game(), cur = pickedNums();
        if (cur.indexOf(n) >= 0) { toast('info', 'Số ' + pad2(n) + ' đã có trong vé của bạn.'); return; }
        if (cur.length >= g.nMain) { toast('error', 'Vé đã đủ ' + g.nMain + ' số. Bỏ bớt một số ở mục Cặp số rồi thêm lại.'); return; }
        cur.push(n); cur.sort(function (a, b) { return a - b; });
        S.ck = { game: S.game, nums: cur.map(pad2).join(' '), sp: curSp() };
        S.pairOf = n;
        toast('success', 'Đã thêm số ' + pad2(n) + ' vào vé (' + cur.length + '/' + g.nMain + ' số).');
        moCapSo();
      })
      .on('keydown', function (e) {
        if (e.key === 'Escape') { closeSheet(); tipHide(); }
        if (e.key === 'Tab' && !phimTab) { phimTab = true; $.each(T, function (k, t) { if (t.id !== S.section) cat(t); }); } // dùng bàn phím: ẩn hẳn các trang bên cạnh để con trỏ không lạc vào đó
      });
    // Lồng cầu: nút trộn và nút nghiêng theo điện thoại (iPhone hỏi quyền chuyển động ở lần bấm đầu)
    $('#view')
      .on('click', '.page-sub', function () { $(this).toggleClass('open'); })
      .on('change', '.chon-pham-vi', function () { S.last = +$(this).val() || 0; save(); renderScope(); loadGameData(); })
      .on('click', '#lc-tron', function () { if (dangQuay) return; LC.Tron(true); setTimeout(function () { if (!dangQuay) LC.Tron(false); }, 1500); })
      .on('click', '#lc-nghieng', function () {
        var $n = $(this), bat = $n.attr('aria-pressed') !== 'true';
        LC.Nghieng(bat).then(function (duoc) {
          $n.attr('aria-pressed', String(duoc));
          if (bat) toast(duoc ? 'success' : 'info', duoc ? 'Nghiêng điện thoại để bóng lăn trong lồng.' : 'Chưa được phép dùng cảm biến chuyển động nên lồng không nghiêng theo máy.');
        });
      });
    CMS.LenDauTrang.Tao();
    CMS.VienSang.Tao('#content', ['panel', 'set-card', 'kpi', 'howto', 'board', 'rollbar'].map(function (l) { return '.hien .' + l; }).join(', '));
    taoVuot();
    // Thanh trên trong suốt khi ở đầu trang, cuộn xuống thì có nền mờ
    // Kéo quá đầu trang rồi thả tay để cập nhật: iPhone báo vị trí cuộn âm khi kéo quá đầu, nút Cập nhật xoay theo tay. Máy không báo số âm thì bỏ qua.
    var cuonRaf = 0, keoDau = 0, KEO = 84, xetCuon = function () {
      cuonRaf = 0; var y = window.scrollY, k = y < 0 ? Math.min(1, -y / KEO) : 0;
      document.documentElement.classList.toggle('cuon', y > 6);
      if (k !== keoDau) { keoDau = k; document.documentElement.style.setProperty('--keo', k.toFixed(3)); document.documentElement.classList.toggle('keo-du', k >= 1); }
    };
    document.addEventListener('touchend', function () { if (keoDau >= 1 && !$('.lop').length) update(); }, { passive: true });
    window.addEventListener('scroll', function () { if (!cuonRaf) cuonRaf = requestAnimationFrame(xetCuon); }, { passive: true }); xetCuon();
    // Mở bàn phím thì ẩn thanh mục dưới, nhường chỗ cho ô nhập
    var phimT = 0, camUng = window.matchMedia('(pointer: coarse)').matches;
    $(document).on('focusin focusout', '.nm-in, .inp', function (e) { if (!camUng) return; clearTimeout(phimT); var mo = e.type === 'focusin'; phimT = setTimeout(function () { document.body.classList.toggle('go-phim', mo); }, mo ? 0 : 160); });
    $(window).on('scroll', function () { if (!$tip.prop('hidden')) tipHide(); }).on('hashchange', function () { go(location.hash.slice(1), true); });
    try { history.scrollRestoration = 'manual'; } catch (e) { /* bỏ qua */ }

    // Gắn nhãn cột vào từng ô của mọi bảng, để trên điện thoại bảng hiện thành thẻ có nhãn (không phải cuộn ngang)
    function labelTables($p) {
      $p.find('table.data').each(function () {
        var heads = $(this).find('thead th').map(function () { return $(this).text().replace(/[▲▼]/g, '').trim(); }).get();
        $(this).find('tbody tr').each(function () {
          var col = 0;
          $(this).children('td').each(function () {
            var span = +this.getAttribute('colspan') || 1;
            if (!this.hasAttribute('data-label')) this.setAttribute('data-label', span > 1 ? '' : (heads[col] || ''));
            col += span;
          });
        });
      });
    }
    // Nội dung thêm vào trang lúc nào cũng được gắn nhãn cột và hiệu ứng; các thành phần tự vẽ (data-tu-ve) thì bỏ qua
    var choQuet = 0, canQuet = [];
    new MutationObserver(function (ds) {
      ds.forEach(function (m) {
        var p = m.target.closest && !m.target.closest('[data-tu-ve], .sll, .vdi, .seg, .slip, .stage, .content-head') && m.target.closest('.trang');
        if (p && canQuet.indexOf(p) < 0 && [].some.call(m.addedNodes, function (n) { return n.nodeType === 1 && !/^(vs|tpd-th|sll|an-chu)$/.test(n.className); })) canQuet.push(p);
      });
      if (canQuet.length && !choQuet) choQuet = requestAnimationFrame(function () { choQuet = 0; canQuet.splice(0).forEach(function (p) { labelTables($(p)); VLHU.Quet($(p)); }); });
    }).observe(document.getElementById('view'), { childList: true, subtree: true });

    $('#view')
      .on('click', '.seg [data-metric]', function () {
        var m = $(this).attr('data-metric'); if (m === S.gridMetric) return;
        var cu = VLHU.Nho($('#bang-so .slip')[0]);
        S.gridMetric = m; $('#bang-so').html(bangSoHtml());
        VLHU.LatO($('#bang-so .slip')[0], cu); VLHU.Quet($('#bang-so'));
      })
      .on('click keydown', '.slip[data-metric="pair"] .cell', function (e) {
        if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        var i = $(this).index();
        S.pairOf = +$(this).attr('data-n');
        tipHide();
        veLaiCap(i);
        $('#pair-box .slip .cell')[i].focus({ preventScroll: true });
      })
      .on('change', '.sort-sel', function () {
        var id = $(this).attr('data-sort-id'), i = +$(this).val(), st = S.sort[id], tb = S._tables && S._tables[id];
        if (!tb) return;
        st.k = i; st.dir = i === 0 ? 1 : -1;
        $(this).closest('.table-wrap').html(sortTable(id, tb.cols, tb.rows));
      })
      .on('click', '.sort-dir', function () {
        var id = $(this).attr('data-sort-id'), st = S.sort[id], tb = S._tables && S._tables[id];
        if (!tb) return;
        st.dir = -st.dir;
        $(this).closest('.table-wrap').html(sortTable(id, tb.cols, tb.rows));
      })
      .on('click', 'th.sortable', function () {
        var $t = $(this).closest('table'), id = $t.attr('data-sort'), i = +$(this).attr('data-i'), st = S.sort[id], tb = S._tables && S._tables[id];
        if (!tb) return;
        if (st.k === i) st.dir = -st.dir; else { st.k = i; st.dir = i === 0 ? 1 : -1; }
        $t.parent().html(sortTable(id, tb.cols, tb.rows));
      })
      .on('click', '[data-del]', function () {
        var n = +$(this).attr('data-del');
        setTicket(pickedNums().filter(function (x) { return x !== n; }));
      })
      .on('click', '#ck-clear', function () {
        var cu = S.ck;
        setTicket([], '');
        toast('info', 'Đã xóa các số trong vé.', { nut: 'Hoàn tác', bam: function () { if (cu && cu.game === S.game) setTicket(selNums(cu.nums, game()), cu.sp); } });
      })
      .on('change', '#ck-sp', function () { S.ck = { game: S.game, nums: pickedNums().map(pad2).join(' '), sp: $(this).val() || '' }; $('#ve-cua-ban').html(ticketRowHtml()); autoCheck(); })
      .on('click', '#ck-xem', function () { VLHU.Cuon($('#ck-pairs')[0]); })
      .on('click', '#pair-use', function () {
        var g = game(), cur = pickedNums();
        if (cur.indexOf(S.pairOf) >= 0 || cur.length >= g.nMain) return;
        var r = this.getBoundingClientRect(), n = S.pairOf;
        cur.push(n);
        setTicket(cur);
        VLHU.Bay({ x: r.left + r.width / 2, y: r.top + r.height / 2, r: 12 }, $('#ve-cua-ban [data-del="' + n + '"] .ball')[0]);
        if (cur.length === g.nMain && (!specialPick(g) || curSp())) toast('success', 'Đã đủ ' + g.nMain + ' số. Kết quả đối chiếu nằm ngay dưới bảng.', { nut: 'Xem', bam: function () { VLHU.Cuon($('#ck-pairs')[0]); } });
      })
      .on('click', '[data-check]', function () {
        S.ck = { game: S.game, nums: $(this).attr('data-check'), sp: $(this).attr('data-sp') || '' };
        moCapSo();
      })
      .on('click', '#cross-run', function () {
        var $b = $(this).prop('disabled', true).text('Đang đối chiếu…');
        $.ajax({ url: '/api/crosscheck', method: 'POST', dataType: 'json' }).done(function (c) {
          S.cross = c;
          flash('success', 'Đã đối chiếu xong với nguồn độc lập.');
          renderSection();
        }).fail(function (x) {
          flash('error', 'Không đối chiếu được: ' + esc((x.responseJSON && x.responseJSON.error) || 'mất kết nối mạng'));
          $b.prop('disabled', false).text('Đối chiếu lại ngay');
        });
      });


    S.section = chuan(location.hash.slice(1));
    renderNav();
    bayTrang(trang(S.section), 0);
    renderSection();
    // Lần đầu dùng giao diện mới: nền tối được bật sẵn (index.html), báo một lần và cho đổi lại ngay
    if (window.VL_DOI_TOI) setTimeout(function () { toast('info', 'Giao diện mới dùng nền tối cho hợp màn hình iPhone X. Đổi ở mục Thêm, phần Giao diện.', { nut: 'Theo máy', bam: function () { applyTheme('auto'); }, giu: 8000 }); }, 3600);
    loadGames().always(function () { loadGameData(); });
    loadCross();
  });
})(jQuery);
