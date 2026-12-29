

(function (root) {
  'use strict';
  if (root.KBR) return;
  var OP = /^[→⇒=+\-−–×÷*\/|·—:~<>≤≥＋]$/;
  var DEP2 = /^(이상|이하|미만|초과|이내|이후|이전|전후|안|내|뒤|후|전|때|중|간|째|만|동안|대비|기준|합계|누적|감소|증가|증감|절감|상승|하락|인상|인하|부터|까지|정도|가량|경과|적음|많음|넘게|넘는|넘음|차감|공제|가산|추가|부담|납부|한도|단위|상당)(은|는|이|가|을|를|에|의|로|도|만|과|와|부터|까지|에서|으로|임|인|한|시|분)*[,.)」]*$/;
  var DEP1 = /^(안|내|뒤|후|전|때|중|간|시|분|것|수|등|뿐|만큼|채|바|데|적|함|됨|임|대로|때문)(은|는|이|가|을|를|에|의|로|도|만|과|와|부터|까지|에서|으로|임|인)*[,.)」]*$/;
  var PRE = /^(약|총|연|월|매|각|및|또는|혹은|그|이|본|동|제|당해|해당|최대|최소|모든|위|아래|안|못|다른|같은|즉|단|다만|더|덜|꼭|첫|두|세|네|한|전|현|신|구|주|상기)$/;
  var NOGO = /(신고|재고|보고|광고|최고|참고|창고|사고|원고|잔고|국고|경고|권고|예고|측면|표면|대면|장면|반면|지면|수면|서면|전면|후면)$/;
  function word(t, i, d) { var s = i, e = i; if (d < 0) { while (s > 0 && t[s - 1] !== ' ') s--; } else { while (e < t.length && t[e] !== ' ') e++; } return t.slice(s, e); }
  function wc(a, b) {
    var A = a.replace(/[)\]」]+$/, ''), par = A !== a;
    if (/^\(?(?:\d{4}|\d{1,2})\.$/.test(a) && /^\d{1,2}\./.test(b)) return 200;
    if (/^(?:[①-⑳㉠-㉻ⓐ-ⓩ]|\d{1,2}[.)]|[가-하]\.|[-•※▪□△])$/.test(a)) return 120;
    if (/[.?!;]$/.test(a) && !/\d\.$/.test(a)) return 0;
    if (/신고,$/.test(a) && /^납부/.test(b)) return 14;
    if (/,$/.test(a)) return /^§/.test(b) && /^[(]?§/.test(a) ? 4 : 0.5;
    if (/\d[억만조천]$/.test(a) && /^\d/.test(b)) return 200;
    if (/^[①-⑳]/.test(b) && b.length < 3 && !/[§조항호\d]$/.test(a)) return 1.5;
    if (OP.test(b)) return b === ':' ? 70 : b === '—' || b === '→' || b === '⇒' ? 2 : b === '=' ? 4 : b === '/' || b === '|' ? 6 : 3.5;
    if (OP.test(a)) return a === ':' ? 6 : a === '—' ? 8 : a === '/' || a === '|' ? 3 : a === '=' ? 9 : 26;
    if (/^[)\]」,.%]/.test(b)) return 150;
    if (/(?:^|[(「])§?[\d,.~]+$/.test(A) && /^(?:[가-힣]{1,2}|%|원|㎡)/.test(b) && b.length <= 4) return 60;
    if (/\d[^\s\d]{0,3}$/.test(A) && DEP2.test(b)) return 60;
    if (PRE.test(a)) return 45;
    if (/^(및|또는|혹은|그리고|다만|단)$/.test(b)) return 3;
    if (DEP1.test(b)) return 42;
    if (/(법|령|규칙|규정|조특법|통칙)$/.test(A) && /^(§|제\d|\d|시행령|부칙)/.test(b)) return 45;
    if (/(§[^\s]*|[조항호])$/.test(A) && /^(§|제\d|\d+[조항호]|[①-⑳])/.test(b)) return 40;
    if (/^(없|있|않|아니|아님|못)/.test(b)) return 30;
    if (/^(경우|기준|대비|이상|이하|미만|초과|이내|이후|이전|합계)/.test(b)) return 20;
    if (par) return 5;
    if (A.length > 1 && !NOGO.test(A)) {
      if (/(하면|이면|으면|되면|라면|하고|되고|이고|하며|되며|이며|으며|지만|으나|므로|하여|되어|어서|아서|는데|거나|려면|도록|로서|면서|해도|니까)$/.test(A)) return 1.5;
      if (/(면|고|며)$/.test(A)) return 3;
      if (/(의|한|된|할|될|하는|되는|있는|없는|받은|던)$/.test(A)) return 16;
      if (/[은는]$/.test(A)) return 4;
      if (/(에서|에게|부터|까지|으로|로)$/.test(A)) return 6;
      if (/[을를]$/.test(A)) return 9;
      if (/[이가에와과도]$/.test(A)) return 8;
      if (/(시|때|후|전)$/.test(A) && A.length > 2) return 5;
    }
    return /^[\d△]/.test(b) ? 17 : 12;
  }
  function groups(t) { var S = [], G = [], C = { ')': '(', ']': '[', '」': '「', '）': '（' }; for (var i = 0; i < t.length; i++) { var c = t[i]; if ('([「（'.indexOf(c) >= 0) S.push([c, i]); else if (C[c]) { for (var k = S.length - 1; k >= 0; k--) if (S[k][0] === C[c]) { G.push({ s: S[k][1], e: i, q: c === '」' }); S.length = k; break; } } } return G; }
  
  function core(t, cw, W, N) {
    var n = t.length, X = [0], i, k, j; for (i = 0; i < n; i++) X.push(X[i] + cw[i]);
    var G = groups(t); G.forEach(function (g) { g.fit = X[g.e + 1] - X[g.s] <= W; g.mid = g.e - g.s <= 12 && /^\s?[가-힣A-Za-z\d]/.test(t.slice(g.e + 1)); g.sm = g.e - g.s <= 5 || /^[(\[][\d,.%~\s억만원년개월+−△-]*[)\]]$/.test(t.slice(g.s, g.e + 1)); });
    var inG = function (p) { var c = 0; G.forEach(function (g) { if (p > g.s && p <= g.e) c = Math.max(c, g.q ? (g.fit ? 18 : 6) : g.fit ? (g.e - g.s < 0.6 * n ? 32 : 14) : 5); }); return c; };
    var gAt = {}; G.forEach(function (g) { if (!g.q) gAt[g.s] = g; });
    var P = [{ a: 0, b: 0, c: 0 }], add = function (a, b, c) { P.push({ a: a, b: b, c: c + inG(b) }); };
    for (i = 1; i < n; i++) { var c = t[i], p = t[i - 1];
      if (c === ' ') { if (p === ' ') continue; var e = i; while (e < n && t[e] === ' ') e++; if (e >= n) break;
        if (gAt[e]) add(i, e, gAt[e].sm ? 10 : OP.test(p) ? 9 : gAt[e].mid ? 8 : 1); else { var a = word(t, i, -1), b = word(t, e, 1); add(i, e, wc(a, b)); } i = e; continue; }
      if (p === ' ') continue;
      if (gAt[i] && '([「→=+×'.indexOf(p) < 0) add(i, i, /[A-Za-z]/.test(p) ? 60 : gAt[i].sm ? 28 : /\d$/.test(p) ? 6 : gAt[i].mid ? 9 : 2);
      else if (p === ',' && !/\d/.test(c)) add(i, i, 1);
      else if (c === '→') add(i, i, 5); else if (/[→=+×÷·\/]/.test(p) && !/\d/.test(c)) add(i, i, 14); else if (p === '/' || p === '~') add(i, i, 40);
    }
    P.push({ a: n, b: n, c: 0 });
    
    var Q = [P[0]]; for (i = 1; i < P.length; i++) { var s0 = P[i - 1].b, e0 = P[i].a; if (X[e0] - X[s0] > W) for (j = s0 + 1; j < e0; j++) { var u = t[j - 1], v = t[j]; Q.push({ a: j, b: j, c: /[\d,.]/.test(u) && /[\d,.%]/.test(v) || /[A-Za-z]/.test(u) && /[A-Za-z]/.test(v) ? 300 : /[,.)」%]/.test(v) || /[(「§]/.test(u) ? 220 : 100 }); } Q.push(P[i]); }
    P = Q; var m = P.length, INF = 1e9, lc = function (x, y, last) { var w = X[y] - X[x]; if (w > W) return w - W < 1e-9 ? 0 : INF; if (last) { var z = t.slice(x, y).replace(/\s/g, '').length, r = w / W; return z <= 3 ? 25 : r < 0.1 ? 18 : r < 0.18 ? 7 : 0; } var s = (W - w) / W, z2 = 0; G.forEach(function (g) { if (!g.fit && !g.q && g.s > x && g.s < y && y <= g.e) z2 = 11; }); return 12 * s * s + (s > 0.5 ? 24 * (s - 0.5) : 0) + z2; };
    for (;; N++) { var F = [[]], B = [[]]; for (i = 0; i < m; i++) F[0][i] = i ? INF : 0; var best = INF, bk = 0;
      for (k = 1; k <= N; k++) { F[k] = []; B[k] = []; for (j = 0; j < m; j++) { F[k][j] = INF; if (!j) continue; for (i = j - 1; i >= 0; i--) { if (X[P[j].a] - X[P[i].b] > W + 1e-9) break; if (F[k - 1][i] >= INF) continue; var cs = F[k - 1][i] + lc(P[i].b, P[j].a, j === m - 1) + P[j].c; if (cs < F[k][j]) { F[k][j] = cs; B[k][j] = i; } } }
        if (F[k][m - 1] + (k - 1) * 0.01 < best) { best = F[k][m - 1] + (k - 1) * 0.01; bk = k; } }
      if (best < INF || N > n) break; }
    if (best >= INF) return null;
    var R = []; j = m - 1; for (k = bk; k > 0; k--) { i = B[k][j]; R.unshift([P[i].b, P[j].a]); j = i; }
    R.cost = best; return R;
  }
  var WM = root.WeakMap ? new root.WeakMap() : null;
  function cwOf(K, t, fs, b) { var M = WM && WM.get(K); if (!M) { M = {}; if (WM) WM.set(K, M); } var key = fs + (b ? 'b' : 'r'), C = M[key] || (M[key] = {}), o = []; for (var i = 0; i < t.length; i++) { var c = t[i]; if (C[c] == null) C[c] = K.w(c, fs, b); o.push(C[c]); } return o; }
  function log(t, w, a, b) { if (root.__KBRLOG) root.__KBRLOG.push({ t: t, w: w, a: a, b: b }); }
  
  function wrap(K, old, t, fs, b, w) {
    t = String(t == null ? '' : t); if (t.indexOf('\n') >= 0) { var o = []; t.split('\n').forEach(function (p) { if (p.trim()) o = o.concat(wrap(K, old, p, fs, b, w)); }); return o.length ? o : ['']; }
    var L = old.call(K, t, fs, b, w); if (L.length < 2) return L;
    try { var s = t.replace(/\s+/g, ' ').trim(), cw = cwOf(K, s, fs, b), R = core(s, cw, w + 0.02, L.length); if (R && K.kbrMore && R.cost > 18) { var R2 = core(s, cw, w + 0.02, L.length + 1); if (R2 && R2.cost + 12 < R.cost) R = R2; }
      if (!R) return L; var N = R.map(function (q) { return s.slice(q[0], q[1]); }); if (N.join('').replace(/\s/g, '') !== s.replace(/\s/g, '')) return L; log(s, w, L, N); return N; } catch (e) { return L; } }
  
  function runs(K, R, fs, w, max, allB) {
    var s = '', own = [], cw = []; R.forEach(function (r, i) { var t = String(r.t == null ? '' : r.t).replace(/\s+/g, ' '); if (!t) return; if (/ $/.test(s) && t[0] === ' ') t = t.slice(1); if (!s) t = t.replace(/^ /, ''); cw = cw.concat(cwOf(K, t, fs, allB || !!r.b)); for (var k = 0; k < t.length; k++) own.push(i); s += t; });
    if (!s) return null; var Q = core(s, cw, w, max || 1); if (!Q) return null; log(s, w, null, Q.map(function (q) { return s.slice(q[0], q[1]); }));
    return Q.map(function (q) { var L = []; for (var i = q[0]; i < q[1]; i++) { var z = L[L.length - 1]; if (z && z.i === own[i]) z.t += s[i]; else L.push({ i: own[i], t: s[i], b: allB || !!R[own[i]].b, col: R[own[i]].col }); } L.forEach(function (z) { delete z.i; }); return L; }); }
  function patch(P) { if (!P || P.__kbr) return; P.__kbr = 1; var old = P.wrap; P.wrap = function (t, fs, b, w) { return wrap(this, old, t, fs, b, w); }; }
  
  function fix(K, R, fs, w, lines, allB) { if (!lines || lines.length < 2) return lines; try { var q = runs(K, R, fs, w, lines.length, allB); return q && q.length <= lines.length ? q : lines; } catch (e) { return lines; } }
  
  function split(doc, t, w, L) { if (!L || L.length < 2 || /\n/.test(t)) return L; try { var s = String(t).replace(/\s+/g, ' ').trim(), C = {}, cw = s.split('').map(function (c) { return C[c] == null ? (C[c] = doc.getTextWidth(c)) : C[c]; }), R = core(s, cw, w + 1e-6, L.length); return R && R.length <= L.length ? R.map(function (q) { return s.slice(q[0], q[1]); }) : L; } catch (e) { return L; } }
  root.KBR = { fix: fix, split: split, core: core, wrap: wrap, runs: runs, patch: patch };
})(typeof window !== 'undefined' ? window : this);

