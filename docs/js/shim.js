/* Bản mobile (chạy tĩnh, không cần máy chủ): thay thế các lời gọi /api/... của giao diện
 * bằng tính toán ngay trên điện thoại. Dữ liệu các kỳ quay lấy từ file JSON trong thư mục data/.
 *
 * File này chạy ở HAI nơi:
 *  - Trong js/worker.js (build.js ghép engine.js + file này, đặt sẵn biến VL_NEN): tính ở luồng nền để giao diện không khựng.
 *  - Trên trang: nhận lời gọi $.ajax('/api/...') rồi chuyển sang luồng nền. Máy không mở được luồng nền, hoặc luồng nền
 *    lỗi giữa chừng, thì tự tính ngay trên trang như trước nên mọi chức năng vẫn chạy. */
(function ($) {
  'use strict';
  var NEN = typeof VL_NEN !== 'undefined';
  var VL = window.VL;
  // Trong luồng nền, đường dẫn tương đối tính từ js/worker.js nên phải lùi ra một cấp
  var DATA = NEN ? new URL('../data/', self.location.href).href : 'data/';
  var gamesInfo = null, cross = null, sig = '', gamesP = null;
  var rowsByGame = {}, memo = {}, insightByGame = {};

  // Luôn thử mạng trước; mất mạng thì đọc bản đã lưu trên máy. Service worker cũng lưu vào cùng kho này, nhưng ở lần mở đầu tiên
  // nó chưa kịp quản trang, và không chắc trình duyệt nào cũng cho nó đón lời gọi từ luồng nền, nên lưu luôn tại đây.
  function kho() { try { return typeof caches === 'undefined' ? Promise.reject(new Error('không có kho')) : caches.open('vl-data'); } catch (e) { return Promise.reject(e); } }
  function fetchJson(name) {
    return fetch(DATA + name + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var ban = r.clone();
      kho().then(function (c) { return c.put(DATA + name, ban); }).catch(function () { /* máy không cho lưu: vẫn dùng được khi có mạng */ });
      return r.json();
    }).catch(function () {
      return kho().then(function (c) { return c.match(DATA + name); }).then(function (r) { if (!r) throw new Error('chưa lưu'); return r.json(); })
        .catch(function () { throw httpError(0, 'Không tải được dữ liệu.'); });
    });
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); } // cùng dạng dữ liệu như máy chủ trả về
  function httpError(status, msg) { return Object.assign(new Error(msg), { status: status }); }

  // Tải danh sách loại + tóm tắt; nếu có kỳ mới thì bỏ bộ nhớ đệm để tải lại dữ liệu từng loại.
  function loadGames() {
    return fetchJson('games.json').then(function (g) {
      var s = g.version + '|' + g.games.map(function (x) { return x.latestNo + ':' + x.draws; }).join(',');
      if (s !== sig) { sig = s; rowsByGame = {}; memo = {}; insightByGame = {}; }
      gamesInfo = g.games;
      cross = g.cross || null;
      return gamesInfo;
    });
  }
  function games(force) {
    if (force || !gamesP) {
      gamesP = loadGames().catch(function (e) {
        if (gamesInfo) return gamesInfo; // mất mạng: dùng dữ liệu đã tải
        gamesP = null;
        throw e;
      });
    }
    return gamesP;
  }
  function rows(code) {
    if (rowsByGame[code]) return Promise.resolve(rowsByGame[code]);
    return fetchJson(code + '.json').then(function (r) { rowsByGame[code] = r; return r; });
  }

  // Phân tích tính sẵn lúc dựng (backtest, độ ưa chuộng, chất lượng dữ liệu): data/analysis-<mã>.json
  function insight(code) {
    if (insightByGame[code]) return Promise.resolve(insightByGame[code]);
    return fetchJson('analysis-' + code + '.json').then(function (r) { insightByGame[code] = r; return r; });
  }
  function insightOrNull(code) { return insight(code).catch(function () { return null; }); }
  function memoize(key, fn) { if (!memo[key]) memo[key] = fn(); return memo[key]; }

  function getGame(q) {
    var code = q.get('game') || '655';
    if (!VL.GAMES[code]) throw httpError(400, 'game không hợp lệ: ' + code);
    return code;
  }
  function intParam(q, name, def, min, max) {
    var v = parseInt(q.get(name), 10);
    return isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
  }
  function light(all) { return all.map(function (r) { return { no: r.no, date: r.date, main: r.main, bonus: r.bonus }; }); }
  function analysis(code, last, all) {
    var key = code + '|' + last + '|' + all.length;
    if (!memo[key]) memo[key] = VL.S.analyze(light(all), VL.GAMES[code], { last: last });
    return memo[key];
  }

  // Giá trị trung bình (đồng, đã trừ thuế) của một vé 10.000đ ở kỳ kế tiếp, theo độ đông người chọn của chính bộ số đó.
  // Trả về hàm (đông của các số chính, đông của số đặc biệt); gọi không tham số = vé trung bình.
  function giaTriVe(code, all) {
    var P = VL.P, fc = memoize('fc|' + code + '|' + all.length, function () { return P.forecast(code, all) || false; });
    if (!fc) return null;
    var f = function (c, s) {
      var o = { crowd: c || 1, crowdSp: s || 1, tax: true };
      return Math.round((fc.scheduled ? P.rolldownEV(code, fc.values[0], fc.tickets, o) : P.expectedValue(code, fc.values, Object.assign(o, { tickets: fc.tickets }))).ev);
    };
    f.scheduled = fc.scheduled;
    return f;
  }

  var ROUTES = {
    '/api/stats': function (q) {
      var code = getGame(q), last = intParam(q, 'last', 0, 0, 100000);
      return rows(code).then(function (all) { return analysis(code, last, all); });
    },
    '/api/draws': function (q) {
      var code = getGame(q), limit = intParam(q, 'limit', 30, 1, 500);
      return rows(code).then(function (all) {
        var so = memoize('ve|' + code + '|' + all.length, function () { return VL.FD.ledger(code, all).rows; }), n = all.length; // số vé bán ra tính ngược từ bảng giải
        return all.slice(-limit).reverse().map(function (d, i) { var x = so[n - 1 - i]; return Object.assign({}, d, { ve: (x && x.tickets) || null, veDung: !!(x && x.exact) }); });
      });
    },
    '/api/check': function (q) {
      var code = getGame(q), last = intParam(q, 'last', 0, 0, 100000), game = VL.GAMES[code];
      var ticket = VL.T.parseTicket(code, game, q.get('numbers'), q.get('special'));
      return rows(code).then(function (all) {
        var res = VL.T.checkTicket(code, game, last > 0 ? all.slice(-last) : all, ticket);
        var info = new Map(analysis(code, last, all).numbers.map(function (n) { return [n.n, n]; }));
        res.numbers = ticket.numbers.map(function (n) { return info.get(n); });
        return res;
      });
    },
    // Các kỳ đã có đủ những số đang chọn (từ 1 số trở lên, kèm số đặc biệt nếu có), tra trên toàn bộ phạm vi đã chọn
    '/api/contain': function (q) {
      var code = getGame(q), last = intParam(q, 'last', 0, 0, 100000), special = intParam(q, 'special', 0, 0, 100);
      var nums = String(q.get('numbers') || '').split(/\s+/).map(Number).filter(function (n) { return n > 0; });
      return rows(code).then(function (all) {
        var list = last > 0 ? all.slice(-last) : all, hits = [];
        for (var i = list.length - 1; i >= 0; i--) {
          var d = list[i];
          if (nums.every(function (n) { return (d.main || []).indexOf(n) >= 0; }) && (!special || (d.bonus || []).indexOf(special) >= 0)) hits.push(d);
        }
        return { total: list.length, count: hits.length, hits: hits.slice(0, 60) };
      });
    },
    '/api/crosscheck': function () { return cross || { none: true }; },
    // ---- Statistical Engine chuyên sâu (tính trên điện thoại theo phạm vi đang chọn)
    '/api/explore': function (q) {
      var code = getGame(q), last = intParam(q, 'last', 0, 0, 100000);
      return rows(code).then(function (all) {
        return memoize('x|' + code + '|' + last + '|' + all.length, function () {
          return VL.E.explore(light(all), VL.GAMES[code], { last: last, baseTests: analysis(code, last, all).tests });
        });
      });
    },
    // ---- Kết quả tính sẵn: backtest, độ ưa chuộng, chất lượng dữ liệu
    '/api/insight': function (q) { return insight(getGame(q)); },
    // ---- Probability Engine: xác suất từng hạng, kỳ vọng kỳ tới, lịch sử kỳ vọng, kỳ chia giải
    '/api/prob': function (q) {
      var code = getGame(q), P = VL.P;
      return rows(code).then(function (all) {
        return memoize('p|' + code + '|' + all.length, function () {
          var chung = { book: VL.FD.ledger(code, all), flags: VL.FD.rollFlags(code, all) };
          var tb = P.tierTable(code), fc = P.forecast(code, all, chung), hist = P.evHistory(code, all, chung), price = tb.rules.price;
          var out = {
            total: tb.total, pAny: tb.pAny, pNone: tb.pNone, price: price, match: tb.match,
            tiers: tb.tiers.map(function (t, i) { return { name: t.name, jackpot: !!t.jackpot, ways: t.ways, p: t.p, oneIn: t.oneIn, value: fc.values[i], min: t.min || null }; }),
            forecast: fc,
            ev: {
              nominal: P.expectedValue(code, fc.values),
              shared: P.expectedValue(code, fc.values, { tickets: fc.tickets }),
              net: P.expectedValue(code, fc.values, { tickets: fc.tickets, tax: true }),
              breakEven: P.breakEvenJackpot(code, fc.values),
              breakEvenNet: P.breakEvenJackpot(code, fc.values, { tickets: fc.tickets, tax: true })
            },
            multi: [1, 5, 10, 20, 50, 100].map(function (n) {
              return { n: n, cost: n * price, pJackpot: n * tb.tiers[0].p, pAny: 1 - Math.pow(1 - tb.pAny, n), prizes: n * tb.pAny };
            }),
            history: {
              summary: hist.summary,
              series: hist.rows.map(function (r) { return [r.no, Math.round(r.ratio * 1000) / 1000, r.scheduled ? (r.rolldown ? 2 : 1) : 0, r.jackpot, r.tickets, r.date]; })
            },
            cap: tb.rules.cap || null
          };
          if (fc.rolldown) {
            // Kịch bản cho kỳ chia giải: Độc Đắc = mức trước kỳ đó + phần doanh thu của chính kỳ đó cộng vào (đã hoàn hết tiền mồi)
            var before = fc.rollNext ? fc.rollNext.before : Math.max(fc.start[0], tb.rules.rolldown.over), dk = fc.rollNext ? fc.rollNext.tickets : 0;
            out.rollScenarios = [1.5e6, 2e6, 2.5e6, 3e6, 3.5e6, 4e6].concat(dk ? [dk] : []).sort(function (a, b) { return a - b; }).map(function (n) {
              var J = VL.FD.grow(tb.rules, [before], 0, n)[0], a = P.rolldownEV(code, J, n), b = P.rolldownEV(code, J, n, { tax: true });
              return { tickets: n, jackpot: J, ratio: a.ratio, net: b.ratio, pNoJackpot: a.pNoJackpot, expected: n === dk };
            });
            out.rollBefore = before;
          }
          return out;
        });
      });
    },
    // Kiểm chứng công thức xác suất bằng mô phỏng: 1 vé cố định qua nhiều kỳ quay ngẫu nhiên
    '/api/prob-verify': function (q) {
      var code = getGame(q), g = VL.GAMES[code], sims = intParam(q, 'sims', 300000, 1000, 2000000);
      var numbers = []; for (var i = 1; i <= g.nMain; i++) numbers.push(i * Math.floor(g.max / g.nMain));
      var tb = VL.P.tierTable(code), sim = VL.P.simulatePortfolio(code, [{ numbers: numbers, special: 1 }], { sims: sims, seed: intParam(q, 'seed', 7, 1, 1e9) });
      return { sims: sims, tiers: tb.tiers.map(function (t, i) { return { name: t.name, p: t.p, obs: sim.tierMean[i], se: Math.sqrt(t.p * (1 - t.p) / sims) }; }), pAny: tb.pAny, obsAny: sim.pAny, seAny: sim.se };
    },
    // ---- Prediction + Scoring Engine
    '/api/propose': function (q) {
      var code = getGame(q), last = intParam(q, 'last', 0, 0, 100000), game = VL.GAMES[code];
      var strategy = q.get('strategy') || 'rare', weights = null;
      try { weights = q.get('weights') ? JSON.parse(q.get('weights')) : null; } catch (e) { weights = null; }
      return Promise.all([rows(code), insightOrNull(code)]).then(function (r) {
        var d = light(r[0]), ins = r[1], bt = ins && ins.backtest, mains = d.map(function (x) { return x.main; });
        if (last > 0) d = d.slice(-last);
        if (strategy === 'ensemble' && !weights && bt) weights = bt.ensembleWeights;
        var res = VL.G.propose(d, game, {
          strategy: strategy, count: intParam(q, 'count', 5, 1, 50), seed: intParam(q, 'seed', 1, 1, 1e9), weights: weights,
          diversify: q.get('diversify') !== '0', crowdModel: ins && ins.popularity ? ins.popularity.model : null, mains: mains
        });
        var gia = giaTriVe(code, r[0]);
        res.worth = gia ? { avg: gia(), scheduled: gia.scheduled } : null;
        res.sets.forEach(function (s) { s.worth = gia && s.crowd != null ? gia(s.crowd, s.crowdSp) : null; s.rival = s.crowd != null ? VL.P.calm(s.crowd, s.crowdSp, gia && gia.scheduled) : null; });
        res.record = bt ? (bt.strategies.filter(function (s) { return s.id === strategy; })[0] || null) : null;
        res.expected = bt ? bt.expected : null;
        res.exact = VL.P.portfolioExact(code, res.sets);
        res.sim = VL.P.simulatePortfolio(code, res.sets, { sims: 30000, seed: 99 });
        res.nextNo = r[0].length ? r[0][r[0].length - 1].no + 1 : null;
        return res;
      });
    },
    '/api/score': function (q) {
      var code = getGame(q), last = intParam(q, 'last', 0, 0, 100000), game = VL.GAMES[code];
      // Chấm điểm chỉ xét các số chính nên số đặc biệt không bắt buộc (với loại tự chọn số đặc biệt thì tạm lấy 1 để qua bước kiểm tra)
      var spIn = q.get('special') || '', ticket = VL.T.parseTicket(code, game, q.get('numbers'), spIn || (VL.G.isPick(game) ? '1' : ''));
      if (!spIn) ticket.special = null;
      return Promise.all([rows(code), insightOrNull(code)]).then(function (r) {
        var d = light(r[0]), model = r[1] && r[1].popularity ? r[1].popularity.model : null;
        var crowd = model ? VL.POP.crowdFor(model, d.map(function (x) { return x.main; }), game.nMain) : null;
        if (last > 0) d = d.slice(-last);
        var st = VL.G.buildState(game, d), ref = VL.G.reference(st, { crowd: crowd }, 600, 77);
        var out = VL.G.evaluateTicket(st, ticket.numbers, ref, { crowd: crowd });
        out.ticket = ticket;
        out.crowdSp = ticket.special && model && model.special ? model.special[ticket.special - 1] : null;
        var gia = giaTriVe(code, r[0]);
        if (out.crowd != null) out.rival = VL.P.calm(out.crowd, out.crowdSp, gia && gia.scheduled);
        if (gia && out.crowd != null) { out.worth = gia(out.crowd, out.crowdSp); out.worthAvg = gia(); }
        return out;
      });
    },
    // ---- Portfolio Optimization: so sánh 3 cách phân bổ cùng số vé
    '/api/portfolio': function (q) {
      var code = getGame(q), game = VL.GAMES[code], n = intParam(q, 'n', 10, 1, 200), seed = intParam(q, 'seed', 1, 1, 1e9);
      var G = VL.G, F = VL.F, P = VL.P, rnd = VL.M.rng(seed * 7919 + n), k = game.nMain, M = game.max;
      var B = G.isPick(game) ? game.bonusMax : 0, strategy = q.get('strategy') || '';
      return Promise.all([rows(code), insightOrNull(code)]).then(function (r) {
        var ins = r[1], score = null, ds = light(r[0]), gia = giaTriVe(code, r[0]), dem = ins && ins.popularity ? ins.popularity.model.special : null;
        var crowd = ins && ins.popularity ? VL.POP.crowdFor(ins.popularity.model, ds.map(function (x) { return x.main; }), k) : null, quiet = strategy === 'rare' && crowd;
        if (strategy && strategy !== 'random') score = G.scoreOf(G.buildState(game, ds), strategy, { crowd: crowd, weights: ins && ins.backtest ? ins.backtest.ensembleWeights : null });
        // số đặc biệt của các vé phủ rộng: ưu tiên số vắng người thì lấy từ số vắng nhất, còn lại thì lần lượt từng số
        var spThuTu = quiet && dem ? dem.map(function (s, i) { return [s, i + 1]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }) : null;
        var sp0 = B ? Math.floor(rnd() * B) : 0;
        var withSp = function (list, mode) {
          return list.map(function (t, i) { return { numbers: t, special: B ? (mode === 'spread' ? (spThuTu ? spThuTu[i % B] : ((sp0 + i) % B) + 1) : mode === 'same' ? (spThuTu ? spThuTu[0] : sp0 + 1) : 1 + Math.floor(rnd() * B)) : null }; });
        };
        var spread = withSp(quiet ? G.quietTickets(game, crowd, n, rnd, seed > 1 ? 0.6 : 0) : F.optimize(game, n, { score: score, rnd: rnd }), 'spread');
        var random = []; for (var i = 0; i < n; i++) random.push(VL.M.sampleK(M, k, rnd));
        random = withSp(random, 'random');
        // tập trung: n vé đầu của một "bao" nhỏ nhất đủ n tổ hợp (trùng lặp tối đa)
        var N = k; while (VL.S.comb(N, k) < n && N < M) N++;
        var base = score ? G.topK(score, M, N) : VL.M.sampleK(M, N, rnd);
        var focus = withSp(F.bao(base, k, n), 'same');
        var sims = n <= 20 ? 40000 : n <= 60 ? 20000 : 8000;
        var pack = function (id, name, note, tickets) {
          var sim = P.simulatePortfolio(code, tickets, { sims: sims, seed: 4711 }), dong = 0, tien = 0;
          if (crowd) tickets.forEach(function (t) { var c = VL.POP.crowdFactor(crowd, t.numbers), s = t.special && dem ? dem[t.special - 1] : 1; dong += P.calm(c, s, gia && gia.scheduled) / tickets.length; if (gia) tien += gia(c, s); });
          return { id: id, name: name, note: note, tickets: tickets, coverage: F.coverage(game, tickets), exact: P.portfolioExact(code, tickets), sim: sim, rival: crowd ? dong : null, worth: crowd && gia ? tien : null };
        };
        return {
          n: n, cost: n * P.tierTable(code).rules.price, sims: sims, baoSize: N,
          variants: [
            pack('spread', 'Phủ rộng', quiet ? 'Các vé hầu như không trùng nhau, vé nào cũng dùng số vắng người chọn.' : 'Các vé dùng số đều nhau, tránh trùng số và trùng cặp.', spread),
            pack('random', 'Chọn bừa', 'Mỗi vé chọn ngẫu nhiên, không quan tâm vé khác.', random),
            pack('focus', 'Tập trung (bao ' + N + ' số)', 'Mọi vé lấy từ cùng ' + N + ' số nên trùng nhau rất nhiều.', focus)
          ]
        };
      });
    },
    // ---- Lịch sử dự đoán: đối chiếu các bộ số đã lưu với kết quả thật
    '/api/picks': function (q) {
      var picks = []; try { picks = JSON.parse(q.get('data') || '[]'); } catch (e) { picks = []; }
      var codes = picks.map(function (p) { return p.game; }).filter(function (c, i, a) { return VL.GAMES[c] && a.indexOf(c) === i; });
      return Promise.all(codes.map(rows)).then(function (lists) {
        var by = {}; codes.forEach(function (c, i) { by[c] = lists[i]; });
        return picks.filter(function (p) { return by[p.game]; }).map(function (p) {
          var all = by[p.game], d = all.length ? all[p.forNo - all[0].no] : null;
          if (!d || d.no !== p.forNo) return { id: p.id, pending: true };
          var rule = VL.R.rulesAt(p.game, d.date), total = 0, best = -1;
          var sets = p.sets.map(function (s) {
            var m = s.numbers.filter(function (x) { return d.main.indexOf(x) >= 0; }).length;
            var sp = rule.special === 'pool' ? s.numbers.indexOf(d.bonus[0]) >= 0 : rule.special === 'pick' ? s.special === d.bonus[0] : false;
            var ti = VL.T.tierIndex(rule, m, sp), prize = 0;
            if (ti >= 0) { var row = (d.prizes || [])[ti] || []; prize = rule.tiers[ti].jackpot ? VL.R.jackpotTotal(p.game, all, p.forNo - all[0].no, ti) / (VL.R.toInt(row[2]) + 1) : VL.R.toInt(row[3]); total += prize; if (best < 0 || ti < best) best = ti; }
            return { m: m, s: sp, tier: ti >= 0 ? rule.tiers[ti].name : null, prize: prize };
          });
          return { id: p.id, pending: false, date: d.date, main: d.main, bonus: d.bonus, sets: sets, prize: total, best: best >= 0 ? rule.tiers[best].name : null, cost: p.sets.length * rule.price };
        });
      });
    }
  };

  // Trả lời một lời gọi /api/... (dùng chung cho luồng nền và trên trang). Lỗi luôn có .status: 0 = không tải được dữ liệu.
  function answer(url, method) {
    var u = new URL(url, location.href), q = u.searchParams, path = '/api/' + u.pathname.split('/api/').pop();
    if (path === '/api/games' && method === 'GET') {
      return games(true).catch(function () { throw httpError(0, 'Không tải được dữ liệu.'); });
    }
    if (path === '/api/update' && method === 'POST') {
      var before = {};
      (gamesInfo || []).forEach(function (g) { before[g.code] = g.draws; });
      return games(true).then(function (list) {
        var out = {};
        list.forEach(function (g) { out[g.code] = { fetched: Math.max(0, g.draws - (before[g.code] || g.draws)) }; });
        return { ok: true, result: out, log: [] };
      }, function () { throw httpError(0, 'không tải được dữ liệu mới, hãy kiểm tra mạng.'); });
    }
    if (path === '/api/crosscheck' && method === 'POST') {
      return games(true).then(function () {
        if (cross) return cross;
        throw httpError(400, 'Đối chiếu nguồn chỉ chạy được trên máy tính.');
      }, function () { throw httpError(0, 'không tải được dữ liệu.'); });
    }
    if (method === 'GET' && ROUTES[path]) {
      return games(false).then(function () { return ROUTES[path](q); }).catch(function (e) {
        throw e && e.status ? e : httpError(e && e.status === 0 ? 0 : 500, (e && e.message) || 'Lỗi');
      });
    }
    return Promise.reject(httpError(404, 'Không có API này'));
  }

  /* ------------------------------------------------------------ phần chạy trong luồng nền */
  if (NEN) {
    self.onmessage = function (ev) {
      var m = ev.data;
      answer(m.url, m.method).then(function (v) {
        self.postMessage({ id: m.id, ok: true, json: JSON.stringify(v) });
      }, function (e) {
        self.postMessage({ id: m.id, ok: false, status: e.status || 0, error: e.message || String(e) });
      });
    };
    self.postMessage({ ready: true });
    return;
  }

  /* ------------------------------------------------------------ phần chạy trên trang */
  var nen = null, cho = {}, dem = 0; // luồng nền (null: tính ngay trên trang), các lời gọi đang chờ, số thứ tự
  function boNen() { // luồng nền hỏng: tính lại trên trang mọi lời gọi đang chờ
    if (!nen) return;
    try { nen.terminate(); } catch (e) { /* bỏ qua */ }
    nen = null;
    var ds = cho; cho = {};
    Object.keys(ds).forEach(function (id) { tinhTaiCho(ds[id]); });
  }
  try {
    if (typeof Worker !== 'undefined') {
      nen = new Worker('js/worker.js');
      var hen = setTimeout(boNen, 6000); // không thấy tín hiệu sẵn sàng thì coi như máy không chạy được
      nen.onmessage = function (ev) {
        var m = ev.data;
        if (m.ready) { clearTimeout(hen); return; }
        var c = cho[m.id]; if (!c) return;
        delete cho[m.id];
        if (m.ok) c.d.resolve(JSON.parse(m.json));
        else if (m.status === 0) tinhTaiCho(c); // mất mạng: thử lại trên trang, nơi luôn dùng được dữ liệu đã lưu
        else c.d.reject({ status: m.status, responseJSON: { error: m.error } });
      };
      nen.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); clearTimeout(hen); boNen(); };
    }
  } catch (e) { nen = null; }

  function tinhTaiCho(c) {
    setTimeout(function () { // nhường một nhịp cho trang vẽ khung chờ
      answer(c.url, c.method).then(function (v) { c.d.resolve(clone(v)); }, function (e) {
        c.d.reject({ status: e.status == null ? 500 : e.status, responseJSON: { error: e.message || String(e) } });
      });
    }, 15);
  }
  function handle(opts) {
    var c = { url: String(opts.url), method: String(opts.method || opts.type || 'GET').toUpperCase(), d: $.Deferred() };
    if (nen) {
      var id = ++dem; cho[id] = c; nen.postMessage({ id: id, url: new URL(c.url, location.href).href, method: c.method });
      setTimeout(function () { if (cho[id]) boNen(); }, 25000); // iPhone có thể tắt luồng nền khi ứng dụng nằm nền lâu: chờ mãi không trả lời thì tính trên trang
    } else tinhTaiCho(c);
    return c.d.promise();
  }

  window.VLNEN = { Co: function () { return !!nen; } }; // còn luồng nền thì trang mới được tính sẵn trước khi cần tới

  var realAjax = $.ajax;
  $.ajax = function (url, settings) {
    var opts = typeof url === 'string' ? $.extend({ url: url }, settings || {}) : url;
    if (opts && /(^|\/)api\//.test(String(opts.url).split('?')[0])) return handle(opts);
    return realAjax.apply(this, arguments);
  };
})(typeof jQuery === 'undefined' ? null : jQuery);
