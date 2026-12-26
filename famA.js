
(function () {
  'use strict';
  var EOK = 1e8;
  var RN = { me: '본인', spouse: '배우자', child: '자녀', grand: '손주', inlaw: '사위·며느리', parent: '부모', sibling: '형제자매', other: '그 밖', corp: '가족법인' };
  var KN = { house: '주택', officetel: '오피스텔', bldg: '상가·건물', land: '토지', cash: '현금·예금', listed: '상장주식', stock: '비상장 회사 주식', corp: '법인 지분', ins: '사망보험금', ret: '퇴직금(사망 때)' };   
  
  var KADD = [['house', '주택(아파트)', '동거주택 상속공제'], ['bldg', '상가·건물', '임대보증금, 대출'], ['land', '토지', '공시지가'], ['officetel', '오피스텔', '주거용 여부'],
    ['cash', '현금·예금', '금융재산 상속공제'], ['listed', '상장주식', '금융재산'], ['stock', '비상장 회사 주식', '가업상속공제'], ['corp', '법인 지분', '가족법인 등'], ['ins', '사망보험금', '받는 사람, 보험료 낸 비율'], ['ret', '퇴직금(사망 때)', '받는 사람, 세금 뺀 금액']];
  var ORD = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째'];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function eok(v) { v = Math.round(+v || 0); var s = v < 0 ? '−' : '', a = Math.abs(v);
    if (a >= EOK) return s + (Math.round(a / EOK * 100) / 100).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '억';
    if (a >= 1e4) return s + Math.round(a / 1e4).toLocaleString('ko-KR') + '만';
    return s + a.toLocaleString('ko-KR') + '원'; }
  function eokIn(v) { return v ? String(Math.round(v / EOK * 10000) / 10000) : ''; }
  function uid(p) { return p + Math.random().toString(36).slice(2, 7); }
  var UI = function () { return window.ISV2_UI; };
  var S = function () { return UI().state(); };
  var R = function () { return UI().result(); };
  function P() { return S().people; }
  function by(rel) { return P().filter(function (p) { return p.rel === rel; }); }
  function personOf(id) { return P().filter(function (p) { return p.id === id; })[0]; }
  function astOf(id) { return S().assets.filter(function (a) { return a.id === id; })[0]; }
  function me() { return by('me')[0] || P()[0]; }
  function spouse() { return by('spouse')[0]; }
  function kids() { return by('child'); }
  function grandsOf(id) { return P().filter(function (p) { return p.rel === 'grand' && p.of === id; }); }
  function inlawsOf(id) { return P().filter(function (p) { return p.rel === 'inlaw' && p.of === id; }); }
  function pn(p) { return p ? p.name || RN[p.rel] : ''; }
  function dec() { return personOf(S().decedent) || P()[0]; }
  function isIR(a) { return !!a && (a.kind === 'ins' || a.kind === 'ret'); }   
  function aOk(a) { return +a.value > 0 && (isIR(a) || (a.owners || []).length > 0); }
  function isMinor(p) { return p.rel !== 'corp' && p.age !== '' && p.age != null && +p.age < 19; }
  
  function roleOf(p) { var d = dec(); if (!p) return ''; if (p.id === d.id) return '피상속인'; if (p.rel === 'corp') return '가족법인';
    var side = d.rel === 'me' || d.rel === 'spouse', dsp = d.rel === 'me' ? spouse() : d.rel === 'spouse' ? me() : null;
    if (side) { if (p === dsp) return '배우자';
      if (p.rel === 'child') { var mine = d.rel === 'me' ? p.of !== 'spouse' : p.of !== 'me'; return mine ? (p.of === 'both' || !p.of || !spouse() ? '자녀' : '전혼 자녀') : '배우자의 전혼 자녀'; }
      if (p.rel === 'grand') return '손자녀'; if (p.rel === 'inlaw') return '사위·며느리';
      if (p.rel === 'parent') return d.rel === 'me' ? '부모' : '배우자의 부모'; if (p.rel === 'sibling') return d.rel === 'me' ? '형제자매' : '배우자의 형제자매'; return RN[p.rel]; }
    if (d.rel === 'parent') { if (p.rel === 'me' || p.rel === 'sibling') return '자녀'; if (p.rel === 'parent') return '배우자'; if (p.rel === 'spouse') return '사위·며느리'; if (p.rel === 'child') return '손자녀'; }
    return RN[p.rel]; }
  function ageTxt(p) { if (p.rel === 'corp') return '법인'; if (p.age === '' || p.age == null) return '나이 ?'; return p.age + '세'; }

  
  var AGE0 = { child: 35, inlaw: 35, grand: 10, spouse: 62, parent: 88, sibling: 63, other: 45, me: 65 };
  function autoNames() { var m = me(), sp = spouse(), K = kids().length; if (!m) return;
    if (!m.nameSet && (m.name === '아버지' || m.name === '본인' || m.name === '나' || !m.name)) m.name = K ? '아버지' : '본인';
    if (sp && !sp.nameSet && (sp.name === '어머니' || sp.name === '배우자' || !sp.name)) sp.name = m.name === '아버지' ? '어머니' : '배우자';
    P().forEach(function (q) { if (q.rel === 'inlaw' && !q.nameSet) { var c = personOf(q.of); if (c) q.name = pn(c) + ' 배우자'; } }); }
  function addPerson(rel, of) { var s = S(), q = { id: uid('p'), rel: rel, name: RN[rel], age: rel === 'corp' ? '' : AGE0[rel] };
    if (rel === 'child') { q.of = of || 'both'; q.name = ORD[kids().length] || '자녀' + (kids().length + 1); }
    if (rel === 'inlaw') { var c = personOf(of); q.of = of; q.name = pn(c) + ' 배우자'; q.age = c && c.age !== '' && c.age != null ? +c.age : 35; }
    if (rel === 'grand') { q.of = of; q.name = '손주' + (by('grand').length + 1); }
    if (rel === 'spouse') { q.sex = me().sex === 'f' ? 'm' : 'f'; }
    if (rel === 'parent') { var np = by('parent').length; q.name = np ? '모친' : '부친'; if (np && by('parent')[0].name === '모친') q.name = '부친'; q.sex = q.name === '부친' ? 'm' : 'f'; }
    if (rel === 'sibling') q.name = '형제자매' + (by('sibling').length + 1);
    if (rel === 'corp') { q.name = by('corp').length ? '가족법인' + (by('corp').length + 1) : '가족법인'; q.holders = Array.isArray(s.recv) ? SH().corpEven(RV().targets()) : []; }
    if (rel === 'other') q.name = '그 밖' + (by('other').length + 1);
    s.people.push(q); return q; }
  function rmPerson(id) { var s = S(), p = personOf(id); if (!p || p.rel === 'me' || id === s.decedent && p.rel === 'me') return;
    var gone = [id]; if (p.rel === 'child') { grandsOf(id).concat(inlawsOf(id)).forEach(function (q) { gone.push(q.id); }); }
    s.people = s.people.filter(function (q) { return gone.indexOf(q.id) < 0; });
    if (gone.indexOf(s.decedent) >= 0) s.decedent = 'me';
    s.assets.forEach(function (x) { var o = (x.owners || []).filter(function (w) { return gone.indexOf(w.who) < 0; }); if (o.length !== (x.owners || []).length) x.owners = evenSplit(o.map(function (w) { return w.who; })); });
    s.people.forEach(function (x) { if (x.holders) { var h = x.holders.filter(function (w) { return gone.indexOf(w.who) < 0; }); if (h.length !== x.holders.length) x.holders = SH().corpEven(h.map(function (w) { return w.who; })); } });
    if (s.past) s.past = s.past.filter(function (z) { return gone.indexOf(z.to) < 0 && gone.indexOf(z.from) < 0; });
    if (Array.isArray(s.recv)) s.recv = s.recv.filter(function (w) { return gone.indexOf(w) < 0; }); if (s.recvPct) s.recvPct = s.recvPct.filter(function (o) { return gone.indexOf(o.who) < 0; });
    (s.plans || []).forEach(function (pl) { pl.sents = pl.sents.filter(function (x) { return gone.indexOf(x.from) < 0; });
      pl.sents.forEach(function (x) { x.to = (x.to || []).filter(function (t) { return gone.indexOf(t.who) < 0; }); }); pl.sents = pl.sents.filter(function (x) { return x.to.length || (x.verb !== 'give' && x.verb !== 'incorp'); }); }); }
  
  function SH() { return UI().share; }
  function RV() { return UI().recv; }
  
  function isRecv(id) { return RV().targets().indexOf(id) >= 0; }
  function toggleRecv(id) { var T = RV().targets().slice(); T = T.indexOf(id) >= 0 ? T.filter(function (x) { return x !== id; }) : T.concat([id]); RV().set(T); }
  function evenSplit(list) { return SH().even(list); }
  function toggleIn(arr, who, corp) { return SH().toggle(arr, who, corp); }
  function addAsset(kind) { var s = S(), same = s.assets.filter(function (a) { return a.kind === kind; }).length;
    var a = { id: uid('a'), kind: kind, name: KN[kind] + (same ? ' ' + (same + 1) : ''), value: '', owners: kind === 'ins' || kind === 'ret' ? [] : [{ who: s.decedent || 'me', pct: 100 }] }; s.assets.push(a); return a; }
  function rmAsset(aid) { var s = S(); s.assets = s.assets.filter(function (a) { return a.id !== aid; });
    (s.plans || []).forEach(function (pl) { pl.sents.forEach(function (x) { x.items = (x.items || []).filter(function (t) { return t.asset !== aid; }); }); pl.sents = pl.sents.filter(function (x) { return x.items.length || x.verb === 'buy'; }); }); }
  function parseEok(v) { v = String(v == null ? '' : v).replace(/[０-９．，]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[,\s억]/g, ''); if (v === '') return ''; var n = parseFloat(v); return isFinite(n) && n > 0 ? Math.round(n * EOK) : ''; }

  
  var SKIP = false, RENDER = null, LIGHT = null, root = null, pend = false;
  function refresh(noRender) { autoNames(); if (noRender) SKIP = true; UI().years(+S().years || 20); setTimeout(function () { SKIP = false; }, 0); }
  function schedule() { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; draw(); }); }
  function mine(el) { var bg = document.getElementById('sBg'); return !!el && ((root && root.contains(el)) || (bg && bg.contains(el))); }
  function draw() { var ae = document.activeElement, typing = ae && mine(ae) && ae.tagName === 'INPUT' && ae.type !== 'checkbox';
    if (typing) { if (LIGHT) LIGHT(); return; } if (RENDER) RENDER(); if (MOPEN) drawModal(); }
  function boot(opts) { RENDER = opts.render; LIGHT = opts.light; root = document.getElementById(opts.root || 'sian');
    var mo = new MutationObserver(function () { if (SKIP) { SKIP = false; if (LIGHT) LIGHT(); return; } schedule(); });
    mo.observe(document.getElementById('inp'), { childList: true }); mo.observe(document.getElementById('res'), { childList: true });
    document.addEventListener('click', onClick); document.addEventListener('input', onField); document.addEventListener('change', onField);
    document.addEventListener('focusout', function (e) { if (mine(e.target) && e.target.tagName === 'INPUT') setTimeout(schedule, 180); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); if (e.key === 'Enter' && e.target.getAttribute && e.target.getAttribute('data-sf')) e.target.blur(); });
    autoNames(); draw(); }

  
  var MOPEN = null;
  function onClick(e) { var b = e.target.closest ? e.target.closest('[data-sa]') : null;
    if (!b) { if (e.target.id === 'sBg') closeModal(); if (e.target.closest && e.target.closest('[data-act]') && MOPEN) closeModal(); return; }
    var a = b.getAttribute('data-sa'), id = b.getAttribute('data-id'), v = b.getAttribute('data-v'), s = S(), p = id ? personOf(id) : null, as = id ? astOf(id) : null, q;
    if (a === 'pm') { MOPEN = id; drawModal(); return; }
    if (a === 'pmX') { closeModal(); return; }
    if (a === 'addKid') addPerson('child', v);
    if (a === 'addInlaw') addPerson('inlaw', id);
    if (a === 'addGrand') addPerson('grand', id);
    if (a === 'rmGrand') { var G = grandsOf(id); if (G.length) rmPerson(G[G.length - 1].id); }
    if (a === 'add') { q = addPerson(v); if (v === 'other') MOPEN = q.id; }
    var und = false;   
    if (a === 'rm') { if (p && UI().undo) { var dep = p.rel === 'child' ? inlawsOf(p.id).length + grandsOf(p.id).length : 0; UI().undo.keep(pn(p) + (dep ? '와 그 배우자·손주 ' + dep + '명을' : '') + ' 뺐어요', true); und = true; } rmPerson(id); if (MOPEN === id) closeModal(); }
    if (a === 'res' && p) p.res = v === 'y';
    if (a === 'alive' && p) p.alive = v === 'y';
    if (a === 'of' && p) p.of = v;
    if (a === 'sex' && p) p.sex = v;
    if (a === 'dec' && p) s.decedent = id;
    if (a === 'small' && p) p.small = v === 'y';
    if (a === 'hold' && p) { if (Array.isArray(s.recv)) toggleRecv(v); else p.holders = toggleIn(p.holders, v, true); }  
    if (a === 'recv' && p) toggleRecv(id);
    if (a === 'recvLink') RV().link();
    if (a === 'addA') addAsset(v);
    if (a === 'rmA') { if (as && UI().undo) { UI().undo.keep((as.name || '재산') + ' 뺐어요', true); und = true; } rmAsset(id); }
    if (a === 'live' && as && UI().house) UI().house.set(id, v === 'y');
    if (a === 'own' && as) { as.owners = toggleIn(as.owners, v); if (!as.owners.length && !isIR(as)) as.owners = [{ who: v, pct: 100 }]; }
    if (a === 'stepKids') { var n = +v; while (kids().length < n) addPerson('child', 'both'); while (kids().length > n) rmPerson(kids()[kids().length - 1].id); }
    refresh(); if (und) UI().undo.show(); }
  function onField(e) { var el = e.target, f = el.getAttribute && el.getAttribute('data-sf'); if (!f) return; var id = el.getAttribute('data-id'), p = personOf(id), as = astOf(id);
    if (f === 'fundDef') { if (e.type !== 'change') return; S().fundDef = !!el.checked; refresh(); setTimeout(schedule, 0); return; }
    if (f === 'hh' && p) { if (e.type !== 'change') return; p.hh = !!el.checked; refresh(); setTimeout(schedule, 0); return; }
    if (f === 'hgY' && p) { if (e.type !== 'change') return; var hg0 = parseInt(el.value, 10); p.hgY = isFinite(hg0) && hg0 > 1900 && hg0 < 2200 ? hg0 : ''; refresh(); setTimeout(schedule, 0); return; }   
    if (f === 'livePct') { if (e.type !== 'change') return; var lv0 = parseFloat(el.value); S().livePct = isFinite(lv0) ? Math.min(100, Math.max(0, lv0)) : ''; refresh(); setTimeout(schedule, 0); return; }   
    if (f === 'salG') { if (e.type !== 'change') return; var sg0 = parseFloat(el.value); S().salG = isFinite(sg0) ? Math.min(30, Math.max(0, sg0)) : ''; refresh(); setTimeout(schedule, 0); return; }   
    if (f === 'salNet') { if (e.type !== 'change') return; S().salNet = !!el.checked; refresh(); setTimeout(schedule, 0); return; }   
    if ((f === 'fund' || f === 'fundY' || f === 'inc') && p) { var fv = String(el.value).replace(/[,\s억]/g, ''); p[f] = fv === '' ? '' : isFinite(parseFloat(fv)) ? Math.max(0, Math.round(parseFloat(fv) * EOK)) : ''; el.classList.toggle('auto', p[f] === ''); }
    if (f === 'age' && p) { p.age = el.value === '' ? '' : Math.max(0, Math.min(120, Math.round(+el.value))); p.ageSet = true; }
    if (f === 'name' && p) { p.name = el.value || RN[p.rel]; p.nameSet = true; }
    if (f === 'payPct' && as) { if (e.type !== 'change') return; var pp0 = parseFloat(el.value); as.payPct = isFinite(pp0) ? Math.min(100, Math.max(0, pp0)) : ''; refresh(); setTimeout(schedule, 0); return; }   
    if (f === 'val' && as) { as.value = parseEok(el.value); el.classList.toggle('no', !(+as.value > 0)); }
    if (f === 'share' && el.getAttribute('data-kind') === 'recv') { if (e.type !== 'change') return; RV().pct(el.getAttribute('data-who'), el.value); refresh(); setTimeout(schedule, 0); return; }
    if (f === 'share') { if (e.type !== 'change') return; var kd = el.getAttribute('data-kind'), arr = kd === 'hold' ? (p || {}).holders : (as || {}).owners; if (arr) SH().set(arr, el.getAttribute('data-who'), el.value, kd + id); if (kd === 'hold' && Array.isArray(S().recv)) RV().link(); refresh(); setTimeout(schedule, 0); return; }
    clearTimeout(onField.t); if (e.type === 'change') { refresh(true); setTimeout(schedule, 200); } else onField.t = setTimeout(function () { refresh(true); }, 350); }

  
  function closeModal() { MOPEN = null; var bg = document.getElementById('sBg'); if (bg) bg.classList.remove('on'); }
  function seg(act, id, list, cur) { return '<div class="s-seg">' + list.map(function (o) { return '<button type="button" class="s-tg" data-sa="' + act + '" data-id="' + esc(id) + '" data-v="' + esc(o[0]) + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }
  function drawModal() { var p = personOf(MOPEN), bg = document.getElementById('sBg'); if (!p || !bg) { closeModal(); return; } var s = S(), m = me(), sp = spouse(), h = '';
    var sub = roleOf(p) + (p.rel === 'grand' && personOf(p.of) ? ' · ' + pn(personOf(p.of)) + '의 자녀' : '') + (p.rel === 'inlaw' && personOf(p.of) ? ' · ' + pn(personOf(p.of)) + '의 배우자' : '');
    h += '<div class="s-mh"><h3>' + esc(pn(p)) + '</h3><small>' + esc(sub) + '</small></div>';
    h += '<div class="s-fr"><span>이름</span><input class="s-in" data-sf="name" data-id="' + esc(p.id) + '" value="' + esc(pn(p)) + '" aria-label="이름"></div>';
    if (p.rel !== 'corp') {
      h += '<div class="s-fr"><span>나이</span><label class="s-val" style="max-width:150px"><input class="s-in num" type="number" inputmode="numeric" data-sf="age" data-id="' + esc(p.id) + '" value="' + esc(p.age) + '" aria-label="나이"><b>세</b>' + (p.ageSet || p.rel === 'me' ? '' : '<span class="s-asm">(가정)</span>') + '</label></div>';
      h += '<div class="s-fr"><span>거주</span>' + seg('res', p.id, [['y', '국내 거주자'], ['n', '비거주자(해외)']], p.res === false ? 'n' : 'y') + '</div>';
      if (p.rel !== 'me' && p.rel !== 'spouse') h += '<div class="s-fr"><span>생존</span>' + seg('alive', p.id, [['y', '살아 계심'], ['n', '사망(대습상속 등)']], p.alive === false ? 'n' : 'y') + '</div>';
      if (p.rel === 'child' && sp) h += '<div class="s-fr"><span>누구 자녀</span>' + seg('of', p.id, [['both', pn(m) + '·' + pn(sp) + ' 사이'], ['me', pn(m) + ' 전혼'], ['spouse', pn(sp) + ' 전혼']], p.of || 'both') + '</div>';
      if (p.rel === 'grand' || p.rel === 'inlaw') h += '<div class="s-fr"><span>' + (p.rel === 'grand' ? '부모' : '배우자') + '</span>' + seg('of', p.id, kids().map(function (c) { return [c.id, pn(c)]; }), p.of) + '</div>';
      if ((p.rel === 'me' || p.rel === 'spouse' || p.rel === 'parent') && p.alive !== false) h += '<div class="s-fr"><span>피상속인</span>' + (s.decedent === p.id ? '<b class="s-note" style="color:var(--p);font-weight:700">지금 이 사람 기준으로 계산 중</b>' : '<button type="button" class="s-tg" data-sa="dec" data-id="' + esc(p.id) + '">이 사람 기준으로 보기</button>') + '</div>'; }
    else { h += '<div class="s-fr s-frc"><span>주주</span><div><div class="s-own">' + holdChips(p) + '</div>' + shareRow(p.holders, p.id, 'hold') + corpAsm() + '</div></div>';
      h += '<div class="s-fr"><span>업종</span>' + seg('small', p.id, [['y', '부동산 임대 주업(소규모)'], ['n', '일반 법인']], p.small === false ? 'n' : 'y') + '</div>'; }
    if (p.rel !== 'corp') h += '<button type="button" class="s-more" data-act="person" data-pid="' + esc(p.id) + '">추가 기입</button>';
    h += '<div class="s-mf">' + (p.rel === 'me' ? '<span></span>' : '<button type="button" class="btn x" data-sa="rm" data-id="' + esc(p.id) + '">' + esc(pn(p)) + ' 빼기</button>') + '<button type="button" class="btn acc" data-sa="pmX">다 됐어요</button></div>';
    var keep = document.getElementById('sM').scrollTop; document.getElementById('sM').innerHTML = h; bg.classList.add('on'); document.getElementById('sM').scrollTop = keep; }

  
  function pBox(p, opt) { opt = opt || {}; var s = S(), d = p.id === s.decedent, sm = [], corp = p.rel === 'corp';
    if (opt.role !== false) sm.push('<small class="dt">' + esc(roleOf(p)) + (corp || p.ageSet || p.rel === 'me' ? '' : '<span class="s-asm"> · 나이 가정</span>') + '</small>');
    if (corp) sm.push('<small' + ((p.holders || []).length ? '' : ' class="mi"') + '>주주 ' + (p.holders || []).length + '명</small>');
    if (isMinor(p)) sm.push('<small class="mi">미성년</small>'); if (p.alive === false) sm.push('<small>사망</small>');
    
    var ed = corp ? '' : '<div class="s-pbe"><label class="s-pba"><input type="number" inputmode="numeric" class="s-in num" data-sf="age" data-id="' + esc(p.id) + '" value="' + esc(p.age) + '" aria-label="' + esc(pn(p)) + ' 나이"><b>세</b></label>' +
      '<button type="button" class="s-pbr' + (p.res === false ? ' nr' : '') + '" data-sa="res" data-id="' + esc(p.id) + '" data-v="' + (p.res === false ? 'y' : 'n') + '" aria-label="' + esc(pn(p)) + ' 거주 바꾸기">' + (p.res === false ? '비거주' : '국내') + '</button></div>';
    var ck = !corp && !d && p.alive !== false, on = ck && isRecv(p.id), noX = p.rel === 'me' || opt.noX;
    var cb = ck ? '<label class="s-pbk" title="받을 사람(수증자)"><input type="checkbox" data-sa="recv" data-id="' + esc(p.id) + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(pn(p)) + ' 받을 사람"></label>' : '';
    return '<div class="s-pb' + (d ? ' dec' : '') + (p.alive === false ? ' dead' : '') + (corp ? ' corp' : '') + (on ? ' rc' : '') + (noX && !ck ? ' nox' : '') + '"' + (opt.style ? ' style="' + opt.style + '"' : '') + '><button type="button" class="s-pbm" data-sa="pm" data-id="' + esc(p.id) + '"><b>' + esc(pn(p)) + '</b>' + sm.join('') + '</button>' + ed +
      '<div class="s-pbc">' + cb + (noX ? '' : '<button type="button" class="s-pbx" data-sa="rm" data-id="' + esc(p.id) + '" aria-label="' + esc(pn(p)) + ' 빼기">−</button>') + '</div></div>'; }
  
  function recvRow() { var L = RV().shares(), s = S(); if (!L.length) return '<div class="s-shl"><span class="s-warn">받을 사람을 상자에서 체크해 주세요</span></div>';
    var fr = L[0].from, hasC = by('corp').length > 0;
    var tag = L.length < 2 ? '' : fr === 'corp' ? '<span class="s-rtag">가족법인 지분 따라감</span>' : fr === 'own' ? '<span class="s-rtag own">직접 고침</span>' + (hasC ? '<button type="button" class="s-tg sm" data-sa="recvLink">법인 지분 따라가기</button>' : '') : '<span class="s-rtag">똑같이</span>';
    return '<div class="s-shl">' + FS(L).map(function (o) { var q = personOf(o.who); return L.length < 2 ? '<span class="s-sh"><b>' + esc(pn(q)) + '</b> 100%</span>' :
      '<label class="s-sh"><b>' + esc(pn(q)) + '</b><input type="number" inputmode="decimal" step="0.01" min="0" max="100" data-sf="share" data-kind="recv" data-id="recv" data-who="' + esc(o.who) + '" value="' + esc(o.pct) + '" aria-label="' + esc(pn(q)) + ' 받는 몫(%)">%</label>'; }).join('') + tag + '</div>'; }
  function addBtn(act, lab, attrs, cls) { return '<button type="button" class="s-pa' + (cls ? ' ' + cls : '') + '" data-sa="' + act + '"' + (attrs || '') + '>' + lab + '</button>'; }
  function FS(L) { return window.ISV2_FAMSORT ? window.ISV2_FAMSORT(L) : L; }   
  function owners() { return FS(P().filter(function (q) { return q.alive !== false; })); }
  function ownChips(a) { var ow = a.owners || []; return owners().map(function (q) { var o = ow.filter(function (x) { return x.who === q.id; })[0];
      return '<button type="button" class="s-tg who" data-sa="own" data-id="' + esc(a.id) + '" data-v="' + esc(q.id) + '" aria-pressed="' + !!o + '">' + esc(pn(q)) + '</button>'; }).join(''); }
  
  function shareRow(arr, key, kind) { arr = arr || []; var C = kind === 'hold' ? SH().CORP_SH : 0, shs = function (o) { return C ? '<small>' + Math.round(+o.pct * C / 100).toLocaleString('ko-KR') + '주</small>' : ''; };
    if (!arr.length) return '<div class="s-shl"><span class="s-warn">' + (kind === 'hold' ? '주주를 눌러 넣어 주세요' : '명의를 눌러 넣어 주세요') + '</span></div>';
    if (arr.length === 1) return '<div class="s-shl"><span class="s-sh"><b>' + esc(pn(personOf(arr[0].who))) + '</b> ' + (+arr[0].pct) + '%' + shs(arr[0]) + '</span></div>';
    return '<div class="s-shl">' + FS(arr).map(function (o) { return '<label class="s-sh"><b>' + esc(pn(personOf(o.who))) + '</b><input type="number" inputmode="decimal" step="0.01" min="0" max="100" data-sf="share" data-kind="' + kind + '" data-id="' + esc(key) + '" data-who="' + esc(o.who) + '" value="' + esc(+o.pct) + '" aria-label="' + esc(pn(personOf(o.who))) + ' 지분(%)">%' + shs(o) + '</label>'; }).join('') + '</div>'; }
  function corpAsm() { return '<div class="s-asmx">가정 : 1만 주, 주당 5천 원(자본금 5천만 원) · 똑같이 주수로 나누고 자투리 주식 = 가장 나이 많은 주주</div>'; }
  function holdChips(c) { var s = S(); return FS(P().filter(function (q) { return q.rel !== 'corp' && q.id !== s.decedent && q.alive !== false; })).map(function (q) { var o = (c.holders || []).filter(function (x) { return x.who === q.id; })[0];
      return '<button type="button" class="s-tg who' + ((c.holders || []).length ? '' : ' miss') + '" data-sa="hold" data-id="' + esc(c.id) + '" data-v="' + esc(q.id) + '" aria-pressed="' + !!o + '">' + esc(pn(q)) + '</button>'; }).join(''); }
  function kindSub(a) { if (isIR(a)) return a.kind === 'ins' ? '상속재산 = 보험금 × 피상속인이 낸 보험료 비율 ' + (a.payPct === '' || a.payPct == null ? 100 : +a.payPct) + '% · 금융재산' : '세금 뺀 금액 · 상속재산(금융재산 아님)';
    var re = a.kind === 'house' || a.kind === 'officetel' || a.kind === 'bldg' || a.kind === 'land';   
    return KN[a.kind] + (re ? ' · ' + (a.metro === true ? '대도시' : a.metro === false ? '대도시 아님' : '대도시 모름(대도시로 봄)') + (a.kind === 'house' ? (a.adj ? ' · 조정대상지역' : ' · 비조정') : '') : '') + ' · 추가 기입(공시가격, 대출' + (a.kind === 'stock' ? ', 주식 평가, 가업' : a.kind === 'corp' ? ', 가업' : a.kind === 'house' ? ', 동거주택' : '') + ')'; }
  
  function liveRow(a) { var H = UI().house; if (!H || !H.on() || !H.is(a) || !(+a.value > 0)) return ''; var l = H.live(a), bt = function (v, lab) { return '<button type="button" class="s-tg" data-sa="live" data-id="' + esc(a.id) + '" data-v="' + v + '" aria-pressed="' + (l != null && l === (v === 'y')) + '">' + lab + '</button>'; };
    return '<div class="s-own s-lv"><span class="ol">쓰임</span>' + bt('y', '거주') + bt('n', '임대') + '<small class="s-lvt" data-livet="' + esc(a.id) + '">' + esc(H.txt(a)) + '</small></div>'; }
  function irRow(a) { var ok = +a.value > 0, d = S().decedent, ch = FS(P().filter(function (q) { return q.alive !== false && q.rel !== 'corp' && q.id !== d; })).map(function (q) { var o = (a.owners || []).some(function (x) { return x.who === q.id; });
      return '<button type="button" class="s-tg who" data-sa="own" data-id="' + esc(a.id) + '" data-v="' + esc(q.id) + '" aria-pressed="' + o + '">' + esc(pn(q)) + '</button>'; }).join('');
    return '<div class="s-ast" data-aid="' + esc(a.id) + '"><div class="s-ah"><span class="s-an"><b>' + esc(a.name || KN[a.kind]) + '</b><small>' + esc(kindSub(a)) + '</small></span>' +
      '<label class="s-val"><input type="text" inputmode="decimal" class="' + (ok ? '' : 'no') + '" data-sf="val" data-id="' + esc(a.id) + '" value="' + esc(eokIn(a.value)) + '" placeholder="금액" aria-label="' + esc(a.name) + ' 금액(억)"><b>억</b></label>' +
      '<button type="button" class="s-x" data-sa="rmA" data-id="' + esc(a.id) + '" aria-label="' + esc(a.name) + ' 빼기">−</button></div>' +
      '<div class="s-own"><span class="ol">받는 사람</span>' + ch + '</div>' + ((a.owners || []).length ? shareRow(a.owners, a.id, 'own') : '<div class="s-shl"><span class="s-sh">빈칸 = 법정상속분대로</span></div>') +
      (a.kind === 'ins' ? '<div class="s-own"><label class="s-sh">피상속인이 낸 보험료 비율 <input type="number" inputmode="decimal" min="0" max="100" step="1" data-sf="payPct" data-id="' + esc(a.id) + '" value="' + esc(a.payPct === '' || a.payPct == null ? '' : +a.payPct) + '" placeholder="100" aria-label="피상속인이 낸 보험료 비율(%)">%</label></div>' : '') +
      (ok ? '' : '<div class="s-warn" style="margin-top:6px">금액을 넣어 주세요 — 넣기 전엔 계산에서 뺌</div>') + '</div>'; }
  function astRow(a) { if (isIR(a)) return irRow(a); var ok = +a.value > 0;
    return '<div class="s-ast" data-aid="' + esc(a.id) + '"><div class="s-ah"><button type="button" class="s-an" data-act="sh" data-v="asset:' + esc(a.id) + '"><b>' + esc(a.name || KN[a.kind]) + '</b><small>' + esc(kindSub(a)) + '</small></button>' +
      '<label class="s-val"><input type="text" inputmode="decimal" class="' + (ok ? '' : 'no') + '" data-sf="val" data-id="' + esc(a.id) + '" value="' + esc(eokIn(a.value)) + '" placeholder="시가" aria-label="' + esc(a.name) + ' 시가(억)"' + (a.sv && a.sv.on ? ' disabled title="주식 평가액 반영 중 · 추가 기입에서 고침"' : '') + '><b>억</b></label>' +
      '<button type="button" class="s-x" data-sa="rmA" data-id="' + esc(a.id) + '" aria-label="' + esc(a.name) + ' 빼기">−</button></div>' +
      '<div class="s-own"><span class="ol">명의</span>' + ownChips(a) + '</div>' + shareRow(a.owners, a.id, 'own') + liveRow(a) + (ok ? '' : '<div class="s-warn" style="margin-top:6px">시가를 넣어 주세요 — 넣기 전엔 계산에서 뺌</div>') + '</div>'; }
  function addAssetList(cls) { return '<div class="s-list ' + (cls || '') + '">' + KADD.map(function (k) { return '<button type="button" class="s-row" data-sa="addA" data-v="' + k[0] + '"><span><span class="pl">+</span><b>' + esc(k[1]) + '</b></span><span class="rt">' + esc(k[2]) + '</span></button>'; }).join('') + '</div>'; }
  
  function heirTxt() { var r = R(), H = r && r.heirs; if (!H) return '계산 중'; if (!H.list || !H.list.length) return '상속인 없음(민법 §1000)';
    return H.list.slice().sort(function (a, b) { return (b.spouse ? 1 : 0) - (a.spouse ? 1 : 0); }).map(function (x) { var q = personOf(x.id); return esc(pn(q)) + '(' + esc(x.spouse ? '배우자' : roleOf(q)) + ') ' + Math.round(x.share * 1000) / 10 + '%'; }).join(', '); }
  function own(a, id) { return (a.owners || []).some(function (o) { return o.who === id; }); }
  function pctOf(a, id) { var o = (a.owners || []).filter(function (x) { return x.who === id; })[0]; return o ? +o.pct : 0; }
  
  function missing() { var s = S(), L = [];
    if (!s.assets.length) L.push('재산 — 피상속인 재산을 하나 이상 넣어 주세요');
    s.assets.forEach(function (a) { if (!(+a.value > 0)) L.push((a.name || KN[a.kind]) + ' — 시가'); if (!(a.owners || []).length && !isIR(a)) L.push((a.name || KN[a.kind]) + ' — 명의'); });
    by('corp').forEach(function (c) { if (!(c.holders || []).length) L.push(pn(c) + ' — 주주'); });
    return L; }
  function leftBox() { var L = missing(); return L.length ? '<div class="s-left"><b>결과 전에 남은 칸 ' + L.length + '개</b><ul>' + L.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '<div class="s-left ok">남은 칸 없음 — 결과가 바로 계산됐어요</div>'; }
  
  function brief(opt) { opt = opt || {}; var s = S(), d = dec(), r = R(), h = '<ul class="s-brief">';
    var irA = s.assets.filter(isIR), dA = s.assets.filter(function (a) { return !isIR(a) && own(a, d.id); }), sp = d.rel === 'me' ? spouse() : d.rel === 'spouse' ? me() : null, sA = sp ? s.assets.filter(function (a) { return !own(a, d.id) && own(a, sp.id); }) : [], oA = s.assets.filter(function (a) { return !isIR(a) && dA.indexOf(a) < 0 && sA.indexOf(a) < 0; });
    var tot = dA.reduce(function (t, a) { return t + (+a.value || 0) * pctOf(a, d.id) / 100; }, 0);
    var at = function (a, id) { return esc(a.name || KN[a.kind]) + ' ' + (+a.value > 0 ? eok(a.value) : '<span class="miss">시가 ?</span>') + ((a.owners || []).length > 1 ? '(지분 ' + pctOf(a, id) + '%)' : ''); };
    h += '<li><span>피상속인</span><span><button type="button" class="lk2" data-act="sh" data-v="dec">' + esc(pn(d)) + '</button> ' + esc(ageTxt(d)) + (d.res === false ? ', 비거주자' : '') + ' — 상속개시 ' + (+s.years) + '년 뒤(가정)</span></li>';
    h += '<li><span>상속인·법정상속분</span><span>' + heirTxt() + '</span></li>';
    h += '<li><span>상속재산</span><span>' + (dA.length ? dA.map(function (a) { return at(a, d.id); }).join(', ') + ' — 피상속인 몫 계 <b>' + eok(tot) + '</b>' : '<span class="miss">피상속인 명의 재산 없음</span>') + '</span></li>';
    if (irA.length) h += '<li><span>사망보험금·퇴직금</span><span>' + irA.map(function (a) { return esc(a.name || KN[a.kind]) + ' ' + (+a.value > 0 ? eok(a.value) : '<span class="miss">금액 ?</span>') + '(' + ((a.owners || []).length ? (a.owners || []).map(function (o) { return esc(pn(personOf(o.who))) + ' ' + o.pct + '%'; }).join(', ') : '법정상속분') + ')'; }).join(', ') + ' — 상속재산으로 봄</span></li>';
    if (sA.length) h += '<li><span>' + esc(pn(sp)) + ' 명의</span><span>' + sA.map(function (a) { return at(a, sp.id); }).join(', ') + ' — 2차 상속 때 봄</span></li>';
    if (oA.length) h += '<li><span>그 밖 명의</span><span>' + oA.map(function (a) { return esc(a.name || KN[a.kind]) + ' ' + (+a.value > 0 ? eok(a.value) : '?') + '(' + (a.owners || []).map(function (o) { return esc(pn(personOf(o.who))) + ' ' + o.pct + '%'; }).join(', ') + ')'; }).join(', ') + ' — 상속재산 아님</span></li>';
    var PS = s.past || [];
    h += '<li><span>10년 안 사전증여</span><span>' + (PS.length ? PS.map(function (x) { var q = personOf(x.to); return '<button type="button" class="lk2" data-act="sh" data-v="past:' + esc(x.id) + '">' + esc(q ? pn(q) : '받은 사람 ?') + ' ' + (+x.amount > 0 ? eok(x.amount) : '?') + (x.date ? '(' + x.date.slice(0, 7).replace('-', '.') + ')' : '') + '</button>'; }).join(', ') + ' ' : '없음 ') + '<button type="button" class="lk2" data-act="addPast">+ 이미 준 것</button></span></li>';
    var RT = Array.isArray(s.recv) ? RV().targets() : null;
    var gl = s.goal === 'give' && RT ? (RT.length ? RT.map(function (id) { return pn(personOf(id)); }).join(', ') + '에게 사전 이전' : '받을 사람 체크 필요') : s.goal === 'custom' ? '직접 정한 안 ' + (s.plans || []).length + '개' : s.goal === 'sell' ? '제3자 양도(매매)' : s.goal === 'none' ? '현행 유지(세액만)' : (kids().length ? '자녀에게 사전 이전' : sp ? '배우자에게 사전 이전' : '가족에게 사전 이전');
    h += '<li><span>비교 안</span><span><button type="button" class="lk2" data-act="sh" data-v="goal">' + esc(gl) + '</button> vs 현행 유지 — 방법·시기 = 엔진 비교</span></li>';
    if (opt.total && r && r.plans && s.assets.some(aOk)) { var base = r.plans[0], bp = r.plans.filter(function (x) { return x.key === r.best; })[0] || base;
      h += '<li><span>결과</span><span>세금 합 <b>' + eok(bp.total) + '</b>' + (bp === base ? ' (현행 유지)' : ' <b style="color:var(--risk)">▼' + eok(base.total - bp.total) + '</b> — 추천 : ' + esc(bp.name)) + '</span></li>'; }
    return h + '</ul>'; }

  window.SIAN = { boot: boot, refresh: refresh, esc: esc, eok: eok, eokIn: eokIn, S: S, R: R, P: P, by: by, me: me, spouse: spouse, kids: kids, grandsOf: grandsOf, inlawsOf: inlawsOf, personOf: personOf, pn: pn, dec: dec, roleOf: roleOf, ageTxt: ageTxt, isMinor: isMinor,
    pBox: pBox, recvRow: recvRow, shareRow: shareRow, corpAsm: corpAsm, addBtn: addBtn, astRow: astRow, addAssetList: addAssetList, ownChips: ownChips, holdChips: holdChips, brief: brief, leftBox: leftBox, missing: missing, heirTxt: heirTxt, seg: seg, RN: RN, KN: KN, KADD: KADD, aOk: aOk };

  
  var X = window.SIAN, esc = X.esc;
  
  function kidGroup(list) { return list.map(function (c) { var IL = X.inlawsOf(c.id), G = X.grandsOf(c.id), solo = !IL.length;
      return '<div class="a-bd' + (solo ? ' solo' : '') + '"><div class="a-pair">' + X.pBox(c) + '<span class="a-eq" aria-hidden="true"></span>' +
        (IL.length ? IL.map(function (q) { return X.pBox(q); }).join('') : X.addBtn('addInlaw', '+ 배우자<span class="s-asm">(사위·며느리)</span>', ' data-id="' + esc(c.id) + '"')) + '</div>' +
        '<div class="a-gk' + (G.length ? '' : ' none') + '">' + (G.length ? G.map(function (g) { return '<div class="a-gi">' + X.pBox(g) + '</div>'; }).join('') : '<div class="a-gi">' + X.addBtn('addGrand', '+ 손주', ' data-id="' + esc(c.id) + '"', 'sm') + '</div>') + '</div>' +
        (G.length ? '<div class="a-ga">' + X.addBtn('addGrand', '+ 손주', ' data-id="' + esc(c.id) + '"', 'sm') + '</div>' : '') + '</div>'; }).join(''); }
  function fam() { var m = X.me(), sp = X.spouse(), K = X.kids(), par = X.by('parent'), sib = X.by('sibling'), corp = X.by('corp'), h = '';
    var oth = X.P().filter(function (p) { return p.rel === 'other' || ((p.rel === 'grand' || p.rel === 'inlaw') && !X.personOf(p.of)); });
    h += '<div class="s-h">가족관계 <small>☑ 체크 = 받을 사람 · 나이·거주 = 상자에서 바로 · 이름 누르면 자세히</small></div>';
    h += '<div class="a-gen"><div class="a-lab">부모</div><div class="a-row">' + par.map(function (p) { return X.pBox(p); }).join('') + (par.length < 2 ? X.addBtn('add', '+ 부모(생존)', ' data-v="parent"', 'sm') : '') + '</div></div>';
    h += '<div class="a-gen a-g1"><div class="a-lab">본인 대</div><div class="a-row">';
    h += '<div class="a-cp">' + X.pBox(m) + '<span class="a-eq" aria-hidden="true"></span>' + (sp ? X.pBox(sp) : X.addBtn('add', '+ 배우자', ' data-v="spouse"')) + '</div>';
    h += '<div class="a-side">' + sib.map(function (p) { return X.pBox(p); }).join('') + X.addBtn('add', '+ 형제자매', ' data-v="sibling"', 'sm') + '</div>';
    h += '</div>';
    h += '</div>';
    var both = K.filter(function (c) { return !sp || c.of === 'both' || !c.of; }), mine = sp ? K.filter(function (c) { return c.of === 'me'; }) : [], his = sp ? K.filter(function (c) { return c.of === 'spouse'; }) : [];
    h += '<div class="a-gen a-g2"><div class="a-lab">자녀 · 배우자 · 손주</div>';
    if (mine.length) h += '<div class="a-grp"><div class="a-gl">' + esc(X.pn(m)) + ' 전혼 자녀</div><div class="a-bds">' + kidGroup(mine) + '</div></div>';
    if (both.length) h += '<div class="a-grp">' + (sp && (mine.length || his.length) ? '<div class="a-gl">' + esc(X.pn(m)) + '·' + esc(X.pn(sp)) + ' 사이 자녀</div>' : '') + '<div class="a-bds">' + kidGroup(both) + '</div></div>';
    if (his.length) h += '<div class="a-grp"><div class="a-gl">' + esc(X.pn(sp)) + ' 전혼 자녀<span class="s-asm"> — 피상속인과 친자 관계 아님(상속인 아님)</span></div><div class="a-bds">' + kidGroup(his) + '</div></div>';
    if (!K.length) h += '<div class="s-note" style="margin:2px 0 8px">자녀 없음 — 상속인 = 배우자와 직계존속(부모), 둘 다 없으면 형제자매(민법 §1000)</div>';
    h += '<div class="a-adds">' + X.addBtn('addKid', '+ 자녀', ' data-v="both"', 'sm') + (sp ? X.addBtn('addKid', '+ ' + esc(X.pn(m)) + ' 전혼 자녀', ' data-v="me"', 'sm') + X.addBtn('addKid', '+ ' + esc(X.pn(sp)) + ' 전혼 자녀', ' data-v="spouse"', 'sm') : '') + '</div></div>';
    var cus = X.S().goal === 'custom' && (X.S().plans || []).length;
    h += '<div class="a-gen a-recv"><div class="a-lab">받을 사람(수증자) <span class="s-asm">— 체크한 사람 · 상속인 판정과 따로(민법 그대로)</span></div>' + (cus ? '<div class="s-note">지금 = 직접 정한 안 ' + X.S().plans.length + '개로 계산 중 · 체크를 바꾸면 「체크한 사람에게 사전 이전」으로 바뀜</div>' : X.recvRow()) + '</div>';
    h += '<div class="a-gen"><div class="a-lab">그 밖 가족</div><div class="a-row">' + oth.map(function (p) { return X.pBox(p); }).join('') + X.addBtn('add', '+ 그 밖', ' data-v="other"', 'sm') + '</div></div>';
    
    h += '<div class="a-gen a-corp"><div class="a-lab">가족법인</div><div class="a-row">' + corp.map(function (p) { return X.pBox(p); }).join('') + X.addBtn('add', '+ 가족법인', ' data-v="corp"', 'sm') + '</div>';
    if (!corp.length) h += '<div class="s-note" style="margin-top:8px">가족법인을 넣으면 주주 = 체크한 사람으로 바로 짜요</div>';
    corp.forEach(function (c) { h += '<div class="a-hold"><b>' + esc(X.pn(c)) + ' 주주</b><span class="s-note">받을 사람 체크와 같이 움직임 · 지분 고치면 개인 몫도 같은 비율</span><div class="s-own">' + X.holdChips(c) + '</div>' + X.shareRow(c.holders, c.id, 'hold') + X.corpAsm() + '</div>'; });
    h += '</div>';
    return h; }
  function ast() { var s = X.S(), h = '<div class="s-h">재산 <small>시가 = 억 · 명의 칩 여러 개 = 똑같이, 지분은 아래 칸에서 바로</small></div>';
    h += s.assets.length ? s.assets.map(X.astRow).join('') : '<div class="s-note">아직 재산 없음 — 아래에서 눌러 넣어요</div>';
    h += '<div class="s-sub">재산 더하기</div>' + X.addAssetList('s-grid2');
    return h; }
  
  function light() { var b = document.getElementById('aBrief'); if (!b) return; var L = X.leftBox(); b.innerHTML = L; b.style.display = L ? '' : 'none'; }
  
  function fundCard() { var s = S(), F = UI().fund; if (!F) return ''; var on = F.on(), rk = { me: 1, spouse: 2, parent: 3, child: 4, inlaw: 5, grand: 6, sibling: 7, other: 8, corp: 9 };
    var L = P().filter(function (p) { return p.alive !== false; }), K = kids().map(function (k) { return k.id; });
    L.sort(function (a, b) { var ka = a.rel === 'child' ? K.indexOf(a.id) : a.of && K.indexOf(a.of) >= 0 ? K.indexOf(a.of) : -1, kb = b.rel === 'child' ? K.indexOf(b.id) : b.of && K.indexOf(b.of) >= 0 ? K.indexOf(b.of) : -1;
      var ga = ka >= 0 ? 4 : rk[a.rel], gb = kb >= 0 ? 4 : rk[b.rel]; return ga - gb || ka - kb || rk[a.rel] - rk[b.rel]; });
    
    var need = {}, RC = UI().recv; (RC && RC.targets ? RC.targets() : []).forEach(function (id) { need[id] = 1; });
    L.forEach(function (p) { if (p.rel === 'corp') { need[p.id] = 1; (p.holders || []).forEach(function (o) { need[o.who] = 1; }); }
      if ((p.fund !== '' && p.fund != null) || (p.fundY !== '' && p.fundY != null) || (p.inc !== '' && p.inc != null && +p.inc > 0) || ((p.rel === 'child' || p.rel === 'parent') && p.hh === true)) need[p.id] = 1; });
    need[s.decedent || 'me'] = 1;   
    if (s.g2 && s.g2.open) (s.g2.evs || []).forEach(function (e) { if (e && e.who && e.who !== s.decedent) need[e.who] = 1; });
    var all = L.length, rest = L.filter(function (p) { return !need[p.id]; }).length; if (!s.fundAll) L = L.filter(function (p) { return need[p.id]; });
    var h = '<div class="s-h">자금출처 <small>가진 돈, 연 소득(억) · 비우면 가정 값</small></div>', SD = (F.sal || 1.5e8);
    h += '<label class="fsw"><input type="checkbox" data-sf="fundDef"' + (on ? ' checked' : '') + '> 빈칸 = 기본값(가정)으로 계산 — 자녀·자녀 배우자 2억 + 연 소득 1억, 손주 1억, 가족법인 0, 부모 = 현금·예금 재산</label>';
    h += '<label class="fsw"><input type="checkbox" data-sf="salNet"' + (s.salNet !== false ? ' checked' : '') + '> 연 소득(급여) 세후로 쌓기 — 끄면 세전 그대로</label>';
    var LP = F.live ? F.live() : 50; h += '<label class="fsw"><span style="white-space:nowrap">생활비</span> <input type="number" inputmode="numeric" min="0" max="100" step="5" class="s-in num" style="width:72px" data-sf="livePct" value="' + esc(LP) + '" aria-label="생활비 비율">% <small>세후 급여 중 쓰는 몫 · 임대료와 이자는 세금만 빼고 전부 쌓임</small></label>';
    
    if (L.length) h += '<div class="fr fh" aria-hidden="true"><span></span><small>가진 돈</small><small>연 소득</small></div>';
    L.forEach(function (p) { var f = F.of(p), co = p.rel === 'corp', par = f.par;
      var sub = co ? '가진 현금' : par ? '현금·예금 재산 ' + eok(F.cash(p)) + (p.fund !== '' && p.fund != null ? ' · 덮어씀' : ' · 자동') : RN[p.rel] + (p.rel === 'grand' && personOf(p.of) ? ' · ' + pn(personOf(p.of)) + '의 자녀' : p.rel === 'inlaw' && personOf(p.of) ? ' · ' + pn(personOf(p.of)) + '의 배우자' : '');
      var ph = f.fund != null && f.auto ? eokIn(f.fund) || '0' : '', phY = f.fundY != null && f.autoY ? eokIn(f.fundY) || '0' : '';
      h += '<div class="fr"><span><b>' + esc(pn(p)) + '</b><small>' + esc(sub) + (f.auto ? ' · 가정' : '') + '</small></span>';
      h += '<label class="fi"><input type="text" inputmode="decimal" data-sf="fund" data-id="' + esc(p.id) + '" class="' + (f.auto ? 'auto' : '') + '" value="' + esc(p.fund === '' || p.fund == null ? '' : eokIn(p.fund) || '0') + '" placeholder="' + esc(ph ? ph + ' (가정)' : '모름') + '" aria-label="' + esc(pn(p)) + ' 가진 돈">억</label>';
      var dec = p.id === (s.decedent || 'me'), incSet = p.inc !== '' && p.inc != null, kd = !dec && F.kidInc ? F.kidInc(p) : null, phI = dec ? eokIn(SD) + ' (가정)' : kd != null ? eokIn(kd) + ' (가정)' : '0';
      h += co ? '<span class="fi"></span>' : '<label class="fi"><input type="text" inputmode="decimal" data-sf="inc" data-id="' + esc(p.id) + '" class="' + (!incSet && (dec || kd != null) ? 'auto' : '') + '" value="' + esc(incSet ? eokIn(+p.inc) || '0' : '') + '" placeholder="' + esc(phI) + '" aria-label="' + esc(pn(p)) + ' 연 소득">억</label>';
      
      if (p.rel === 'child') h += '<label class="hh"><input type="checkbox" data-sf="hh" data-id="' + esc(p.id) + '"' + (p.hh === true ? ' checked' : '') + '> 부모와 같은 세대(1세대 주택 수에 넣음 · 지방세법 영 §28의3①)</label>';
      
      if (p.rel === 'parent') { h += '<label class="hh"><input type="checkbox" data-sf="hh" data-id="' + esc(p.id) + '"' + (p.hh === true ? ' checked' : '') + '> 같은 세대(동거봉양 합가)</label>';
        if (p.hh === true) h += '<label class="hh hg"><span>합가한 해</span><input type="number" inputmode="numeric" min="1950" max="2100" step="1" class="s-in num' + (p.hgY === '' || p.hgY == null ? ' auto' : '') + '" data-sf="hgY" data-id="' + esc(p.id) + '" value="' + esc(p.hgY === '' || p.hgY == null ? '' : p.hgY) + '" placeholder="모름" aria-label="' + esc(pn(p)) + ' 합가한 해">년<small>' + (p.hgY === '' || p.hgY == null ? '빈칸 = 합가 10년 안(가정)' : '종부세 각각 1세대 ~' + (+p.hgY + 9) + '년') + '</small></label>'; }
      if (p.rel === 'grand') h += '<label class="hh"><input type="checkbox" data-sf="hh" data-id="' + esc(p.id) + '"' + (p.hh !== false ? ' checked' : '') + '> ' + esc(personOf(p.of) ? pn(personOf(p.of)) : '부모') + '와 같은 세대(기본)</label>';
      h += '</div>'; });
    if (!L.length) h += '<div class="s-note">받을 사람을 체크하면 여기에 나와요</div>';
    if (rest || s.fundAll) h += '<button type="button" class="s-more fmore" data-fundall="1" aria-expanded="' + !!s.fundAll + '">' + (s.fundAll ? '해당되는 사람만 보기' : '그 밖 ' + rest + '명 보기') + '</button>';
    return h + '<div class="s-note">연 소득 = 급여로 보고 임대료·이자와 합쳐 종합과세(근로소득공제 뒤) · 해마다 자금출처 += 세후 급여 − 생활비 + 세후 임대료·이자 − 보유세 · 자녀가 살 돈보다 값이 크면 매매·저가양도·현물출자 양도 몫을 자동으로 줄임(상증법 §45 증여 추정)</div>'; }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-fundall]'); if (!b) return; S().fundAll = !S().fundAll; var fu = document.getElementById('aFund'); if (fu) fu.innerHTML = fundCard(); });
  function render() { if (RV().sync) RV().sync(); document.getElementById('aFam').innerHTML = fam(); document.getElementById('aAst').innerHTML = ast(); var fu = document.getElementById('aFund'); if (fu) fu.innerHTML = fundCard(); light(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { X.boot({ render: render, light: light, root: 'sian' }); }); else X.boot({ render: render, light: light, root: 'sian' });
})();