(function (root) {
  'use strict';
  if (root.SP2R) return;
  var SP2R = root.SP2R = { themes: {}, outs: {}, extra: [], BRAND: null };
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function $(id) { return document.getElementById(id); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  
  var USED;
  function K(k, root2) { var e = (root2 || document).querySelector('[data-k="' + k.replace(/"/g, '\\"') + '"]'); if (!e) return null; var o = { k: k, t: clean(e.textContent), won: e.getAttribute('data-won') }; if (USED) USED.push(o); return o; }
  function KS(prefix, root2) { return [].slice.call((root2 || document).querySelectorAll('[data-k^="' + prefix + '"]')).map(function (e) { return e.getAttribute('data-k'); }).filter(function (k) { return !/~/.test(k); }); }
  function leaf(cell) { var out = []; (function walk(n) { if (n.nodeType === 3) { var s = n.textContent.replace(/\s+/g, ' ').trim(); if (s) out.push(s); return; } if (n.nodeType !== 1 || /^(SCRIPT|STYLE|svg)$/i.test(n.tagName)) return; var blk = /^(DIV|BR|SMALL|P|LI)$/.test(n.tagName); if (blk && out.length && out[out.length - 1] !== '\n') out.push('\n'); for (var i = 0; i < n.childNodes.length; i++) walk(n.childNodes[i]); if (blk) out.push('\n'); })(cell);
    return out.join(' ').replace(/ ?\n ?/g, '\n').replace(/\n+/g, '\n').replace(/^\n|\n$/g, '').trim(); }
  function tbl(t) { if (!t) return null; var rows = [].slice.call(t.rows).map(function (r) { var a = []; [].slice.call(r.cells).forEach(function (c) { a.push(String(leaf(c) || '').replace(/\s*·\s*/g, ', ').replace(/해마다/g, '매년'));    for (var i = 1; i < (c.colSpan || 1); i++) a.push(''); }); return a; }); if (USED) [].slice.call(t.querySelectorAll('[data-k]')).forEach(function (e) { USED.push({ k: e.getAttribute('data-k'), t: clean(e.textContent), won: e.getAttribute('data-won'), tbl: 1 }); }); return rows.length ? rows : null; }
  function tblOf(scope, k) { if (!scope) return null; return [].slice.call(scope.querySelectorAll('table')).filter(function (t) { return !!t.querySelector('[data-k^="' + k + '"]'); })[0] || null; }
  function tp(n) { return document.querySelector('#res .tp[data-tp="' + n + '"]'); }
  function busy() { var r = $('res'); return !r || /계산 중/.test(r.innerText || ''); }
  function waitIdle(ms) { var t0 = Date.now(); return (function loop() { if (!busy()) return sleep(300).then(function () { return busy() ? loop() : true; }); if (Date.now() - t0 > ms) return Promise.resolve(false); return sleep(300).then(loop); })(); }
  function curTab() { var b = document.querySelector('#zTab [aria-pressed="true"]'); return b ? +b.getAttribute('data-v') : 0; }
  function hasBuy(S) { return !!(S.g2 && S.g2.open && (S.g2.evs || []).some(function (e) { return e.verb === 'buy' && +e.value > 0; })); }
  var RN = { me: '본인', spouse: '배우자', child: '자녀', inlaw: '자녀 배우자', grand: '손자녀', parent: '부모', sibling: '형제자매', other: '그 밖', corp: '가족 법인' };
  function gather() {
    var UI = root.ISV2_UI; if (!UI) return Promise.reject(new Error('화면이 아직 준비 안 됐어요'));
    var S0 = UI.state(), t0 = curTab(), buy = hasBuy(S0), D = { used: [] }; USED = D.used;
    var step = function (n) { UI.tab(n); var key = n === 3 ? 'p3.sel.base' : n === 1 ? 'now.total' : ''; return sleep(500).then(function () { return waitIdle(90000); }).then(function (ok) { if (!ok || !key) return ok; var t1 = Date.now(); return (function w() { if (document.querySelector('[data-k="' + key + '"]') && !busy()) return true; if (Date.now() - t1 > 10000) return true; return sleep(300).then(w); })(); }).then(function (ok) { if (!ok) throw new Error((n === 3 ? '③ 절감 플랜' : n === 2 ? '② 사고팔기' : '① 지금 모습') + ' 계산이 아직 안 끝났어요 — 잠시 뒤 다시'); }); };
    return step(1).then(function () { readNow(D); return buy ? step(2).then(function () { readBuy(D); }) : null; })
      .then(function () { return step(3); }).then(function () { readP3(D); readBase(D); USED = null;
        if (t0 && t0 !== 3) UI.tab(t0 === 2 && !buy ? 1 : t0); return D; }, function (e) { USED = null; throw e; });
  }
  function readBase(D) {
    var UI = root.ISV2_UI, S = UI.state(), R = UI.result ? UI.result() : null, made = new Date();
    D.title = S.title || ''; D.sample = !!(S.title && /^예시/.test(S.title)); D.date = S.date; D.made = made.getFullYear() + '-' + String(made.getMonth() + 1).padStart(2, '0') + '-' + String(made.getDate()).padStart(2, '0');
    var dec = (S.people || []).filter(function (p) { return p.id === S.decedent; })[0] || S.people[0], T = UI.recv && UI.recv.targets ? UI.recv.targets() : [];
    var heirs = R && R.heirs && R.heirs.list ? R.heirs.list.map(function (h) { return h.id || h.who; }) : [];
    D.dec = dec ? (dec.name || RN[dec.rel]) : '피상속인';
    D.ppl = (S.people || []).map(function (p) { return { id: p.id, name: p.name || RN[p.rel], rel: p.rel, of: p.of, lab: RN[p.rel] || p.rel, age: p.age === '' || p.age == null ? '' : +p.age, alive: p.alive !== false, dec: p.id === S.decedent, recv: T.indexOf(p.id) >= 0, heir: heirs.indexOf(p.id) >= 0 }; });
    D.recvNames = D.ppl.filter(function (p) { return p.recv; }).map(function (p) { return p.name; });
    var st = (S.assets || []).filter(function (a) { return a.kind === 'stock' && +a.value > 0; });
    D.stock = st.length ? st.map(function (a) { var k = K('now.a.' + a.id); return { id: a.id, name: a.name || '비상장주식', val: k, shares: +a.shares > 0 ? +a.shares : null, sv: !!(a.sv && a.sv.on) }; }) : null;
    var asm = [], seen = {}; [].slice.call(document.querySelectorAll('#res details')).some(function (d) { var sm = d.querySelector('summary'); if (sm && /^가정\(모르는 칸에 넣은 값\)/.test(sm.textContent.trim())) { [].slice.call(d.querySelectorAll('li')).forEach(function (li) { var s = clean(li.textContent); if (!seen[s]) { seen[s] = 1; asm.push(s); } }); return true; } return false; });
    D.asm = asm;
  }
  function readNow(D) {
    var c = tp(1); if (!c) return; var N = D.now = {};
    ['total', 'inh', 'acqI', 'instI', 'dec', 'fam', 'tax2', 'sum12', 'hold', 'propT', 'jbsT'].forEach(function (k) { N[k] = K('now.' + k, c); });
    N.head = clean((c.querySelector('.gx-h') || {}).textContent || '');
    N.assets = tbl(tblOf(c, 'now.a.')); N.holdT = tbl(tblOf(c, 'now.prop.')); N.steps = tbl(tblOf(c, 'now.st.')); N.sumT = tbl(tblOf(c, 'now.inh2'));
    N.stK = KS('now.st.', c).filter(function (k) { return /^now\.st\.\d+$/.test(k); }).map(function (k) { return K(k, c); });
    N.g = KS('now.g.', c).map(function (k) { return K(k, c); });
    N.ad = KS('now.ad.', c).map(function (k) { return K(k, c); });
    N.hint = [].slice.call(c.querySelectorAll('.hint')).map(function (e) { return clean(e.textContent); });
    var hs = [].slice.call(c.querySelectorAll('.gx-st')).map(function (e) { return clean(e.textContent); }).filter(function (s) { return /^상속인/.test(s); })[0] || '';
    N.heirTxt = (N.hint.filter(function (s) { return /상속인 .*법정상속분/.test(s); })[0] || '').replace(/^상속개시일 [^·]+· /, '');
  }
  function readBuy(D) {
    var c = tp(2); if (!c) return; var B = D.buy = {};
    var S = root.ISV2_UI.state(), ev = (S.g2.evs || []).filter(function (e) { return e.verb === 'buy' && +e.value > 0; })[0] || {};
    B.ex = !!ev.ex; B.kind = ev.kind; B.name = ev.name || ({ bldg: '상가', house: '주택', land: '토지', officetel: '오피스텔' }[ev.kind] || '부동산');
    var hs = [].slice.call(c.querySelectorAll('.gx-h')).map(function (e) { return clean(e.textContent); }); B.head = hs.filter(function (s) { return /누가 사면/.test(s); })[0] || '';
    B.best = K('b2.best', c); B.cmp = tbl(tblOf(c, 'b2.t.'));
    B.f = KS('b2.f.', c).map(function (k) { return [k.slice(5), K(k, c)]; });
    B.inh = [5, 10, 15, 20, 25, 30].map(function (n) { return K('b2.db.inh.' + n, c); }); B.net = [5, 10, 15, 20, 25, 30].map(function (n) { return K('b2.db.net.' + n, c); });
    B.pl = [['취득세', 'pl.acq'], ['보유세', 'pl.hold'], ['그 밖 세금, 이자', 'pl.other'], ['상속세 증감', 'pl.inh'], ['남는 재산 증감', 'pl.rest'], ['이 매입의 손익', 'pl.tot']].map(function (x) { return [x[0], K(x[1], c)]; }).filter(function (x) { return x[1]; });
    B.now = K('g2.now', c); B.g2t = tbl(tblOf(c, 'g2.dec')); B.total = K('g2.total', c);
    B.hint = [].slice.call(c.querySelectorAll('.hint')).map(function (e) { return clean(e.textContent); });
  }
  function readP3(D) {
    var c = $('cP3'), S = root.ISV2_UI.state(), q = S.p3 || {}, P = D.p3 = {}; if (!c) return;
    P.n = q.n; P.mode = q.mode; P.head = clean((c.querySelector('.gx-h') || {}).textContent || '');
    P.cap = clean((c.querySelector('.p3t-cap') || {}).textContent || ''); P.how = (P.cap.match(/방법 : (.+?)(?: 최적과 같음)?(?: · |$)/) || [])[1] || '';
    P.two = !!c.querySelector('[data-act=p3Two][aria-pressed=true]');
    P.sel = { base: K('p3.sel.base', c), cust: K('p3.sel.cust', c), opt: K('p3.sel.opt', c), optD: K('p3.sel.d.opt', c), optN: clean((c.querySelector('#p3S3 .o small') || {}).textContent || '') };
    P.line = {}; ['b', 'o', 'c'].forEach(function (s) { P.line[s] = [5, 10, 15, 20, 25, 30].map(function (y) { var e = c.querySelector('[data-k="p3.ln.' + s + '.' + y + '"]'); var w = e && e.getAttribute('data-won'); return w != null && w !== '' ? +w : null; }); });
    P.base = [5, 10, 15, 20, 25, 30].map(function (y) { return K('p3.base.' + y, c); });
    P.fam = KS('p3.f.', c).map(function (k) { return [k.slice(5), K(k, c)]; });
    P.total = K('p3.total', c); P.all2 = K('p3.all2', c); P.tax2 = K('p3.tax2', c); P.best = K('p3.best', c);
    P.rkT = tbl(c.querySelector('.p3-rk table') || tblOf(c, 'p3.rk.')); if (P.rkT) P.rkT = P.rkT.map(function (r) { return r.map(function (x) { return String(x).replace(/\s*⚠/g, '').replace(/\s*1위와 0\.5% 이내/, ''); }); });
    P.rkM = [].slice.call((tblOf(c, 'p3.rk.') || document.createElement('table')).rows).slice(1).map(function (r) { var e = r.querySelector('[data-k^="p3.rk."]'); return e ? e.getAttribute('data-k').replace(/^p3\.rk2?\./, '').replace(/~.*$/, '') : ''; });
    P.cmp = tbl(c.querySelector('table.gx-cmp')); P.sch = tbl(c.querySelector('table.gx-sch')); P.rd = tbl(c.querySelector('table.gx-rd'));
    P.g = KS('p3.g.', c).filter(function (k) { return /\.sum$/.test(k); }).map(function (k) { return [k.slice(5, -4), K(k, c)]; });
    P.gN = K('p3.g.@inh.grp', c);
    var m = P.mode === 'cust' && q.how ? q.how : P.rkM[0] || ''; P.m = m; P.d = m ? [5, 10, 15, 20, 25, 30].map(function (y) { return K('p3.d.' + m + '.' + y, c); }) : [];
    P.st = [].slice.call(c.querySelectorAll('.gx-st')).map(function (e) { var s = e.querySelector('small'), b = e.querySelector('b'); return [s ? clean(s.textContent) : '', b ? clean(b.textContent) : '']; });
    var de = c.querySelector('.p3t-cap ~ .p3-dep, .p3t-cap ~ .p3hid .p3-dep'); P.dep = (de ? clean(de.innerText || de.textContent) : '').replace(/갚음/g, '상환').replace(/갚을 돈/g, '상환 자금').replace(/\s+/g, ' ');   
    P.hint = [].slice.call(c.querySelectorAll('.hint')).map(function (e) { return clean(e.textContent); });
    P.asset = (P.head.split('—')[1] || '').replace(/이 재산 하나만 넘길 때|고른 재산 \d+개/, '').trim();
    var pf = c.querySelector('[data-act=p3Focus][aria-pressed=true]'), cbE = c.querySelector('#p3Combo');
    P.tgt = pf ? clean(pf.textContent) : P.asset;
    P.items = [].slice.call(c.querySelectorAll('table.p3m tbody tr')).map(function (r) { var b = r.cells[2].querySelector('b'), d = r.cells[2].querySelector('div'); return [clean((r.cells[0].querySelector('button') || {}).textContent), clean((r.cells[0].querySelector('.hint') || {}).textContent).replace(/^.* 몫 /, ''), clean(r.cells[1].textContent), b ? clean(b.textContent) : '—', d ? clean(d.textContent).replace(/^▼/, '△').replace(/^▲/, '+') : '—']; });
    P.combo = K('p3.combo', c); P.comboB = K('p3.combo.base', c); P.comboT = cbE && cbE.firstChild ? clean(cbE.firstChild.textContent) : '';
    P.comboD = cbE ? clean((cbE.querySelector('.dn, .up') || {}).textContent || '').replace(/[()]/g, '').replace(/^▼/, '△').replace(/^▲/, '+') : '';
  }
  SP2R.gather = gather;

  
  function T(x) { return x && x.t ? x.t : '—'; }
  function V(x) { return x && x.won != null && x.won !== '' ? +x.won : 0; }
  function neg(t) { return String(t || '').replace(/^[−-]\s?/, '△').replace(/^▼\s?/, '△'); }
  function hi(t) { return { t: t, hi: true }; }
  function famName(id, D) { var p = (D.ppl || []).filter(function (x) { return x.id === id; })[0]; return p ? p.name : id === '@inh' ? '상속인 연대' : /^C\d+$/.test(id) ? '새 법인' : id; }
  
  function shortStep(lab) { var L = String(lab || '').split('\n'), h = L[0].trim();
    if (/일괄공제/.test(h)) return h + '(기초공제 + 인적공제, 5억 중 큰 금액)';
    if (/배우자상속공제/.test(h)) return h + '(실제 상속분, 법정상속분 한도 · 5억 ~ 30억)';
    if (/금융재산상속공제/.test(h)) return h + '(순금융재산 20%, 2억 한도)';
    if (/장례비용/.test(h)) return h.replace(/\(모름 → 최소 500만원\)/, '(최소 500만)');
    return h; }
  
  function words(o) { var f = function (t) { return t.replace(/그 순간 세[액금]/g, '취득 시 세액').replace(/오늘 상속 때 세금 합/g, '현재 상속개시 시 세액 합계').replace(/상속 때\)/g, '상속개시 시)').replace(/상속 때(?![가-힣])/g, '상속개시 시').replace(/오늘 상속/g, '현재 상속').replace(/^오늘(?= |$)/g, '현재').replace(/오늘 상속세/g, '현재 상속세').replace(/\(지금\)/g, '(현재)').replace(/1차 지금/g, '1차 즉시').replace(/이 매입의 손익/g, '신규 취득 손익').replace(/이전 몫/g, '이전분').replace(/받은 몫/g, '수증분').replace(/(^|[^\d])20(\d{2})\.(\d{1,2})\.(\d{1,2})(?!\d)/g, function (m, a, y, mo, d) { return a + y + '. ' + (+mo) + '. ' + (+d) + '.'; })      .replace(/못 삼,? /g, '취득 불가, ').replace(/(\S)\s+·\s+(\S)/g, '$1, $2').replace(/계산 엔진 값/g, '계산 값').replace(/계산 엔진/g, '계산').replace(/엔진 최적 방법/g, '최적 방법').replace(/엔진 최적/g, '최적 방법').replace(/엔진 값/g, '계산 값'); };
    return (function walk(x) { if (typeof x === 'string') return f(x); if (Array.isArray(x)) { for (var i = 0; i < x.length; i++) x[i] = walk(x[i]); return x; } if (x && typeof x === 'object' && !x.nodeType && !(typeof x.k === 'string' && 'won' in x)) {    for (var k in x) if (Object.prototype.hasOwnProperty.call(x, k) && k !== 'won' && k !== 'k') x[k] = walk(x[k]); } return x; })(o); }
  function plan(D, opt) {
    opt = opt || {}; var P = D.p3 || {}, N = D.now || {}, B = D.buy, n = P.n, pages = [], chs = [];
    var ch = function (title) { var c = { no: String(chs.length + 1).padStart(2, '0'), title: title }; chs.push(c); pages.push({ divider: c }); return c; };
    var pg = function (c, o) { o.chap = c; pages.push(o); return o; };
    var two = P.two ? '2차 상속 포함' : '이번 상속까지', mname = P.how || '엔진 최적 방법', selV = P.mode === 'cust' && P.sel.cust ? P.sel.cust : P.sel.opt || P.sel.cust;
    var dN = (P.d || [])[[5, 10, 15, 20, 25, 30].indexOf(+n)] || null;
    
    var SUM1 = { type: 'table', head: ['장', '장 이름', '핵심 결론'], rows: [], align: ['c', 'l', 'l'] };
    var c1 = ch('핵심 요약'), kids = P.g.filter(function (g) { return g[0] !== '@inh'; });
    var bars1 = [{ lab: '현상유지', txt: T(P.sel.base) + '(기준)', v: V(P.sel.base) }];
    if (P.sel.cust) bars1.push({ lab: '고객 선택 : ' + mname, txt: T(P.sel.cust) + (dN && P.mode === 'cust' ? '(' + neg(dN.t) + ')' : ''), v: V(P.sel.cust), hi: true });
    if (P.sel.opt) bars1.push({ lab: '엔진 최적' + (P.mode !== 'cust' ? ' : ' + mname : P.sel.optN ? ' : ' + P.sel.optN : ''), txt: T(P.sel.opt) + (dN && P.mode !== 'cust' ? '(' + neg(dN.t) + ')' : P.sel.optD ? neg(P.sel.optD.t.replace(/^\(/, '')).replace(/^/, '(') : ''), v: V(P.sel.opt), hi: P.mode !== 'cust' });
    pg(c1, { title: '핵심 요약', concl: [{ t: '오늘 상속개시 시 세액 합계 ' + T(N.total) + ' → ' + n + '년 후 현상유지 ' + T(P.sel.base) + ' / ' }, hi((P.mode === 'cust' ? '고객 선택 ' : '최소 세부담 = ') + mname + ', ' + T(selV) + (dN && dN.t && dN.t !== '—' ? '(' + neg(dN.t) + ')' : ''))],
      kf: [],   
      blocks: [SUM1, { type: 'bars', title: n + '년 후 상속개시 · 세금, 이자 합(' + two + ')', rows: bars1 },
        { type: 'note', lines: ['이전 대상 = ' + (P.items && P.items.length > 1 ? P.items.map(function (x) { return x[0]; }).join(', ') + (P.combo ? '(합산 세금, 이자 합 ' + T(P.combo) + ', ' + (P.comboD || '') + ')' : '') + ' · 위 막대 = ' + P.tgt + ' 단독' : P.tgt || '—'), '세액 = 계산 엔진(상속세, 증여세, 양도소득세, 취득세, 보유세, 법인세) 값 그대로', '세금, 이자 합 = 이전 시 세액 + 보유기간 보유세, 소득세 + 상속개시 시 상속세' + (P.two ? ' + 2차 상속세' : '') + ' + 대출이자(순위 기준)', '가정 = 부록 「가정 및 조건」 표'] }] });
    
    var c2 = ch('현황'), decP = (D.ppl || []).filter(function (p) { return p.dec; })[0];
    var heirN = (D.ppl || []).filter(function (p) { return p.heir; }).length;
    pg(c2, { title: '가족 구성 및 수증자', concl: [{ t: '피상속인 ' + D.dec + (D.recvNames.length ? ', 수증자 ' + D.recvNames.join(', ') : '') + (N.heirTxt ? ' / ' : '') }, hi(N.heirTxt ? N.heirTxt.replace(/\(법정상속분\)/, '') + '(법정상속분)' : '')],
      kf: [['피상속인', D.dec], ['상속인', heirN ? heirN + '명' : '—'], ['수증자', D.recvNames.length ? D.recvNames.length + '명' : '—', 1, D.recvNames.join(', ')]],
      blocks: [{ type: 'tree', ppl: D.ppl }, { type: 'table', head: ['구분', '이름', '관계', '나이', '상속인', '수증자'], rows: (D.ppl || []).map(function (p) { return [p.dec ? '피상속인' : p.rel === 'corp' ? '법인' : '가족', p.name, p.lab, p.age === '' ? '—' : p.age + '세', p.heir ? '○' : '', p.recv ? '○' : '']; }), merge: [0], align: ['c', 'l', 'l', 'c', 'c', 'c'] }] });
    if (N.assets) { var A = N.assets, body = A.slice(1).filter(function (r) { return !/^합계/.test(r[0]); });
      pg(c2, { title: '현재 자산', concl: [{ t: '가족 전체 재산 ' + T(N.fam).replace(/가족 전체$/, '') + ' / ' }, hi('피상속인 ' + D.dec + ' 몫 ' + T(N.dec))],
        kf: [['피상속인 몫 재산', T(N.dec), 1], ['가족 전체 재산', T(N.fam).replace(/가족 전체$/, '')]],
        blocks: [{ type: 'stack', title: '피상속인 몫 재산 구성', items: (N.ad || []).map(function (x, i) { return { lab: (body[i] || [''])[0].split('\n')[0], txt: x.t, v: V(x) }; }) },
          { type: 'table', head: ['재산', '평가 근거, 명의', '평가액', D.dec + ' 몫'], rows: body.map(function (r) { var L = r[0].split('\n'); return [L[0], L.slice(1).join(', '), r[1], r[2]]; }), align: ['l', 'l', 'r', 'r'], fs: 12 }] }); }
    if (N.holdT) pg(c2, { title: '사람별 보유세', concl: [{ t: '매년 보유세(재산세 + 종합부동산세) 가족 합 ' }, hi(T(N.hold))], kf: [['보유세 가족 합(1년)', T(N.hold), 1], ['재산세 합', T(N.propT)], ['종합부동산세 합', T(N.jbsT)]],
      blocks: [{ type: 'table', title: '사람별 보유세(1년)', head: N.holdT[0], rows: N.holdT.slice(1), align: ['l', 'r', 'r', 'r'], hiLast: true }] });
    
    var c3 = ch('상속세');
    if (N.steps) { var sR = N.steps, get = function (re) { var r = sR.filter(function (x) { return re.test(x[0]); })[0]; return r ? r[1] : '—'; };
      pg(c3, { title: '오늘 상속개시 시 상속세 산출 구조', concl: [{ t: '상속재산가액 ' + get(/^상속재산가액/) + ' → 과세표준 ' + get(/^=?\s*과세표준/) + ' → ' }, hi('납부할 세액 ' + get(/납부할 세액/))],
        kf: [['상속재산가액', get(/^상속재산가액/)], ['과세표준', get(/^=?\s*과세표준/)]   , ['납부할 세액', get(/납부할 세액/), 1]],
        blocks: [{ type: 'wf', rows: sR.filter(function (r) { return !/^고지/.test(r[0]) && !/세율/.test(r[0]); }).map(function (r) { var h = r[0].split('\n')[0]; return { lab: shortStep(r[0]).replace(/^[−=×]\s*/, ''), txt: r[1], kind: /^=/.test(h) ? 'sub' : /^−/.test(h) ? 'minus' : /^×/.test(h) ? 'rate' : 'total' }; }), vals: N.stK },
          { type: 'note', lines: ['세율 = ' + get(/세율/), '상속세 = 상속인별 상속받은 비율로 연대납부'] }] }); }
    if (N.g && N.g.length) pg(c3, { title: '상속개시 시점별 예상 상속세', concl: [{ t: '오늘 상속개시 시 상속세 ' + T(N.g[0]) + ' → 10년 후 ' + T(N.g[2]) + ' / ' }, hi('시가 상승, 순저축 누적 → 상속세 증가')],
      kf: [['오늘 상속세', T(N.g[0])], ['10년 후 상속세', T(N.g[2]), 1], ['1차 + 2차 상속세', T(N.sum12), 0, N.tax2 ? '2차 상속세 ' + T(N.tax2) : '']],
      blocks: [{ type: 'line', title: '현상유지 시 상속개시 시점별 상속세', xs: N.g.map(function (x) { var y = +x.k.split('.').pop(); return y ? y + '년 후' : '오늘'; }), series: [{ name: '상속세(현상유지)', vals: N.g.map(V), txt: N.g.map(T), main: true }], h: 2.3 },
        N.sumT ? { type: 'table', head: ['오늘 상속개시 시 세목', '세액'], rows: N.sumT, align: ['l', 'r'], hiLast: true } : null,
      ].filter(Boolean) });
    
    var c4 = ch('이전 플랜 비교'), tg = P.tgt ? ' : ' + P.tgt : '';
    if (P.items && P.items.length > 1 && P.combo) pg(c4, { title: '이전 대상 재산 합산 결과', concl: [{ t: '재산 ' + P.items.length + '개 합산, 세금, 이자 합 ' + T(P.combo) + ' / ' }, hi('현상유지 ' + T(P.comboB) + ' 대비 ' + (P.comboD || '—'))],
      kf: [['합산 세금, 이자 합', T(P.combo), 1], ['현상유지 세금, 이자 합', T(P.comboB)], ['현상유지 대비', P.comboD || '—']],
      blocks: [{ type: 'table', title: '재산별 단독 이전 시 최적 방법', head: ['재산', '평가액', '방법, 이전 비율', '세금, 이자 합', '현상유지 대비'], rows: P.items, align: ['l', 'r', 'l', 'r', 'r'], fs: 12 }, { type: 'table', title: '합산 최소안', head: ['이전 순서와 방법', '세금, 이자 합', '현상유지 대비'], rows: [[P.comboT, T(P.combo), P.comboD || '—']], align: ['l', 'r', 'r'], fs: 12 }, { type: 'note', lines: ['합산 = 한 안에 함께 넣어 재계산한 값(재산별 절감액의 단순 합계 아님)', '다음 쪽부터 = ' + P.tgt + ' 단독 이전 기준'] }] });
    if (P.rkT) { var rk = P.rkT, hd = rk[0], iT = hd.indexOf('합계'), i2 = hd.indexOf('2차 포함 합'), iB = hd.indexOf('순위 기준 합'), iG = hd.indexOf('증여세'), iR = hd.indexOf('순위 기준 합'), iV = iR > 0 ? iR : P.two && i2 > 0 ? i2 : iT, vLab = iR > 0 ? '세금, 이자 합' : '세액 합계';
      var kidTxt = kids.length ? kids.map(function (g) { return famName(g[0], D) + ' ' + T(g[1]); }).join(', ') : '';
      var decId = ((D.ppl || []).filter(function (p) { return p.dec; })[0] || {}).id, rcv = kids.filter(function (g) { return g[0] !== decId; }), dT = P.mode !== 'cust' || P.rkM[0] === P.m ? dN : P.sel.optD ? { t: P.sel.optD.t.replace(/[()]/g, '') } : null; kidTxt = rcv.map(function (g) { return famName(g[0], D) + ' ' + T(g[1]); }).join(', ');    var iK = P.rkM.indexOf(P.m);    var rows4 = rk.slice(1).map(function (r, i) { return { lab: r[0].replace(/^\d+\.\s*/, ''), txt: (iB > 0 ? r[iB] : r[iV]) + (i === iK && kidTxt && kidTxt.length < 26 ? '(' + kidTxt + ')' : ''), v: 0, raw: iB > 0 ? r[iB] : r[iV], hi: i === 0 }; });
      rows4.unshift({ lab: '현상유지', txt: T(P.sel.base) + '(기준)', raw: T(P.sel.base) });
      var wide = hd.length > 10, wT = null; if (wide) { var hs = [hd.slice()].concat(rk.slice(1).map(function (r, i) { var a = r.slice(); if (i === iK && iG > 0 && kidTxt) a[iG] += '\n(' + kidTxt + ')'; return a; })); wT = { head: ['세목'].concat(hs.slice(1).map(function (r) { return r[0]; })), rows: hd.slice(1).map(function (h, j) { return [h === '2차 포함 합' ? '2차 포함 합계' : h].concat(hs.slice(1).map(function (r) { return r[j + 1]; })); }).filter(function (r) { return r.slice(1).some(function (x) { return x && x !== '—'; }); }) }; }   
      var nt4 = { type: 'note', lines: ['증여세 = 수증자 증여세 합계(사전증여, 특정법인 증여의제 포함)', '괄호 = 수증자가 상속개시 전까지 내는 세액(증여세, 취득세 등), 남은 증여세 연부연납분 = 상속개시 시 납부'] };
      pg(c4, { title: '방법별 ' + vLab + ' 순위' + tg, concl: [{ t: '1순위 ' + (rows4[1] ? rows4[1].lab : '—') + ', ' + vLab + ' ' + (rows4[1] ? rows4[1].raw : '—') + ' / ' }, hi('현상유지 ' + T(P.sel.base) + ' 대비 ' + (dT ? neg(dT.t) : '—'))],
        kf: hd.length > 8 && !wide ? [] : [['1순위 ' + vLab, rows4[1] ? rows4[1].raw : '—', 1, rows4[1] ? rows4[1].lab : ''], ['현상유지 ' + vLab, T(P.sel.base)]],   
        blocks: [{ type: 'bars', title: n + '년 후 상속개시 · ' + two, rows: rows4, parse: true },
          wide ? null : { type: 'table', head: hd.map(function (h) { return h === '순위 · 방법' ? '순위, 방법' : h === '2차 포함 합' ? '2차 포함\n합계' : h; }), rows: rk.slice(1).map(function (r, i) { var a = r.slice(); if (i === iK && iG > 0 && kidTxt) a[iG] = a[iG] + (kidTxt.length > 14 ? rcv.map(function (g) { return '\n(' + famName(g[0], D) + ' ' + T(g[1]) + ')'; }).join('') : '\n(' + kidTxt + ')'); return a; }),    align: hd.map(function (h, i) { return i ? 'r' : 'l'; }), fs: 12 },
          wide ? null : nt4].filter(Boolean) });
      if (wT) pg(c4, { title: '방법별 세목별 세액' + tg, concl: [{ t: n + '년 후 상속개시, ' }, hi('1순위 ' + (rows4[1] ? rows4[1].lab + ' ' + rows4[1].raw : '—'))], kf: [], blocks: [{ type: 'table', head: wT.head, rows: wT.rows, align: wT.head.map(function (h, i) { return i ? 'r' : 'l'; }), fs: 12, hiLast: true, pad: wT.rows.length > 11 ? 0.045 : 0.08 }, nt4] }); }
    if (P.cmp) pg(c4, { title: '상속개시 시점별 현상유지 대비 세액' + tg, concl: [{ t: '현상유지 세금, 이자 합 ' + T(P.base[0]) + '(5년 후) → ' + T(P.base[5]) + '(30년 후) / ' }, hi(mname + ' ' + n + '년 후 ' + (dN ? neg(dN.t) : '—'))],
      kf: [[n + '년 후 현상유지', T(P.sel.base)], [n + '년 후 ' + (P.mode === 'cust' ? '고객 선택' : '엔진 최적'), T(selV), 1]],
      blocks: [{ type: 'line', title: '세금, 이자 합(' + two + ') 시점별', xs: ['5년 후', '10년 후', '15년 후', '20년 후', '25년 후', '30년 후'], series: [{ name: '현상유지', vals: P.line.b, txt: P.base.map(T), col: 'sub' }].concat(P.line.c.some(function (v) { return v != null; }) ? [{ name: '고객 선택', vals: P.line.c, col: 'red', main: P.mode === 'cust' }] : []).concat([{ name: '엔진 최적', vals: P.line.o, main: P.mode !== 'cust', mark: [5, 10, 15, 20, 25, 30].indexOf(+n), markTxt: T(selV) }]), h: 2.1 },
        { type: 'table', head: P.cmp[0].map(function (h) { return h.replace(' · ', ', '); }), rows: P.cmp.slice(1).filter(function (r) { return r.slice(1).some(function (x) { return x && x !== '—'; }); }).map(function (r) { return r.map(function (x, i) { return i ? String(x || '').replace(/^[−-]\s*(?=\d)/, '△').replace(/^\+\s+/, '+') : x; }); }), align: P.cmp[0].map(function (h, i) { return i ? 'r' : 'l'; }), hiRow: 0 }] });
    if (P.rd) pg(c4, { title: '회차별 이전 및 수증자 납부액' + tg, concl: [{ t: (P.cap.match(/회차[^·]*/) || [''])[0] || '회차별 이전 몫, 수증자 납부세액' }], kf: P.g.slice(0, 3).map(function (g, i) { return [famName(g[0], D) + ' 상속개시 전 납부', T(g[1]), i === 0]; }),
      blocks: [{ type: 'table', head: P.rd[0].map(function (h) { return h.replace(/ · /g, ', '); }), rows: P.rd.slice(1), align: P.rd[0].map(function (h, i) { return i ? 'c' : 'l'; }), fs: 12 },
        { type: 'note', lines: ['받은 몫 = 회차별 수증자 지분, 낼 세금 = 그 회차 증여세(양도 시 양도소득세)', '가진 돈 = 수증자 자금출처(보유 현금 + 연 소득 누적)'] }] });
    if (P.sch) pg(c4, { title: '수증자별 연도별 납부 일정' + tg, concl: [{ t: (kids.length ? '상속개시 전 납부 ' : '') + kids.map(function (g) { return famName(g[0], D) + ' ' + T(g[1]); }).join(', ') + (P.gN ? ' / ' : '') }, hi(P.gN ? '상속인 연대납부 ' + T(P.gN) : '')],
      kf: P.g.slice(0, 3).map(function (g, i) { return [famName(g[0], D) + (g[0] === '@inh' ? '' : ' 상속개시 전 납부'), T(g[1]), i === 0]; }),
      blocks: [{ type: 'table', head: P.sch[0], rows: P.sch.slice(1).map(function (r) { return r.map(function (x, i) { return i ? x : x.replace(' · 상속', '(상속)'); }); }), align: P.sch[0].map(function (h, i) { return i ? 'c' : 'l'; }), fs: 12 },
        { type: 'note', lines: ['칸 = 그 해 납부세액, 세목 · 상속개시 칸 = 상속세, 상속 취득세 분담액', '연부연납 = 상속세, 증여세 2천만 초과 시 신청(가산금 = 세액 합계 포함)'].concat(P.dep ? [P.dep] : []) }] });
    if (P.fam && P.fam.length) pg(c4, { title: (P.mode === 'cust' ? '고객 선택' : '엔진 최적') + ' 방법 세목 구성' + tg, concl: [{ t: mname + ' 세액 합계 ' + T(P.total) + (P.all2 ? ' / ' : '') }, hi(P.all2 ? (P.two ? '2차 상속 포함 ' : '참고 : 2차 상속 포함 ') + T(P.all2) : '')],
      kf: (P.two ? [['세액 합계(이번 상속까지)', T(P.total)], ['2차 상속세', T(P.tax2)], ['2차 상속 포함 합계', T(P.all2), 1]] : [['세액 합계(이번 상속까지)', T(P.total), 1], ['참고 : 2차 상속세', T(P.tax2)]]).concat(V(selV) !== V(P.two && P.all2 ? P.all2 : P.total) ? [['세금, 이자 합', T(selV)]] : []),
      blocks: [{ type: 'bars', title: '세목별 세액', rows: P.fam.map(function (f) { return { lab: f[0], txt: T(f[1]), v: V(f[1]) }; }) }, { type: 'note', lines: ['세목 = 이전 시 세액 + 보유기간 보유세, 소득세 + 상속개시 시 상속세, 상속 취득세, 연부연납 가산금' + (P.two && V(P.tax2) > 0 ? ' + 2차 상속세' : '')] }] });
    
    if (B && B.cmp) { var c5 = ch('신규 취득 비교'), ex = B.ex ? '예시 : ' : '', bc = B.cmp, ws = bc.slice(1).map(function (r) { return r[0]; }), yi = bc[0].indexOf(n + '년 후');
      var tt = [['상속개시 시점'].concat(ws)].concat(bc[0].slice(1).map(function (y, j) { return [y].concat(bc.slice(1).map(function (r) { return (r[j + 1] || '').replace(/\n/g, ' '); })); }));
      pg(c5, { title: ex + '신규 취득 매입 주체별 세액 합계 — ' + B.name, concl: [{ t: ex + n + '년 후 상속개시 시 ' + (ws[0] || '') + ' ' + (yi > 0 ? bc[1][yi] : '—') + ' / ' }, hi('세액 합계 최소 ' + T(B.best))],
        kf: [['취득 시 세액(취득세)', T(B.now)]],   
        blocks: [{ type: 'bars', title: n + '년 후 상속개시 · 매입 주체별', rows: bc.slice(1).map(function (r) { var t = yi > 0 ? r[yi] : ''; return { lab: r[0], txt: t.replace(/\n/g, ', '), raw: t.split('\n')[0], hi: t.split('\n')[0] === T(B.best) }; }), parse: true },
          { type: 'table', head: tt[0], rows: tt.slice(1), align: tt[0].map(function (h, i) { return i ? 'r' : 'l'; }), hiRow: [5, 10, 15, 20, 25, 30].indexOf(+n) },
          { type: 'note', lines: ['개인 매입, 가족 공동 매입, 법인 매입 = 같은 줄 비교', '취득 불가 = 매입 주체 자금(보유 현금 + 대출 한도) 부족'] }] });
      if (B.f.length) pg(c5, { title: ex + '신규 취득 세목 구성', concl: [{ t: ex + '세액 합계 최소 ' }, hi(T(B.best))], kf: [], blocks: [{ type: 'bars', title: '세목별 세액(세액 합계 최소 주체)', rows: B.f.map(function (f) { return { lab: f[0], txt: T(f[1]), v: V(f[1]) }; }) }] });
      if (B.pl.length) pg(c5, { title: ex + '이 매입의 손익', concl: [{ t: ex + '매입 시 가족 순자산 증감(세액, 이자 차감 후) ' }, hi(T(B.pl[B.pl.length - 1][1]))], kf: [['이 매입의 손익', T(B.pl[B.pl.length - 1][1]), 1], ['그 순간 세액', T(B.now)]],
        blocks: [{ type: 'wf', rows: B.pl.map(function (x, i) { return { lab: x[0], txt: T(x[1]), kind: i === B.pl.length - 1 ? 'sub' : /^[+]/.test(T(x[1])) ? 'plus' : 'minus' }; }), vals: B.pl.map(function (x) { return x[1]; }), signed: true },
          B.g2t ? { type: 'table', head: ['구분', '매입 전', '매입 후', '차이'], rows: B.g2t.slice(1), align: ['l', 'r', 'r', 'r'], hiLast: true } : null].filter(Boolean) });
      if (B.inh.some(Boolean)) pg(c5, { title: ex + '상속세, 상속재산 차이 — 매입 안 할 때 대비', concl: [{ t: ex + n + '년 후 상속세 ' + T(B.inh[[5, 10, 15, 20, 25, 30].indexOf(+n)]) + ', 상속재산 ' }, hi(T(B.net[[5, 10, 15, 20, 25, 30].indexOf(+n)]))],
        blocks: [{ type: 'line', title: '매입 안 할 때 대비 차이(0 = 같음)', xs: ['5년 후', '10년 후', '15년 후', '20년 후', '25년 후', '30년 후'], series: [{ name: '상속세 차이', vals: B.inh.map(V), txt: B.inh.map(T), col: 'red' }, { name: '상속재산 차이', vals: B.net.map(V), txt: B.net.map(T), main: true }], zero: true, h: 2.6 },
          { type: 'note', lines: ['상속재산 = 상속재산가액 − 채무(대출, 임대보증금)'] }] }); }
    
    var c6 = ch('실행 일정');
    if (P.sch) { var yrs = P.sch[0].slice(1), rows6 = [];
      yrs.forEach(function (y, j) { P.sch.slice(1).forEach(function (r) { var v = r[j + 1]; if (!v) return; var L = v.split('\n'); rows6.push([y, r[0].replace(' · 상속', '(상속)'), L.slice(1).join(', ') || '—', L[0]]); }); });
      pg(c6, { title: '실행 및 신고, 납부 일정' + (P.tgt ? ' : ' + P.tgt : ''), concl: [{ t: (P.st && P.st.length ? P.st.map(function (s) { return s[0] + ' ' + s[1]; }).join(', ') : mname + ' 실행') + ' → ' }, hi('신고, 납부 ' + rows6.length + '건')],
        blocks: [{ type: 'table', head: ['시기', '납부자', '세목', '납부세액'], rows: rows6, merge: [0], align: ['c', 'l', 'l', 'r'] },
          { type: 'note', lines: ['증여세 신고기한 = 증여일이 속하는 달의 말일부터 3개월', '상속세 신고기한 = 상속개시일이 속하는 달의 말일부터 6개월', '양도소득세 예정신고기한 = 양도일이 속하는 달의 말일부터 2개월'] }] }); }
    if (D.asm && D.asm.length) { var seenA = {}, ar = D.asm.map(asmRow).filter(function (r) { var k = r.join('|'); if (seenA[k]) return false; seenA[k] = 1; return true; }).sort(function (a, b) { return CATS.indexOf(a[0]) - CATS.indexOf(b[0]); });
      pg(c6, { title: '가정 및 조건', concl: [{ t: '입력하지 않은 칸 ' + D.asm.filter(function (t) { return pmK(t) < 0; }).length + '개 = 가정값으로 계산 / ' }, hi('세법 = 각 연도 세법 반영')], blocks: [{ type: 'table', head: ['구분', '항목', '가정'], rows: ar, merge: [0], align: ['c', 'l', 'l'], fs: 12, widths: [0.12, 0.33, 0.55] }] }); }
    
    (SP2R.extra || []).forEach(function (f) { try { f(D, { ch: ch, pg: pg, T: T, V: V, hi: hi, opt: opt }); } catch (e) { if (root.console) console.warn(e); } });
    
    chs.slice(1).forEach(function (c) { var q = pages.filter(function (x) { return x.chap === c && x.concl; })[0]; SUM1.rows.push([c.no, c.title, q ? q.concl.map(function (r) { return r && r.t || ''; }).join('').replace(/\s*\/\s*$/, '') : '—']); });
    return { D: D, pages: pages, chs: chs };
  }
  var PMK = ['배우자', '임대료', '대출 이자율', '자녀 총급여', '가업 주식 분할', '연부연납 가산금', '상속세 범위', '배우자 상속분', '이전 비율', '임대소득 필요경비', '건강보험료', '대출 이자', '순위 기준'];
  function pmK(t) { var i = String(t).indexOf(' = '); return i > 0 && PMK.indexOf(String(t).slice(0, i)) >= 0 ? i : -1; }
  var CATS = ['적용 전제', '상속, 증여', '재산', '소득, 자금', '세법, 보유세', '그 밖'];
  function asmRow(t) { var pi = pmK(t); if (pi > 0) return ['적용 전제', String(t).slice(0, pi), String(t).slice(pi + 3)]; t = String(t).replace(/해마다/g, '매년').replace(/^(.+?)은 (.+?) 밖으로 봄(.*)$/, '$1 = $2 제외$3'); var m = String(t).match(/^(.{2,40}?)\s*(?:=|→|:)\s*(.+)$/), lab = m ? m[1] : t, val = m ? m[2] : '';
    var sh = function (x) { x = x.split(' · ')[0].replace(/\s*\([^()]*§[^()]*\)/g, '').replace(/\s*(?:[가-힣]+법(?: 시행령| 시행규칙)?\s*)?§\s*[\d의①-⑳~§, ]+/g, ''); var o2 = (x.match(/\(/g) || []).length - (x.match(/\)/g) || []).length; while (o2-- > 0) x += ')';    x = x.replace(/\([^()]{22,}\)/g, '').replace(/\s*\(\s*\)/g, '').replace(/\s+/g, ' ').trim(); return x.length > 64 ? x.slice(0, 62).replace(/[\s,(]+[^\s,(]*$/, '') + ' …' : x; };
    if (!val) { var wd = String(t).split(' '); return [cat(t), wd.slice(0, 2).join(' ').replace(/[(,].*$/, ''), sh(t)]; } return [cat(lab + ' ' + val), sh(lab).replace(/\([^()]{16,}\)/g, ''), sh(val)]; }
  function cat(s) { return /상속|증여|유류분|배우자|사건|합산/.test(s.slice(0, 14)) ? '상속, 증여' : /세법|종부세|재산세|보유세|세부담|공정시장|세액공제/.test(s.slice(0, 16)) ? '세법, 보유세' : /소득|자금|가진 돈|대출|현금|이자|임대료|임대 비용/.test(s.slice(0, 16)) ? '소득, 자금' : /시가|취득가액|보증금|토지|산 값|상가|재산/.test(s) ? '재산' : '그 밖'; }
  SP2R.plan = plan;

  
  var PW = 10.833, PH = 7.5, LHR = 1.3, MIN = 12;
  function lh(fs) { return fs * LHR / 72; }
  function engine(K, TH) {
    var C = TH.col;
    function wrap(t, fs, b, w) { return K.wrap(String(t == null ? '' : t), fs, b, w); }
    function tl(L, x, y, fs, b, col, al, w) { L.forEach(function (s, i) { K.t(s, al === 'right' ? x + (w || 0) : al === 'center' ? x + (w || 0) / 2 : x, y + i * lh(fs), fs, b, col, al); }); }
    var B = {};
    B.kpi = function (s, w) { var n = s.items.length, gap = 0.18, bw = (w - gap * (n - 1)) / n, hh = 0, L = s.items.map(function (it) { var a = wrap(it.lab, 12, false, bw - 0.3), sub = it.sub ? wrap(it.sub, 12, false, bw - 0.3) : []; var h = 0.16 + a.length * lh(12) + 0.06 + lh(22) + (sub.length ? 0.04 + sub.length * lh(12) : 0) + 0.16; hh = Math.max(hh, h); return [a, sub]; });
      return { h: hh, draw: function (x, y) { s.items.forEach(function (it, i) { var bx = x + i * (bw + gap), q = L[i]; K.rect(bx, y, bw, hh, C.panel); K.rect(bx, y, bw, 0.04, it.hi ? C.acc : C.ink);
        tl(q[0], bx + 0.15, y + 0.16, 12, false, C.sub); var yy = y + 0.16 + q[0].length * lh(12) + 0.06; K.t(it.txt, bx + 0.15, yy, K.fit(it.txt, bw - 0.3, 22, true), true, it.hi ? C.acc : C.ink); if (q[1].length) tl(q[1], bx + 0.15, yy + lh(22) + 0.04, 12, false, C.sub); }); } }; };
    B.title = function (t, w) { return { h: lh(13) + 0.08, cap: 1, draw: function (x, y) { K.rect(x, y + 0.06, 0.08, 0.08, C.acc); K.t(t, x + 0.16, y, 13, true, C.ink); } }; };
    function parseWon(t) { var s = String(t || '').replace(/,/g, ''), m = s.match(/([−-])?\s*(\d+(?:\.\d+)?)억(?:\s*(\d+)만)?|([−-])?\s*(\d+(?:\.\d+)?)만|([−-])?\s*(\d+)원/); if (!m) return 0; if (m[2]) return (+m[2]) * 1e8 + (m[3] ? +m[3] * 1e4 : 0); if (m[5]) return +m[5] * 1e4; return +m[7] || 0; }
    B.bars = function (s, w) { var rows = s.rows.map(function (r) { return Object.assign({}, r, { v: r.v || parseWon(r.raw || r.txt) }); }), lw = Math.min(3.4, Math.max.apply(null, rows.map(function (r) { return K.w(r.lab, 12, true); }).concat([1])) + 0.2), tw = Math.min(3.6, Math.max.apply(null, rows.map(function (r) { return K.w(r.txt, 12, true); }).concat([0.6])) + 0.15), bw = w - lw - tw, mx = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.v); }).concat([1])), rh = 0.36, tt = s.title ? B.title(s.title, w) : null;
      return { h: (tt ? tt.h + 0.06 : 0) + rows.length * rh, flex: 0, draw: function (x, y) { if (tt) { tt.draw(x, y); y += tt.h + 0.06; } rows.forEach(function (r, i) { var yy = y + i * rh, L = r.lab; K.t(K.clip(L, lw - 0.15, 12, true), x, yy + 0.06, 12, true, r.hi ? C.acc : C.body); var bl = s.noBar ? 0 : Math.max(0.03, bw * Math.abs(r.v) / mx);
          if (!s.noBar) K.rect(x + lw, yy + 0.07, bl, rh - 0.14, r.hi ? C.acc : i === 0 && rows.length > 1 && /기준/.test(r.txt) ? C.bar2 : C.bar); K.t(r.txt, x + lw + bl + 0.1, yy + 0.06, 12, true, r.hi ? C.acc : C.body); }); } }; };
    B.stack = function (s, w) { var it = s.items.filter(function (x) { return x.v > 0; }), tot = it.reduce(function (a, x) { return a + x.v; }, 0) || 1, tt = s.title ? B.title(s.title, w) : null, pal = [C.ink, C.acc, C.bar2, C.sub, C.line, C.red];
      var leg = it.map(function (x) { return x.lab + ' ' + x.txt; }), lwid = leg.map(function (t) { return K.w(t, 12, false) + 0.5; }), rows = 1, cx = 0; lwid.forEach(function (lw2) { if (cx + lw2 > w) { rows++; cx = 0; } cx += lw2; });
      return { h: (tt ? tt.h + 0.06 : 0) + 0.42 + 0.1 + rows * lh(12) + 0.04, draw: function (x, y) { if (tt) { tt.draw(x, y); y += tt.h + 0.06; } var xx = x; it.forEach(function (q, i) { var ww = w * q.v / tot; K.rect(xx, y, ww, 0.42, pal[i % pal.length]); xx += ww; });
        var lx = x, ly = y + 0.52; it.forEach(function (q, i) { if (lx + lwid[i] > x + w) { lx = x; ly += lh(12); } K.rect(lx, ly + 0.05, 0.16, 0.12, pal[i % pal.length]); K.t(leg[i], lx + 0.24, ly, 12, false, C.body); lx += lwid[i]; }); } }; };
    B.note = function (s, w) { var L = s.lines.map(function (t) { return wrap(String(t).replace(/\s*·\s*/g, ', ').replace(/해마다/g, '매년'), 12, false, w - 0.45); }), n = L.reduce(function (a, q) { return a + q.length; }, 0);
      return { h: n * lh(12) + 0.24, nt: 1, draw: function (x, y) { K.rect(x, y, w, n * lh(12) + 0.24, C.panel); K.rect(x, y, 0.04, n * lh(12) + 0.24, C.acc); var yy = y + 0.12; L.forEach(function (q) { K.rect(x + 0.15, yy + lh(12) / 2 - 0.03, 0.05, 0.05, C.sub); tl(q, x + 0.3, yy, 12, false, C.body); yy += q.length * lh(12); }); } }; };
    
    B.table = function (s, w) { var fs = Math.max(MIN, s.fs || 12), hd = s.head, rows = s.rows, nc = hd.length, pad = s.pad || 0.08, al = s.align || [];
      rows = rows.map(function (r) { var a = r.slice(0, nc).map(function (t) { return typeof t === 'string' ? t.replace(/\s*·\s*/g, ', ').replace(/해마다/g, '매년') : t; }); while (a.length < nc) a.push(''); return a; });   
      var nat = []; for (var j = 0; j < nc; j++) nat[j] = Math.max.apply(null, [hd[j]].concat(rows.map(function (r) { return r[j]; })).map(function (t) { return Math.max.apply(null, String(t || '').split('\n').map(function (ln) { return K.w(ln, fs, j === 0); }).concat([0])); })) + pad * 2 + 0.02;
      var ws; if (s.widths) ws = s.widths.map(function (f) { return f * w; }); else { var sum = nat.reduce(function (a, b) { return a + b; }, 0); if (sum <= w) ws = nat.map(function (v) { return v + (w - sum) / nc; }); else { 
        var AM = /[−\-△▼▲+]?\d[\d,]*(?:\.\d+)?(?:억|만원|만|원|%|년|명|개|주)?/g, mn = [];
        for (var j2 = 0; j2 < nc; j2++) { var m0 = 0.5; [hd[j2]].concat(rows.map(function (r) { return r[j2]; })).forEach(function (t, ri) { String(t || '').split(/[\s\n]+/).forEach(function (wd) { if ((ri === 0 || j2 === 0) && wd.length <= 6) m0 = Math.max(m0, K.w(wd, fs, true)); }); (String(t || '').match(AM) || []).forEach(function (tk) { m0 = Math.max(m0, K.w(tk, fs, j2 === 0 || ri === 0)); }); (String(t || '').match(/\([^()\n]{1,24}\)/g) || []).forEach(function (pg2) { var pw = K.w(pg2, fs, false); if (pw <= 1.7) m0 = Math.max(m0, pw); }); }); mn[j2] = Math.min(nat[j2], m0 + pad * 2 + 0.02); }
        ws = nat.slice(); var over = ws.reduce(function (a, b) { return a + b; }, 0) - w, slack = ws.reduce(function (a, v, j3) { return a + (v - mn[j3]); }, 0);
        if (slack >= over) ws = ws.map(function (v, j3) { return v - over * (v - mn[j3]) / slack; }); else { var ms = mn.reduce(function (a, b) { return a + b; }, 0); ws = mn.map(function (v) { return v * w / ms; }); } } }
      var cellL = function (t, j, b) { return String(t || '').split('\n').reduce(function (a, p) { return a.concat(p ? wrap(p, fs, b, ws[j] - pad * 2) : ['']); }, []); };
      var HL = hd.map(function (t, j) { return cellL(t, j, true); }), hh = Math.max.apply(null, HL.map(function (L) { return L.length; })) * lh(fs) + pad * 2;
      var M = (s.merge || []), span = rows.map(function () { return []; }); M.forEach(function (j) { for (var i = 0; i < rows.length;) { var k = i + 1; while (k < rows.length && rows[k][j] && rows[k][j] === rows[i][j] && M.filter(function (m) { return m < j; }).every(function (m) { return span[k][m] === 0 || rows[k][m] === rows[i][m]; })) k++; span[i][j] = k - i; for (var q = i + 1; q < k; q++) span[q][j] = 0; i = k; } });
      var RL = rows.map(function (r, i) { return r.map(function (t, j) { return cellL(t, j, j === 0); }); }), rh = RL.map(function (L, i) { return Math.max.apply(null, L.map(function (q, j) { return M.indexOf(j) >= 0 && span[i][j] !== 1 ? 1 : q.length; })) * lh(fs) + pad * 2; });
      M.forEach(function (j) { rows.forEach(function (r, i) { var sp = span[i][j]; if (sp > 1) { var need = RL[i][j].length * lh(fs) + pad * 2, have = 0; for (var q = 0; q < sp; q++) have += rh[i + q]; if (need > have) rh[i + sp - 1] += need - have; } }); });
      function mk(from, to, cont) { var H = hh + rh.slice(from, to).reduce(function (a, b) { return a + b; }, 0);
        return { h: H, nRows: to - from, rowsCut: function (k) { var cut = from + k; if (cut <= from || cut >= to) return null; return [mk(from, cut, cont), mk(cut, to, true)]; },
          draw: function (x, y) { K.rect(x, y, w, hh, C.headFill); var xx = x; HL.forEach(function (L, j) { var yy = y + (hh - L.length * lh(fs)) / 2; tl(L, xx + pad, yy, fs, true, C.headTxt, al[j] === 'r' ? 'right' : al[j] === 'c' ? 'center' : 'left', ws[j] - pad * 2); xx += ws[j]; });
            var yy0 = y + hh, Y = [yy0]; for (var i = from; i < to; i++) Y.push(Y[Y.length - 1] + rh[i]);
            for (i = from; i < to; i++) { var r = rows[i], yA = Y[i - from], isHi = s.hiRow === i || (s.hiLast && i === rows.length - 1) || /^(합계|총부담)/.test(r[0]); if (isHi) K.rect(x, yA, w, rh[i], C.hiFill); else if ((i - from) % 2 === 1 && !M.length) K.rect(x, yA, w, rh[i], C.zebra);
              xx = x; for (var j = 0; j < nc; j++) { var mg = M.indexOf(j) >= 0, sp = mg ? span[i][j] : 1; if (sp === 0 && i > from) { xx += ws[j]; continue; }
                var endI = i + 1; if (mg) { endI = i + 1; while (endI < to && span[endI][j] === 0) endI++; } var hA = Y[endI - from] - yA, L = RL[i][j];
                if (mg && endI - i > 1) { K.rect(xx, yA, ws[j], hA, C.w); }
                var ty = mg ? yA + (hA - L.length * lh(fs)) / 2 : yA + pad; tl(L, xx + pad, ty, fs, j === 0 || isHi, isHi ? C.ink : C.body, mg ? 'center' : al[j] === 'r' ? 'right' : al[j] === 'c' ? 'center' : 'left', ws[j] - pad * 2);
                if (mg) K.line(xx + ws[j], yA, xx + ws[j], yA + hA, C.line, 0.5); xx += ws[j]; }
              K.line(x + (M.length ? M.reduce(function (a, j) { return a + (span[i + 1] && span[i + 1][j] === 0 ? ws[j] : 0); }, 0) : 0), Y[i - from + 1], x + w, Y[i - from + 1], C.line, 0.5); }
            K.line(x, y + H, x + w, y + H, C.ink, 0.8); } }; }
      return mk(0, rows.length, false); };
    
    B.line = function (s, w) { var H = s.h || 2.4, tt = s.title ? B.title(s.title, w) : null, ser = s.series.filter(function (q) { return q.vals.some(function (v) { return v != null; }); }), ext = (tt ? tt.h + 0.06 : 0) + 0.3 + lh(12) + 0.1;
      return { h: ext + H, flex: 1, minH: ext + 1.5, shrink: function (d) { H -= d; this.h = ext + H; }, draw: function (x, y) { if (tt) { tt.draw(x, y); y += tt.h + 0.06; } var x0 = x + 0.1, x1 = x + w - 0.1, y0 = y + 0.3, y1 = y + H, all = [].concat.apply([], ser.map(function (q) { return q.vals.filter(function (v) { return v != null; }); })), mx = Math.max.apply(null, all.concat([0])), mn = Math.min.apply(null, all.concat([0])); if (mx === mn) mx = mn + 1; var pd = (mx - mn) * 0.14; mx += pd; mn -= pd;
        var X = function (i) { return x0 + (x1 - x0) * (i + 0.5) / s.xs.length; }, Y = function (v) { return y1 - (y1 - y0) * (v - mn) / (mx - mn); };
        K.line(x0, y1, x1, y1, C.line, 0.6); var SEG = [[x0, y1, x1, y1]]; if (mn < 0) { K.line(x0, Y(0), x1, Y(0), C.sub, 0.8); SEG.push([x0, Y(0), x1, Y(0)]); }   
        ser.forEach(function (q) { var col = q.col === 'red' ? C.red : q.col === 'sub' ? C.sub : C.acc, pv = null; q.vals.forEach(function (v, i) { if (v == null) { pv = null; return; } if (pv) { K.line(pv[0], pv[1], X(i), Y(v), col, q.main ? 2 : 1.3); SEG.push([pv[0], pv[1], X(i), Y(v)]); } K.circle(X(i), Y(v), 0.045, col); pv = [X(i), Y(v)]; });
        });
        var PLACED = []; s.xs.forEach(function (xl, i) { var labs = []; ser.forEach(function (q) { var v = q.vals[i], t = q.txt && q.txt[i]; if (q.mark === i && q.markTxt) t = q.markTxt; if (v == null || !t || t === '—') return; labs.push({ v: v, t: t, q: q }); }); labs.sort(function (a, b) { return b.v - a.v; });
          labs.forEach(function (L, k) { var col = L.q.col === 'red' ? C.red : L.q.col === 'sub' ? C.sub : C.acc, up = k === 0 || labs.length === 1, bd = !!L.q.main || L.q.mark === i, tw2 = K.w(L.t, 12, bd) / 2 + 0.03, th = lh(12), px = X(i), py = Y(L.v);
            
            var hit = function (ty) { var r = [px - tw2, ty - 0.01, px + tw2, ty + th], cy = ty + th / 2, P1 = 1 / 72;
              if (SEG.some(function (g) { var a0 = Math.min(g[0], g[2]), a1 = Math.max(g[0], g[2]), b0 = Math.min(g[1], g[3]), b1 = Math.max(g[1], g[3]); return a1 - a0 >= 20 * P1 && a0 + P1 < r[0] && r[0] < a1 && b0 - P1 < cy && cy < b1 + P1 && r[2] > a1 + 2 * P1; })) return true;    if (SEG.some(function (g) { for (var u = 0; u <= 24; u++) { var gx = g[0] + (g[2] - g[0]) * u / 24, gy = g[1] + (g[3] - g[1]) * u / 24; if (gx >= r[0] && gx <= r[2] && gy >= r[1] && gy <= r[3]) return true; } return false; })) return true; return PLACED.some(function (q) { return !(r[2] < q[0] || r[0] > q[2] || r[3] < q[1] || r[1] > q[3]); }); };
            var cands = (up ? [-0.27, -0.4, -0.55, 0.08, 0.2] : [0.08, 0.2, 0.34, -0.27, -0.4]).map(function (d) { return py + d; }).filter(function (ty) { return ty >= y0 - 0.28 && ty + th <= y1 - 0.02; }), ty = cands.filter(function (c) { return !hit(c); })[0];
            if (ty == null) ty = py + (up ? -0.27 : 0.08); PLACED.push([px - tw2, ty, px + tw2, ty + th]); K.t(L.t, px, ty, 12, bd, col, 'center'); }); });
        s.xs.forEach(function (t, i) { K.t(t, X(i), y1 + 0.06, 12, false, C.sub, 'center'); });
        var lx = x0, ly = y1 + 0.06 + lh(12) + 0.06; ser.forEach(function (q) { var col = q.col === 'red' ? C.red : q.col === 'sub' ? C.sub : C.acc; K.rect(lx, ly + 0.06, 0.25, 0.06, col); K.t(q.name, lx + 0.32, ly, 12, false, C.body); lx += 0.5 + K.w(q.name, 12, false) + 0.3; }); } }; };
    
    B.wf = function (s, w) { var rows = s.rows.map(function (r) { return Object.assign({}, r, { lab: String(r.lab || '').replace(/\s*·\s*/g, ', ').replace(/해마다/g, '매년') }); }), vals = (s.vals || []).map(function (x) { return x && x.won != null ? Math.abs(+x.won) : 0; }), rh = 0.34, lw = Math.min(4.6, Math.max.apply(null, rows.map(function (r) { return K.w(r.lab, 12, r.kind !== 'minus'); }).concat([1])) + 0.25), tw = 1.2, bw = w - lw - tw - 0.1, mx = Math.max.apply(null, vals.concat([1]));
      var LL = rows.map(function (r) { return wrap(r.lab, 12, r.kind !== 'minus', lw - 0.2); }), RH = LL.map(function (L) { return Math.max(rh, L.length * lh(12) + 0.1); });
      return { h: RH.reduce(function (a, b) { return a + b; }, 0), draw: function (x, y) { var cur = 0, yy = y; rows.forEach(function (r, i) { var v = vals[i] || parseWon(r.txt), L = LL[i], ink = r.kind === 'minus' || r.kind === 'plus' ? C.body : C.ink; tl(L, x + (r.kind === 'minus' || r.kind === 'plus' ? 0.2 : 0), yy + 0.05, 12, r.kind !== 'minus' && r.kind !== 'plus', ink);
          var bx, bl = bw * v / mx; if (r.kind === 'total' || r.kind === 'sub') { bx = x + lw; cur = v; K.rect(bx, yy + 0.07, Math.max(0.03, bl), RH[i] - 0.14, r.kind === 'sub' ? C.acc : C.ink); } else if (r.kind === 'minus' && !s.signed) { bx = x + lw + bw * Math.max(0, cur - v) / mx; K.rect(bx, yy + 0.07, Math.max(0.03, bl), RH[i] - 0.14, C.bar2); cur = Math.max(0, cur - v); } else { bx = x + lw; K.rect(bx, yy + 0.07, Math.max(0.03, bl), RH[i] - 0.14, r.kind === 'plus' ? C.acc : C.bar2); }
          K.t(r.txt, x + w, yy + 0.05, 12, r.kind === 'sub' || r.kind === 'total', r.kind === 'sub' ? C.acc : C.body, 'right'); K.line(x, yy + RH[i], x + w, yy + RH[i], C.line, 0.4); yy += RH[i]; }); } }; };
    
    B.tree = function (s, w) { var P = (s.ppl || []).filter(function (p) { return p.alive || p.dec || p.recv; }), G = { parent: 0, me: 1, spouse: 1, sibling: 1, child: 2, inlaw: 2, grand: 3, other: 1, corp: 9 };
      var rows = {}; P.forEach(function (p) { var g = G[p.rel] == null ? 1 : G[p.rel]; (rows[g] = rows[g] || []).push(p); }); var gs = Object.keys(rows).map(Number).sort(function (a, b) { return a - b; }), bw = 1.55, bh = 0.78, gapY = 0.42;
      return { h: gs.length * bh + (gs.length - 1) * gapY, flex: 0, draw: function (x, y) { var pos = {};
        gs.forEach(function (g, gi) { var L = rows[g], n = L.length, gap = Math.min(0.35, (w - n * bw) / Math.max(1, n - 1)), tw = n * bw + (n - 1) * gap, sx = x + (w - tw) / 2, yy = y + gi * (bh + gapY);
          L.forEach(function (p, i) { var bx = sx + i * (bw + gap), role = p.dec ? '피상속인' : p.recv ? '수증자' : p.heir ? '상속인' : '', col = p.dec ? C.ink : p.recv ? C.acc : C.line; pos[p.id] = [bx + bw / 2, yy, yy + bh];
            K.rect(bx, yy, bw, bh, p.dec ? C.ink : C.w, col, 1); var tc = p.dec ? C.w : C.ink; K.t(K.clip(p.name, bw - 0.2, 13, true), bx + bw / 2, yy + 0.08, 13, true, tc, 'center'); K.t(K.clip(p.lab + (p.age !== '' ? ', ' + p.age + '세' : ''), bw - 0.1, 12, false), bx + bw / 2, yy + 0.08 + lh(13), 12, false, p.dec ? C.w : C.sub, 'center');
            if (role && !p.dec) K.t(role, bx + bw / 2, yy + 0.08 + lh(13) + lh(12) - 0.02, 12, true, p.recv ? C.acc : C.sub, 'center'); else if (p.dec) K.t(role, bx + bw / 2, yy + 0.08 + lh(13) + lh(12) - 0.02, 12, true, C.w, 'center'); }); });
        var me = P.filter(function (p) { return p.rel === 'me'; })[0], sp = P.filter(function (p) { return p.rel === 'spouse'; })[0];
        if (me && sp && pos[me.id] && pos[sp.id]) K.line(pos[me.id][0] + bw / 2 * (pos[me.id][0] < pos[sp.id][0] ? 1 : -1), pos[me.id][1] + bh / 2, pos[sp.id][0] - bw / 2 * (pos[me.id][0] < pos[sp.id][0] ? 1 : -1), pos[sp.id][1] + bh / 2, C.ink, 1);
        var kids = P.filter(function (p) { return p.rel === 'child'; }); if (me && pos[me.id] && kids.length) { var mx2 = sp && pos[sp.id] ? (pos[me.id][0] + pos[sp.id][0]) / 2 : pos[me.id][0], top = pos[me.id][2], ky = pos[kids[0].id][1], bus = (top + ky) / 2; K.line(mx2, sp ? pos[me.id][1] + bh / 2 : top, mx2, bus, C.ink, 1);
          var xs = kids.map(function (k) { return pos[k.id][0]; }); K.line(Math.min.apply(null, xs.concat([mx2])), bus, Math.max.apply(null, xs.concat([mx2])), bus, C.ink, 1); kids.forEach(function (k) { K.line(pos[k.id][0], bus, pos[k.id][0], pos[k.id][1], C.ink, 1); }); }
        var pr = P.filter(function (p) { return p.rel === 'parent'; }); if (me && pos[me.id] && pr.length) pr.forEach(function (q) { K.line(pos[q.id][0], pos[q.id][2], pos[q.id][0], pos[q.id][2] + gapY / 2, C.line, 0.8); });
        P.filter(function (p) { return p.rel === 'grand'; }).forEach(function (g2) { var par = pos[g2.of]; if (par) K.line(par[0], par[2], pos[g2.id][0], pos[g2.id][1], C.line, 0.8); }); } }; };
    B.build = function (s, w) { return B[s.type] ? B[s.type](s, w) : null; };
    return B;
  }
  SP2R.engine = engine;

  
  function render(K, TH, R, M) {
    var E = engine(K, TH), out = [], total, chsPage = {}, seq = [];
    
    R.pages.forEach(function (p) { if (p.divider) { seq.push(p); return; }
      var box = TH.box(p), blocks = []; p.blocks.forEach(function (s) { if (!s) return; if (s.title && s.type === 'table') blocks.push(E.title(s.title, box.w)); var b = E.build(s, box.w); if (b) blocks.push(b); });
      var avail = box.bot - box.top, gap = 0.18, cur = [], used = 0, parts = [];
      var tot = blocks.reduce(function (a, b) { return a + b.h; }, 0) + gap * (blocks.length - 1); blocks.forEach(function (b) { if (b.flex && tot > avail && b.shrink) { var cut = Math.min(tot - avail, b.h - b.minH); if (cut > 0) { b.shrink(cut); tot -= cut; } } });
      var flush = function () { if (cur.length) parts.push(cur); cur = []; used = 0; };
      var Q = blocks.slice(); while (Q.length) { var b = Q.shift(), need = (cur.length ? gap : 0) + b.h;
        if (used + need <= avail + 0.001) { cur.push(b); used += need; continue; }
        if (b.rowsCut && b.nRows > 1) { var done = false; for (var k = b.nRows - 1; k >= 1; k--) { var two = b.rowsCut(k); if (two && used + (cur.length ? gap : 0) + two[0].h <= avail) { cur.push(two[0]); flush(); Q.unshift(two[1]); done = true; break; } } if (done) continue; }
        if (cur.length) { flush(); Q.unshift(b); continue; }
        cur.push(b); used += b.h; flush(); }
      flush(); parts.forEach(function (bl, i) { seq.push({ page: p, blocks: bl, cont: i > 0, box: box }); }); });
    
    var no = 2; seq.forEach(function (q) { no++; q.no = no; if (q.divider) chsPage[q.divider.no] = no; });
    total = no + (TH.closing ? 1 : 0); R.chs.forEach(function (c) { c.page = chsPage[c.no]; });
    var margins = [];
    K.page(); TH.cover(K, M, R); K.page(); TH.toc(K, M, R.chs, 2, total);
    seq.forEach(function (q) { K.page(); if (q.divider) { TH.divider(K, q.divider, q.no, total, M); return; }
      var p = q.page, title = p.title + (q.cont ? ' (계속)' : ''), box = TH.chrome(K, Object.assign({}, p, { title: title, concl: q.cont ? null : p.concl }), q.no, total, M);
      var bl = q.blocks, sumH = bl.reduce(function (a, b) { return a + b.h; }, 0), avail = box.bot - box.top, n = bl.length, gapMax = 0.42, gap = n > 1 ? Math.min(gapMax, (avail - sumH) / (n + 1)) : 0, rest = avail - sumH - gap * (n - 1), top = box.top, y = top;   
      bl.forEach(function (b) { b.draw(box.x, y, box.w); y += b.h + gap; });
      margins.push({ no: q.no, title: title, top: +(top - box.top).toFixed(3), bottom: +(box.bot - (y - gap)).toFixed(3), avail: +avail.toFixed(3) }); });
    if (TH.closing) { K.page(); TH.closing(K, M, total); }
    return { pages: total, margins: margins, chs: R.chs };
  }
  SP2R.render = render;

  
  function hex(c) { c = String(c || '000000').replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function pdfK() {
    var J = root.jspdf.jsPDF, doc = new J({ unit: 'in', format: [PW, PH], orientation: 'landscape', compress: true }), first = true;
    doc.addFileToVFS('FS-R.ttf', root.__FSPDF.M); doc.addFont('FS-R.ttf', 'FS', 'normal'); doc.addFileToVFS('FS-B.ttf', root.__FSPDF.B); doc.addFont('FS-B.ttf', 'FS', 'bold');
    var K = { doc: doc, kind: 'pdf', texts: [] };
    K.page = function () { if (first) first = false; else doc.addPage([PW, PH], 'landscape'); };
    K.f = function (fs, b) { doc.setFont('FS', b ? 'bold' : 'normal'); doc.setFontSize(fs); };
    K.w = function (t, fs, b) { K.f(fs, b); return doc.getTextWidth(String(t)); };
    K.fit = function (t, w, fs, b) { while (fs > MIN && K.w(t, fs, b) > w) fs -= 1; return fs; };
    K.clip = function (t, w, fs, b) { t = String(t); if (K.w(t, fs, b) <= w) return t; while (t.length > 1 && K.w(t + '…', fs, b) > w) t = t.slice(0, -1); return t + '…'; };
    K.wrap = function (t, fs, b, w) { K.f(fs, b); var L = doc.splitTextToSize(String(t), w); return root.KBR ? root.KBR.split(doc, t, w, L) : L; };
    K.t = function (t, x, y, fs, b, col, al) { if (t == null || t === '') return; fs = Math.max(MIN, fs); K.f(fs, b); doc.setTextColor.apply(doc, hex(col)); doc.text(String(t), x, y + fs / 72 * 0.86, { align: al || 'left' }); };
    K.rect = function (x, y, w, h, fill, stroke, lw) { if (fill) doc.setFillColor.apply(doc, hex(fill)); if (stroke) { doc.setDrawColor.apply(doc, hex(stroke)); doc.setLineWidth((lw || 0.75) / 72); } doc.rect(x, y, w, h, fill && stroke ? 'FD' : fill ? 'F' : 'S'); };
    K.line = function (x1, y1, x2, y2, col, lw, dash) { doc.setDrawColor.apply(doc, hex(col)); doc.setLineWidth((lw || 0.75) / 72); if (dash) doc.setLineDashPattern([0.04, 0.04], 0); doc.line(x1, y1, x2, y2); if (dash) doc.setLineDashPattern([], 0); };
    K.circle = function (x, y, r, col) { doc.setFillColor.apply(doc, hex(col)); doc.circle(x, y, r, 'F'); };
    K.img = function (b64, x, y, w, h, al) { doc.addImage('data:image/jpeg;base64,' + b64, 'JPEG', x, y, w, h, al || 'SP2DIV', 'FAST'); };      
    K.poly = function (pts, fill) { doc.setFillColor.apply(doc, hex(fill)); var d = pts.slice(1).map(function (p, i) { return [p[0] - pts[i][0], p[1] - pts[i][1]]; }); doc.lines(d, pts[0][0], pts[0][1], [1, 1], 'F', true); };
    return K;
  }
  SP2R.pdfK = pdfK;

  
  var H2C = { ink: '1F3A68', acc: '2F7FD0', body: '2A344A', sub: '55607A', line: 'C9D6EA', panel: 'F3F6FB', bar: '1F3A68', bar2: 'C9D6EA', red: 'B3261E', headFill: '1F3A68', headTxt: 'FFFFFF', zebra: 'F7F9FC', hiFill: 'E6EEF9', w: 'FFFFFF' };
  var X0 = 0.5, CW = PW - 1.0, KFW = 2.05;
  function brand() { var B2 = SP2R.BRAND; return B2 ? B2.ctr + (B2.fo ? '  ' + B2.fo : '') : '자산 생애 세금 시뮬레이터'; }
  function footer(K, C) { K.line(X0, 7.01, X0 + CW, 7.01, C.line, 0.6);
    var a = [['본 자료 = ', 0], ['일반적 정보 제공 목적', 1], [', 실제 적용 시 개별 사안별 법률적 검토 및 ', 0], ['전문가 자문 필수', 1]], x = X0; a.forEach(function (q) { K.t(q[0], x, 7.08, 12, !!q[1], q[1] ? C.ink : C.sub); x += K.w(q[0], 12, !!q[1]); });
    K.t(brand(), X0 + CW, 7.08, 12, false, C.sub, 'right'); }
  function concl(K, runs, x, y, w, C, fs) { var s = (runs || []).filter(function (r) { return r && r.t; }).map(function (r) { return Object.assign({}, r, { t: String(r.t).replace(/\s*·\s*/g, ', ').replace(/해마다/g, '매년') }); }); if (!s.length) return { h: 0, L: [] }; fs = fs || 14;
    var whole = s.map(function (r) { return r.t; }).join(''), L = K.wrap(whole, fs, true, w), out = [], pos = 0, own = []; s.forEach(function (r) { for (var i = 0; i < r.t.length; i++) own.push(r.hi ? 1 : 0); });
    var norm = whole; L.forEach(function (ln) { var at = norm.indexOf(ln, pos); if (at < 0) at = pos; var seg = [], cur = null; for (var i = 0; i < ln.length; i++) { var h = own[at + i] || 0; if (!cur || cur.h !== h) { cur = { t: '', h: h }; seg.push(cur); } cur.t += ln[i]; } out.push(seg); pos = at + ln.length; while (norm[pos] === ' ') pos++; });
    return { h: out.length * lh(fs), draw: function () { out.forEach(function (seg, i) { var xx = x; seg.forEach(function (q) { K.t(q.t, xx, y + i * lh(fs), fs, true, q.h ? C.acc : C.ink); xx += K.w(q.t, fs, true); }); }); } }; }
  SP2R.concl = concl;
  SP2R.themes.h2 = function (M) { var C = H2C, TH = { col: C, name: 'h2' }, rname = '상속세 절감 플랜', chap = null;
    TH.box = function (p) { var kf = p.kf && p.kf.length; return { x: kf ? X0 + KFW + 0.3 : X0, w: kf ? CW - KFW - 0.3 : CW, top: 1.55, bot: 6.72 }; };
    TH.cover = function (K, M2) { var sw = 3.4, ks = M2.keys || [], I = root.__H2IMG; K.rect(0, 0, PW, PH, 'FFFFFF'); if (I && I.cover && K.img) K.img(I.cover, sw, 0, PW - sw, 3.55, 'H2_COVER'); K.rect(0, 0, sw, PH, C.ink);
      K.t('핵심 숫자', 0.5, 0.75, 13, true, C.line); K.line(0.5, 1.12, sw - 0.45, 1.12, '8E9DB6', 0.75);
      ks.slice(0, 3).forEach(function (k, i) { var y = 1.45 + i * 1.55; K.t(k[0], 0.5, y, 13, false, C.line); K.t(k[1], 0.5, y + 0.30, K.fit(k[1], sw - 0.95, 30, true), true, 'FFFFFF'); if (k[2]) (i === 2 ? K.wrap(k[2], 12, false, sw - 0.95) : [K.clip(k[2], sw - 0.95, 12, false)]).slice(0, 3).forEach(function (q, j) { K.t(q, 0.5, y + 0.82 + j * lh(12), 12, false, C.line); });    if (i < 2) K.line(0.5, y + 1.2, sw - 0.45, y + 1.2, '3E68A6', 0.75); });
      var x2 = sw + 0.5, ti = rname; K.t(M2.client, x2, 4.0, 16, false, C.sub); K.t(ti, x2, 4.4, K.fit(ti, PW - x2 - 0.5, 36, true), true, C.ink); K.rect(x2, 5.18, 0.8, 0.05, C.acc);   
      K.t('기준일 ' + M2.date + ', 피상속인 ' + M2.dec + ', 상속개시 ' + M2.n + '년 후', x2, 5.4, 14, false, C.body);
      K.line(x2, 6.25, PW - 0.5, 6.25, C.line, 0.75); K.t(M2.made + ' 작성  |  ' + brand(), x2, 6.42, 13, false, C.sub); };
    TH.toc = function (K, M2, chs, no, total) { K.rect(0, 0, PW, PH, 'FFFFFF'); K.t(rname, X0, 0.13, 12, false, C.sub); K.t(no + ' / ' + total, X0 + CW, 0.13, 12, false, C.sub, 'right'); K.line(X0, 0.38, X0 + CW, 0.38, C.line, 0.6);
      K.rect(X0, 0.53, 0.11, 0.11, C.acc); K.t('목차', X0 + 0.2, 0.45, 13, true, C.ink); K.line(X0, 0.9, X0 + CW, 0.9, C.ink, 1.1);
      var y = 1.15, rh = 0.62; K.rect(X0, y, CW, 0.55, C.ink); K.t('장', X0 + 0.15, y + 0.17, 13, true, 'FFFFFF'); K.t('내용', X0 + 1.2, y + 0.17, 13, true, 'FFFFFF'); K.t('쪽', X0 + CW - 0.15, y + 0.17, 13, true, 'FFFFFF', 'right');
      chs.forEach(function (c, i) { var yy = y + 0.55 + i * rh; K.t(c.no, X0 + 0.5, yy + 0.18, 15, true, C.acc, 'center'); K.t(c.title, X0 + 1.2, yy + 0.18, 15, true, C.ink); K.t(String(c.page), X0 + CW - 0.15, yy + 0.18, 15, false, C.body, 'right'); K.line(X0, yy + rh, X0 + CW, yy + rh, C.line, 0.6); });
      footer(K, C); };
    TH.divider = function (K, c, no, total) { chap = c; var I = root.__H2IMG; K.rect(0, 0, PW, PH, 'FFFFFF'); if (I && I.div && K.img) K.img(I.div, 0, 0, PW, 2.9, 'H2_DIV'); K.rect(0, 2.9, PW, 0.05, C.ink); K.t(c.no, 0.85, 3.3, 80, false, C.acc); K.line(2.75, 3.62, 2.75, 4.85, C.line, 0.75); K.t(c.title, 3.05, 3.95, 34, true, C.ink); K.line(0.85, 6.7, PW - 0.85, 6.7, C.line, 0.6); K.t(brand(), 0.85, 6.88, 13, false, C.sub); };
    TH.chrome = function (K, p, no, total, M2) { K.rect(0, 0, PW, PH, 'FFFFFF'); var c = p.chap || chap; K.t(rname + (c ? '     ' + c.no + '  ' + c.title : ''), X0, 0.13, 12, false, C.sub); K.t(no + ' / ' + total, X0 + CW, 0.13, 12, false, C.sub, 'right'); K.line(X0, 0.38, X0 + CW, 0.38, C.line, 0.6);
      K.rect(X0, 0.53, 0.11, 0.11, C.acc); K.t(K.clip(p.title, CW - 0.3, 13, true), X0 + 0.2, 0.45, 13, true, C.ink);
      var cc = concl(K, p.concl, X0, 0.82, CW, C, 14); if (cc.draw) cc.draw(); var ly = 0.82 + Math.max(lh(14), cc.h) + 0.1; K.line(X0, ly, X0 + CW, ly, C.ink, 1.1);
      var box = TH.box(p); box.top = ly + 0.22;
      if (p.kf && p.kf.length) { var x = X0, w = KFW, iw = w - 0.28, y = box.top; K.rect(x, y, w, box.bot - y, C.panel); K.rect(x, y, w, 0.04, C.ink); K.t('핵심 숫자', x + 0.14, y + 0.16, 13, true, C.ink); var yy = y + 0.58;
        p.kf.slice(0, 3).forEach(function (k, i) { var L = K.wrap(k[0], 12, false, iw).slice(0, 2), v = String(k[1] == null ? '—' : k[1]), vf = K.fit(v, iw, 22, true), sL = k[3] ? K.wrap(k[3], 12, false, iw).slice(0, 3) : []; if (i) K.line(x + 0.14, yy - 0.16, x + w - 0.14, yy - 0.16, C.line, 0.6);
          L.forEach(function (s, j) { K.t(s, x + 0.14, yy + j * lh(12), 12, false, C.sub); }); yy += L.length * lh(12) + 0.05; K.t(v, x + 0.14, yy, vf, true, k[2] ? C.acc : C.ink); yy += vf * 1.2 / 72 + 0.04; sL.forEach(function (s, j) { K.t(s, x + 0.14, yy + j * lh(12), 12, false, C.sub); }); yy += sL.length * lh(12) + 0.34; }); }
      K.t('출처 : 입력 자료 기준 계산 값, 기준일 ' + M2.date + '     가정 : ' + M2.asmLine, X0, 6.78, 12, false, C.sub); footer(K, C); return box; };
    TH.closing = function (K) { K.rect(0, 0, PW, PH, 'FFFFFF'); K.rect(0, 2.9, PW, 0.05, C.ink); K.t('감사합니다', PW / 2, 3.85, 30, true, C.ink, 'center'); K.rect(PW / 2 - 0.4, 4.5, 0.8, 0.05, C.acc); K.t(brand(), PW / 2, 4.75, 14, true, C.ink, 'center'); K.t('참고용 계산 — 실제 신고는 세무 전문가 확인', PW / 2, 5.1, 12, false, C.sub, 'center'); };
    return TH; };

  
  function meta(D) { var P = D.p3 || {}, N = D.now || {}, sel = P.mode === 'cust' && P.sel.cust ? P.sel.cust : P.sel.opt || P.sel.cust, dN = (P.d || [])[[5, 10, 15, 20, 25, 30].indexOf(+P.n)];
    var rate = (N.hint || []).concat(P.hint || []).map(function (s) { var m = s.match(/예금 이자 연 [\d.]+%, 비상장주식 연 [\d.]+%, 부동산 연 [\d.]+%, 물가\([^)]*\) 연 [\d.]+%/); return m ? m[0] : ''; }).filter(Boolean)[0] || '화면 오름률';
    return { client: (D.title ? D.title.replace(/^예시 \d+ — /, '') + (D.sample ? '(예시 가족, 가상)' : '') : '입력한 가족') + ' 고객님을 위한', date: D.date, made: D.made, dec: D.dec, n: P.n, asmLine: rate.replace(/\([^)]*\)/, ''),
      keys: [['오늘 상속개시 시 세액 합계', (N.total || {}).t || '—'], [P.n + '년 후 현상유지', (P.sel.base || {}).t || '—'], [(P.mode === 'cust' ? '고객 선택' : '최소 세부담'), (sel || {}).t || '—', (dN && dN.t && dN.t !== '—' ? '현상유지 대비 ' + neg(dN.t) + ', ' : '') + (P.how || '')]] }; }
  SP2R.meta = meta;
  function libs(base) { var L = []; var load = function (src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error('못 불러옴 ' + src)); }; document.head.appendChild(s); }); };
    if (!(root.jspdf && root.jspdf.jsPDF)) L.push(load(base + 'lib/jspdf.umd.min.js')); if (!root.__FSPDF) L.push(load(base + 'lib/fspdf.js')); if (!root.__H2IMG) L.push(load(base + 'lib/h2img.js').catch(function () {})); return Promise.all(L); }   
  SP2R.libs = libs;
  
  SP2R.make = function (kind, o) { o = o || {}; kind = kind || 'h2'; var base = o.base || '';
    return Promise.all([libs(base), gather()]).then(function (r) { var D = r[1]; if (!D.p3 || !D.p3.sel || !D.p3.sel.base) throw new Error('③ 절감 플랜에 넘길 재산이 없어요');
      var R = words(plan(D, { kind: kind })), M = words(meta(D)), ymd = D.made.replace(/-/g, '').slice(2);
      if (kind === 'h2' || SP2R.themes[kind]) { var K = pdfK(), TH = SP2R.themes[kind](M), res = render(K, TH, R, M), blob = K.doc.output('blob');
        return { kind: kind, name: '상속세절감_보고서_' + (kind === 'h2' ? 'H2' : kind === 'crt' ? '크레탑양식' : kind) + '_' + ymd + '.pdf', blob: blob, doc: K.doc, pages: res.pages, margins: res.margins, chs: res.chs, used: D.used, D: D }; }
      if (SP2R.outs[kind]) return SP2R.outs[kind](R, M, D, { render: render, engine: engine, pdfK: pdfK, ymd: ymd });
      throw new Error('이 출력은 이 계정에서 쓸 수 없어요'); }); };
})(typeof window !== 'undefined' ? window : this);
