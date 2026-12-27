
(function () {
  'use strict';
  var EOK = 1e8, KEY = 'serin2_v2';
  var RN = { me: '본인', spouse: '배우자', child: '자녀', grand: '손주', inlaw: '사위·며느리', parent: '부모', sibling: '형제자매', other: '그 밖', corp: '법인' };
  var KN = { house: '주택', officetel: '오피스텔', bldg: '상가·건물', land: '토지', cash: '현금·예금', listed: '상장주식', stock: '비상장 회사 주식', corp: '법인 지분', ins: '사망보험금', ret: '퇴직금(사망 때)' };   
  var VB = [['give', '이전(방법은 자동 비교)'], ['buy', '취득(매입·신축)'], ['sell', '양도(제3자 매매)'], ['hold', '보유'], ['incorp', '법인 현물출자'], ['rent', '임대 개시']];
  var VBN = { give: '이전', buy: '취득', sell: '양도', hold: '보유', incorp: '현물출자', rent: '임대 개시' };
  var HI = [['region', '지역가입자'], ['work', '직장가입자'], ['dep', '피부양자']];
  var TAXC = { '상속세': '#1F3A68', '증여세': '#3E68A6', '법인세': '#2A5C8A', '양도세': '#7FA3D6', '취득세': '#4D6280', '상속 취득세': '#8E9DB6', '등록면허세': '#A9B8CF', '보유세(재산세 + 종부세)': '#BCD0EC', '임대소득세': '#9CC3E4', '이자소득세': '#C7DCEF', '건강보험료(지역)': '#DCE4F0' };   
  var SAMPLES = window.ISV2_SAMPLES || [];
  var S = null, R = null, SEL = 0, SELUSER = false, ERR = '', NOW = null, G2R = null, G3 = {}, G3Q = null, timer = null, SAMPLE_ID = '';
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function todayYmd() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function won(v) { return Math.round(v).toLocaleString('ko-KR') + '원'; }
  
  function eok(v) { v = Math.round(+v || 0); var s = v < 0 ? '−' : '', a = Math.abs(v);
    if (a >= EOK) return s + (Math.round(a / EOK * 100) / 100).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '억';
    if (a >= 1e4) return s + Math.round(a / 1e4).toLocaleString('ko-KR') + '만';
    return s + a.toLocaleString('ko-KR') + '원'; }
  function eokIn(v) { return v ? String(Math.round(v / EOK * 10000) / 10000) : ''; }
  function nm(id) { var p = S.people.filter(function (x) { return x.id === id; })[0]; if (p) return p.name || RN[p.rel]; var b = buyOf(id); if (b) return b.name; if (G2R && G2R.ents) { var e2 = G2R.ents.filter(function (z) { return z.id === id; })[0]; if (e2) return e2.name; } if (R && R.plans[SEL] && R.plans[SEL].ents) { var e = R.plans[SEL].ents.filter(function (z) { return z.id === id; })[0]; if (e) return e.name; } return id; }
  function buyOf(id) { var f = null; (S.plans || []).forEach(function (pl) { pl.sents.forEach(function (x) { if (x.verb === 'buy' && x.buy && x.buy.id === id) f = x.buy; }); }); return f; }
  function aname(id) { var a = S.assets.filter(function (x) { return x.id === id; })[0]; if (a) return a.name || KN[a.kind]; var b = buyOf(id); return b ? (b.name || KN[b.kind]) : id; }
  function uid(p) { return p + Math.random().toString(36).slice(2, 7); }
  function isIR(a) { return !!a && (a.kind === 'ins' || a.kind === 'ret'); }   
  function aOk(a) { return !isIR(a) && +a.value > 0 && (a.owners || []).length > 0; }
  function isRE(k) { return k === 'house' || k === 'officetel' || k === 'bldg' || k === 'land'; }
  
  function stdRate(a) { return a.kind === 'house' ? 0.7 : a.kind === 'land' ? 0.3 : a.kind === 'officetel' ? (a.homeUse ? 0.7 : 0.5) : a.kind === 'bldg' ? 0.5 : 0; }
  function stdRateLab(a) { return a.kind === 'house' ? '아파트·주택 시가의 70%' : a.kind === 'land' ? '토지 시가의 30%' : a.kind === 'officetel' ? (a.homeUse ? '주거용 오피스텔 = 주택 시가의 70%' : '오피스텔 = 상가 시가의 50%') : '상가·건물 시가의 50%'; }
  function stdNo(a) { return isRE(a.kind) && (a.std === '' || a.std == null || !(+a.std > 0)); }
  function stdDef(a) { return stdNo(a) && +a.value > 0 ? Math.round(+a.value * stdRate(a)) : null; }
  
  var SV_SH = 10000, SV_PER = 5000, SV_RE = [['lt50', '50% 미만', 0], ['ge50', '50% 이상', 0.5], ['ge80', '80% 이상', 0.8]];
  function svSh(a) { return +a.shares > 0 ? Math.round(+a.shares) : SV_SH; }
  function svPer(a) { return +a.acqPer > 0 ? +a.acqPer : SV_PER; }
  function svHas(x) { return x !== '' && x != null && isFinite(+x); }
  function svReOf(a) { var k = (a.sv || {}).re; return SV_RE.filter(function (r) { return r[0] === k; })[0] || SV_RE[0]; }
  function svIn(a) { var v = a.sv || {}, ni = [v.n1, v.n2, v.n3];
    if (a.kind !== 'stock' || !svHas(v.na) || !ni.some(svHas)) return null;
    return { shares: +v.total > 0 ? Math.round(+v.total) : svSh(a), netIncomes: ni.map(function (x) { return svHas(x) ? +x : ''; }), netAsset: +v.na, realEstateRatio: svReOf(a)[2], isMaxShareholder: true, isSME: a.sme !== false, baseDate: S.date }; }
  function svCalc(a) { var p = svIn(a); if (!p) return null; var TE = window.TaxEngine; if (!TE || !TE.valuateShare) return { err: '평가 엔진 없음' };
    var r; try { r = TE.valuateShare(p); } catch (e) { return { err: String(e && e.message || e) }; }
    if (!r || r.error) return { err: r ? r.error : '평가 엔진 오류' };
    return { per: r.finalValue, total: r.finalValue * svSh(a), r: r, p: p }; }
  function svSync(a) { var v = a.sv, c = a.kind === 'stock' ? svCalc(a) : null;
    if (c && !c.err) { if (!v.on) { v.mkt = a.value; v.on = true; } else if (+a.value !== +v.last) v.mkt = a.value; a.value = c.total; v.last = c.total; }
    else if (v && v.on) { if (+a.value === +v.last) a.value = v.mkt == null ? '' : v.mkt; v.on = false; v.last = null; }
    return c; }
  function svAcqDef(a) { return a.acq === '' || a.acq == null; }
  function svAcqTxt(a) { var q = svAcqDef(a) ? svSh(a) * svPer(a) : +a.acq || 0, v = +a.value || 0;
    return '산 값(취득가) ' + eok(q) + (svAcqDef(a) ? (+a.shares > 0 || +a.acqPer > 0 ? '(주당 ' + svPer(a).toLocaleString('ko-KR') + '원 × ' + svSh(a).toLocaleString('ko-KR') + '주)' : '(가정 : 주당 5,000원 × 1만 주 · 「추가 기입」에서 고침)') : '(직접 넣은 값)') + (v > 0 ? ' → 지금 ' + eok(v) + (v >= q ? ', ' + eok(v - q) + ' 커짐' : '') : ''); }
  function svOut(a) { var c = svCalc(a), v = a.sv || {}, mk = v.on ? v.mkt : a.value;
    if (!c) return '<div class="hint">순자산과 순이익(1년 이상)을 넣으면 1주 값을 계산하고, 그 평가액이 위 시가 대신 들어가요 · 지금 = 위 시가 ' + (+mk > 0 ? eok(mk) : '없음') + '</div>';
    if (c.err) return '<div class="s-warn">평가 안 됨 — ' + esc(c.err) + '</div>';
    var r = c.r;
    return '<div class="svr"><b>주식 평가액 반영 : ' + eok(c.total) + ' · 위 시가 대신</b><small>1주 ' + r.finalValue.toLocaleString('ko-KR') + '원 × ' + svSh(a).toLocaleString('ko-KR') + '주 · ' + esc(r.method) + ' · 순손익가치 ' + r.incomePerShare.toLocaleString('ko-KR') + '원, 순자산가치 ' + r.assetPerShare.toLocaleString('ko-KR') + '원' + (r.floorApplied ? ' · 순자산가치 ' + Math.round(r.floorRate * 100) + '% 하한 적용' : '') + ' · ' + esc(r.premiumNote) + '</small>' +
      '<small>가정 : 최대주주 등(가족 주식) · 평가기준일 = 기준일 ' + esc(S.date) + (+v.total > 0 ? '' : ' · 발행주식총수 = 위 주식 수') + ' · 위 시가 ' + (+mk > 0 ? eok(mk) : '없음') + '(평가 칸을 비우면 다시 이 값)</small></div>'; }
  
  function evenOw(list) { var n = list.length; if (!n) return []; var base = Math.floor(1000 / n) / 10;   
    return list.map(function (w, k) { return { who: w, pct: k === n - 1 ? Math.round((100 - base * (n - 1)) * 10) / 10 : base }; }); }
  
  var CORP_SH = 10000, CORP_PAR = 5000;
  function corpEven(list) { var n = list.length; if (!n) return []; var base = Math.floor(CORP_SH / n), left = CORP_SH - base * n, old = 0;
    list.forEach(function (w, k) { var p = personOf(w), o = personOf(list[old]); if (p && o && (+p.age || 0) > (+o.age || 0)) old = k; });
    return list.map(function (w, k) { return { who: w, pct: Math.round((base + (k === old ? left : 0)) / CORP_SH * 10000) / 100 }; }); }
  function toggleOw(arr, who, corp) { var cur = (arr || []).map(function (o) { return o.who; }); cur = cur.indexOf(who) >= 0 ? cur.filter(function (x) { return x !== who; }) : cur.concat([who]); return corp ? corpEven(cur) : evenOw(cur); }
  
  var PIN = {};
  function setShare(arr, who, v, key) { var me = (arr || []).filter(function (o) { return o.who === who; })[0]; if (!me) return arr; v = Math.max(0, Math.min(100, Math.round((+v || 0) * 100) / 100));
    var oth = arr.filter(function (o) { return o !== me; }); if (!oth.length) { me.pct = 100; return arr; }
    var pin = PIN[key] && PIN[key] !== who ? PIN[key] : null, pool = oth.filter(function (o) { return o.who !== pin; }); if (!pool.length) pool = oth;
    var fixed = oth.filter(function (o) { return pool.indexOf(o) < 0; }).reduce(function (t, o) { return t + (+o.pct || 0); }, 0);
    if (v > 100 - fixed) { pool = oth; fixed = 0; } var rest = Math.round((100 - fixed - v) * 100) / 100, cs = pool.reduce(function (t, o) { return t + (+o.pct || 0); }, 0), got = 0;
    me.pct = v; pool.forEach(function (o, k) { var x = k === pool.length - 1 ? Math.round((rest - got) * 100) / 100 : Math.round((cs > 0 ? rest * (+o.pct || 0) / cs : rest / pool.length) * 100) / 100; o.pct = Math.max(0, x); got += o.pct; });
    PIN[key] = who; return arr; }
  
  function ymd(s) { s = String(s == null ? '' : s).trim(); var m = /^(\d{4})(\d{2})(\d{2})$/.exec(s) || /^(\d{4})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})\s*[.일]?$/.exec(s); if (!m) return '';
    var y = +m[1], mo = +m[2], d = +m[3], dt = new Date(y, mo - 1, d); if (y < 1900 || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return ''; return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2); }
  
  var SLK = [[0, 0], [450, 10], [650, 30], [1000, 100]];
  function sl2v(p) { p = Math.max(0, Math.min(1000, +p || 0)); for (var i = 1; i < SLK.length; i++) if (p <= SLK[i][0]) { var a = SLK[i - 1], b = SLK[i], v = a[1] + (p - a[0]) / (b[0] - a[0]) * (b[1] - a[1]), st = v < 10 ? 0.1 : v < 30 ? 0.5 : 1; return Math.round(Math.round(v / st) * st * 10) / 10; } return 100; }
  function v2sl(v) { v = Math.max(0, +v || 0); if (v >= 100) return 1000; for (var i = 1; i < SLK.length; i++) if (v <= SLK[i][1]) { var a = SLK[i - 1], b = SLK[i]; return Math.round(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } return 1000; }

  
  
  function upg(s) { s.plans.forEach(function (pl) { pl.sents.forEach(function (x) { if (!x.verb) x.verb = 'give'; if (x.how === 'inherit') x.when = 'inherit'; delete x.how; delete x.price; if (!x.items) x.items = []; if (!x.to) x.to = []; }); }); if (!Array.isArray(s.past)) s.past = []; return s; }
  function fromSample(f) { var s = clone(f); s.date = s.date || '2026-12-25'; s.years = s.years || 20; s.gProp = s.gProp == null ? 3 : s.gProp; s.gOther = s.gOther == null ? 3 : s.gOther;
    s.decedent = s.decedent || 'me'; s.people.forEach(function (p) { if (!p.name) p.name = RN[p.rel]; }); defNames(s); s.goal = 'custom'; return upg(s); }
  
  function defNames(s) { var P = s.people, me = P.filter(function (p) { return p.rel === 'me'; })[0], sp = P.filter(function (p) { return p.rel === 'spouse'; })[0], d = P.filter(function (p) { return p.id === s.decedent; })[0];
    var kids = P.some(function (p) { return p.rel === 'child'; }), up = d && d.rel === 'parent';
    if (me && (me.name === '나' || me.name === '본인' || !me.name)) { me.name = up || !kids ? '본인' : '아버지'; if (!me.sex) me.sex = 'm'; }
    if (sp && (sp.name === '배우자' || !sp.name) && me && me.name === '아버지') { sp.name = '어머니'; if (!sp.sex) sp.sex = 'f'; } return s; }
  
  function blank() { var P = [{ id: 'me', rel: 'me', name: '아버지', sex: 'm', age: 65 }, { id: 'sp', rel: 'spouse', name: '어머니', sex: 'f', age: 62 }];
    [['c1', '첫째', 'g1', 'g2', '손주1', '손주2'], ['c2', '둘째', 'g3', 'g4', '손주3', '손주4']].forEach(function (k) {
      P.push({ id: k[0], rel: 'child', name: k[1], age: 35, of: 'both' }, { id: k[0] + 's', rel: 'inlaw', name: k[1] + ' 배우자', age: 35, of: k[0] }, { id: k[2], rel: 'grand', name: k[4], age: 10, of: k[0] }, { id: k[3], rel: 'grand', name: k[5], age: 10, of: k[0] }); });
    return { title: '빈 판', date: '2026-12-25', years: 20, gProp: 3, gOther: 3, decedent: 'me', goal: 'give', people: P, assets: [], plans: [], past: [], recv: ['c1', 'c2'] }; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ S: S, id: SAMPLE_ID })); } catch (e) {} }
  function load() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.S && o.S.people) { S = defNames(upg(o.S)); if (!S.goal) S.goal = 'custom'; SAMPLE_ID = o.id || ''; return true; } } catch (e) {} return false; }

  
  var FUND_DEF = { child: [2 * EOK, 5e7], inlaw: [2 * EOK, 5e7], grand: [1 * EOK, 0], corp: [0, 0] };
  var MINOR_FUND0 = true;   
  
  var ACQ_RATE = 0.2, ACQ_YEARS = 10 , DEP_RATE = 0.03, RENT_RATE = 0.03, SAL_DEF = 1.5e8;   
  function rentDef(a) { return a.kind === 'bldg' && +a.value > 0 ? Math.round(+a.value * RENT_RATE) : null; }
  function blankV(v) { return v === '' || v == null; }
  function acqDef(a) { return a.kind === 'cash' || a.kind === 'listed' || a.kind === 'stock' || !(+a.value > 0) ? null : Math.round(+a.value * ACQ_RATE); }
  function acqDateDef() { var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(S.date || ''); return d ? (+d[1] - ACQ_YEARS) + '-' + d[2] + '-' + (d[2] === '02' && d[3] === '29' ? '28' : d[3]) : null; }
  function acqDateNo(a) { return !/^\d{4}-\d{2}-\d{2}$/.test(a.acqDate || ''); }
  function depDef(a) { return a.kind === 'bldg' && +a.value > 0 ? Math.round(+a.value * DEP_RATE) : null; }
  function depOf(a) { return blankV(a.deposit) ? (depDef(a) || 0) : +a.deposit || 0; }
  
  function asmX() { var ER = window.ISV && window.ISV.R || {}, lr = S.loanRate === '' || S.loanRate == null ? 4 : +S.loanRate, L = [
    '임대 비용(공실, 수선, 관리) = 0원으로 봄 · 임대소득세는 경비율로만 계산',
    '세법 = ' + Math.max(+S.years || 0, 30) + '년 뒤에도 올해 세법 그대로라고 봄(세율, 공제, 공정시장가액비율)',
    '산 값(취득가액)을 모르는 재산 = 가정값(시가 × ' + Math.round(ACQ_RATE * 100) + '%, ' + ACQ_YEARS + '년 전 취득) → 매매, 저가양도, 부담부증여의 양도세가 그 가정에 좌우됨',
    '대출 = 이자만 냄(연 ' + lr + '%) · 원금은 상속 때 채무',
    ER.storyPt27 ? '2027년분부터 재산세 1주택 특례가 끝난다고 봄(문언대로 · 해마다 연장돼 온 규정이라 연장되면 보유세가 줄어듦 · 지방세법 §111의2, 시행령 §109①2호 단서)' : '재산세 1세대 1주택 특례(공정시장가액비율 43~45%, 공시 9억 이하 특례세율)는 2027년 뒤에도 이어진다고 봄(지방세법 시행령 §109①2호 단서, §111의2)',
    '종부세 공정시장가액비율 = 개정법 하한 70%로 봄(종부세법 §8① 2027 시행판 · 시행령 §2의4는 아직 60%)',
    '이자소득세 = 가족 모두의 예금 이자(자녀 본인 급여 저축분 포함) · 안끼리 차이는 넘긴 재산에서 생김',
    '상속개시일 = 기준일 + N년 + 1일 → 화면의 「5년 뒤」「10년 뒤」 = 그날(사전증여 합산 기간 5년, 10년을 하루 넘김)'];
    if (ER.storyJbsYr) L.push('보유세(재산세·종부세) 해 = 기준일 뒤 처음 오는 6월 1일이 속한 해부터', '종부세 2028년분부터의 3주택 이상·조정대상지역 세율과 공정시장가액비율 80% = 시행령 개정 전 · 정부 계획값', '보유세 세부담 상한(종부세법 §10 · 150%)은 안 넣음(법이 바뀌는 첫 해에 실제보다 많게 나올 수 있음)', '부부 공동명의 1주택 = 1세대 1주택 신청을 부부 중 세금이 적은 사람으로 한다고 봄(종부세법 시행령 §5의2③)');
    if (fundOn()) L.push('자녀·자녀 배우자 연 소득 빈칸 = ' + eok(KID_INC) + ' 가정 · 만 19세가 되는 해부터(그 전 = 소득 없음)');
    if (fundOn() && MINOR_FUND0) L.push('가진 돈 빈칸 = 자녀·자녀 배우자 ' + eok(FUND_DEF.child[0]) + ', 손주 ' + eok(FUND_DEF.grand[0]) + ' 가정 · 만 19세 미만(기준일 나이)은 0');
    if (ER.storyDepFollow) L.push('임대보증금은 재산을 따라감 : 증여하면 보증금 몫은 부담부증여(받는 사람이 떠안음 · 준 사람 양도세), 매매는 보증금 인수분만큼 대금에서 빠짐 · 담보대출은 고른 방법대로(주택임대차보호법 §3④, 상가건물 임대차보호법 §3②)');
    if (ER.storyHRent) L.push('자동 보증금(거주 아닌 주택, 상가·건물 빈칸) = 받은 돈은 이미 예금 칸에 들어 있거나 집 살 때 쓴 것으로 봄 · 실제 보증금을 넣으면 그 값', '임대보증금은 해가 가도 처음 금액(오르지 않음 · 임대료만 부동산 오름률로 오름)');
    if (ER.storyLtv > 0) L.push('대출 한도 = 매입가의 ' + Math.round(ER.storyLtv * 100) + '%(은행 대출 + 그 재산 임대보증금) · 넘으면 못 삼(그 매입을 뺌) · 가족 공동 매입은 한 사람이라도 넘으면 전체를 못 삼', '부모가 가족법인에 빌려주는 돈(무이자 대여)은 대출 한도 밖으로 봄');
    if (ER.storyYuryu) L.push('유류분 = 추정(민법 §1112~§1114, §1118) · 증여재산은 상속개시 때 값 · 경고만, 세금 합과 순위에 안 넣음');
    L.push('상속세 낼 현금 = 피상속인 몫 예금 + 상장주식으로 상속세 + 상속 취득세를 내는지 봄 · 담보대출·보증금은 이어받는다고 봄 · 상속인 본인 돈과 사망보험금은 안 봄');
    
    if (ER.storySpCap) { var spc = (R && R.plans && R.plans[SEL] && R.plans[SEL].spCap) || (R && R.plans || []).map(function (p) { return p.spCap; }).filter(Boolean)[0]; if (spc) L.push('배우자 = 배우자상속공제 한도(' + eok(spc.lim) + ')까지 받음 · 나머지는 ' + spc.to.map(nm).join(', ') + '에게 법정상속분 비율로(협의분할 가정 · 상증법 §19①) · 배우자 몫을 정하려면 상속 문장'); }
    L.push('2차 상속 = 배우자 기대여명 뒤 사망 가정 · 참고(세금 합과 순위는 1차까지)'); return L; }
  function asmAll() { return (R && R.defaults || []).concat(asmX()); }
  function asmAcq() { var n = S.assets.filter(function (a) { return aOk(a) && acqDef(a) != null && blankV(a.acq); }).length, m = S.assets.filter(function (a) { return aOk(a) && depDef(a) != null && blankV(a.deposit); }).length;
    return (n ? ', 산 값 안 넣은 재산 ' + n + '개 = 시가 20%, ' + ACQ_YEARS + '년 전 취득' : '') + (m ? ', 상가·건물 임대보증금 안 넣은 ' + m + '개 = 시가 3%' : ''); }
  
  var KID_INC = 1e8;
  function liveP() { return S.livePct === '' || S.livePct == null || !isFinite(+S.livePct) ? 50 : Math.min(100, Math.max(0, +S.livePct)); }
  function salGP() { return S.salG === '' || S.salG == null || !isFinite(+S.salG) ? 3 : Math.min(30, Math.max(0, +S.salG)); }   
  
  function rNum(v, d) { return v === '' || v == null || !isFinite(+v) ? d : Math.min(30, Math.max(0, +v)); }
  function rCash() { return rNum(S.gCash, rNum(S.gOther, 3)); }
  function rStk() { return rNum(S.gStk, rNum(S.gOther, 3)); }
  function rInfl() { return rNum(S.infl, salGP()); }
  var RTS = [['gCash', '예금 이자', '현금·예금, 쌓이는 돈'], ['gStk', '비상장 오름', '비상장주식, 법인 지분'], ['gProp', '부동산 오름', '시가, 공시가격'], ['infl', '물가', '급여, 임대료, 상장주식']]   ;
  function rGet(k) { return k === 'gCash' ? rCash() : k === 'gStk' ? rStk() : k === 'gProp' ? rNum(S.gProp, 3) : rInfl(); }
  function rSet(k, v) { var c = rCash(), st = rStk(), pr = rNum(S.gProp, 3), nf = rInfl(); v = rNum(v, 3); S.gCash = c; S.gStk = st; S.gProp = pr; S.infl = nf;
    if (k === 'all') S.gCash = S.gStk = S.gProp = S.infl = v; else if (RTS.some(function (r) { return r[0] === k; })) S[k] = v; S.gOther = S.gStk; S.salG = S.infl; }
  function rTxt() { return '예금 이자 연 ' + rCash() + '%, 비상장주식 연 ' + rStk() + '%, 부동산 연 ' + rNum(S.gProp, 3) + '%, 물가(급여·임대료·상장주식) 연 ' + rInfl() + '%'; }
  function rateBox() { var vs = RTS.map(function (r) { return rGet(r[0]); }), same = vs.every(function (v) { return v === vs[0]; }), av = Math.round(vs.reduce(function (a, v) { return a + v; }, 0) / vs.length * 2) / 2;
    var one = function (k, lab, sub, v, txt) { return '<label class="rt-i' + (k === 'all' ? ' rt-all' : '') + '"><span class="rt-h"><b>' + lab + '</b><em>' + txt + '</em></span><input type="range" min="0" max="10" step="0.5" value="' + v + '" data-rt="' + k + '" aria-label="' + lab + '">' + (sub ? '<small>' + sub + '</small>' : '') + '</label>'; };
    
    return '<details class="det rt" id="cRate" data-open="rate"' + (OPEN.rate ? ' open' : '') + '><summary>오름률 가정 :<small>' + RTS.map(function (r, i) { var t = r[1].split(' ')[0] + ' ' + vs[i] + '%'; return vs[i] !== 3 ? '<b class="rt-x">' + t + '</b>' : t; }).join(', ') + ' ▾</small></summary><div class="rt-g">' +
      RTS.map(function (r, i) { return one(r[0], r[1], r[2], vs[i], '연 ' + vs[i] + '%'); }).join('') + '</div>' + one('all', '넷 한번에', '', same ? vs[0] : av, same ? '연 ' + vs[0] + '%' : '따로') + '</details>'; }
  var NOGB = typeof ISV !== 'undefined' && ISV && ISV.R && !!ISV.R.storyNoGbr;   
  function kidIncDef(p) { return fundOn() && (p.rel === 'child' || p.rel === 'inlaw') && p.alive !== false ? KID_INC : null; }
  function fundOn() { return S.fundDef !== false; }
  function fundCash(p) { return S.assets.reduce(function (t, a) { if (a.kind !== 'cash' || !(+a.value > 0)) return t; var o = (a.owners || []).filter(function (x) { return x.who === p.id; })[0]; return t + (o ? Math.round(+a.value * (+o.pct || 0) / 100) : 0); }, 0); }
  function fundOf(p) { var set = p.fund !== '' && p.fund != null, setY = p.fundY !== '' && p.fundY != null, d = FUND_DEF[p.rel], par = p.rel === 'me' || p.rel === 'spouse' || p.rel === 'parent';
    var mnr = MINOR_FUND0 && p.rel !== 'corp' && (p.age === '' || p.age == null ? p.rel === 'grand' : +p.age < 19);   
    var f = set ? +p.fund : !fundOn() ? null : par ? fundCash(p) : d ? (mnr ? 0 : d[0]) : null, y = setY ? +p.fundY : !fundOn() ? null : d ? d[1] : par ? 0 : null;
    return { fund: f, fundY: y, auto: !set && f != null, autoY: !setY && y != null, par: par }; }
  
  function isHs(a) { return !!a && (a.kind === 'house' || (a.kind === 'officetel' && !!a.homeUse)); }
  function HRon() { return typeof ISV !== 'undefined' && ISV && ISV.R && !!ISV.R.storyHRent; }
  function engA(a) { return R && R.assets ? R.assets.filter(function (x) { return x.id === a.id; })[0] || null : null; }
  function liveOf(a) { if (a.live === true || a.live === false) return a.live; var q = engA(a); return q ? !!q.live : null; }
  function hGrp(a) { var o = (a.owners || []).slice().sort(function (x, y) { return (+y.pct || 0) - (+x.pct || 0); })[0], p = o ? personOf(o.who) : null; if (!p || p.rel === 'corp') return null;
    var inMe = function (c) { return !!c && S.hhOn !== false && hhOf(c) === true && (c.rel === 'child' || c.rel === 'parent'); };
    if (p.rel === 'me' || p.rel === 'spouse') return '@me'; if (p.rel === 'child' || p.rel === 'parent') return inMe(p) ? '@me' : p.id;
    if (p.rel === 'inlaw' || p.rel === 'grand') { var c = personOf(p.of); if (p.rel === 'grand' && p.hh === false) return p.id; return c ? (inMe(c) ? '@me' : c.id) : p.id; } return p.id; }
  function liveSet(id, v) { S.assets.forEach(function (a) { if (isHs(a) && a.live !== true && a.live !== false) { var l = liveOf(a); if (l != null) a.live = l; } });
    var a = astOf(id); if (!a) return; a.live = !!v; if (v) { var g = hGrp(a); S.assets.forEach(function (b) { if (b !== a && isHs(b) && hGrp(b) === g) b.live = false; }); } }
  function hDepDef(a) { return HRon() && isHs(a) && +a.value > 0 ? Math.round(Math.round(+a.value * ISV.R.houseJeonse) * ISV.R.houseDepShare) : null; }
  function hRentDef(a) { var d = hDepDef(a); if (d == null) return null; if (!blankV(a.deposit)) d = +a.deposit || 0; return Math.round(Math.max(0, Math.round(+a.value * ISV.R.houseJeonse) - d) * ISV.R.houseConv); }
  function liveTxt(a) { if (!HRon() || !isHs(a)) return ''; var l = liveOf(a), q = engA(a); if (l == null || !q) return '';
    if (l) return '거주 ' + (+q.hRes || 0) + '년' + (q.hResAuto ? '(가정 · 보유 기간)' : '');
    return '보증금 ' + eok(q.deposit || 0) + ', 연 임대료 ' + eok(q.rentY || 0) + (q.depDef || q.rentDef ? '(가정)' : ''); }
  function liveSync() { if (!HRon()) return; [].slice.call(document.querySelectorAll('[data-sa="live"]')).forEach(function (b) { var a = astOf(b.getAttribute('data-id')); if (!a) return; var l = liveOf(a); b.setAttribute('aria-pressed', String(l != null && l === (b.getAttribute('data-v') === 'y'))); });
    [].slice.call(document.querySelectorAll('[data-livet]')).forEach(function (e) { var a = astOf(e.getAttribute('data-livet')); if (a) e.textContent = liveTxt(a); }); }
  function hhOf(p) { return p.rel === 'grand' ? p.hh !== false : p.rel === 'child' || p.rel === 'parent' ? p.hh === true : null; }
  
  function model() {
    var M = { date: S.date, years: +S.years, gProp: rNum(S.gProp, 3), gOther: rStk(), gCash: rCash(), gStk: rStk(), gList: rInfl(), gRentPct: rInfl(), decedent: S.decedent, people: [], assets: [], plans: [] };
    if (S.salNet === false) M.salNet = false; M.livePct = liveP(); M.salGPct = rInfl();      
    if (S.hhOn !== false) M.hhOn = true; M.loanRate = S.loanRate === '' || S.loanRate == null ? 4 : +S.loanRate;
    S.people.forEach(function (p) { var q = { id: p.id, rel: p.rel, name: p.name, age: p.age === '' || p.age == null ? null : +p.age, res: p.res !== false, alive: p.alive !== false, of: p.of || null };
      if (!q.alive && /^\d{4}-\d{2}-\d{2}$/.test(p.died || '')) q.died = p.died;
      var fo = fundOf(p); if (fo.fund != null) q.fund = fo.fund; if (p.hi) q.hi = p.hi; if (p.inc !== '' && p.inc != null && isFinite(+p.inc)) q.inc = +p.inc; else if (kidIncDef(p) != null) { q.inc = kidIncDef(p); q.incFrom = 19; }         
      if (S.hhOn !== false && hhOf(p) != null) q.hh = hhOf(p);
      if (p.rel === 'parent' && q.hh === true && p.hgY !== '' && p.hgY != null && isFinite(+p.hgY)) q.hgY = +p.hgY;   
      if (p.rel === 'corp') { q.holders = (p.holders || []).map(function (h) { return { who: h.who, pct: +h.pct || 0 }; }); if (p.small === false) q.small = false; }
      M.people.push(q); });
    
    var NA = S.assets.filter(function (a) { return !aOk(a) && !isIR(a); }).map(function (a) { return a.id; });
    S.assets.forEach(function (a) { if (isIR(a) && +a.value > 0) M.assets.push({ id: a.id, kind: a.kind, name: a.name, value: +a.value, owners: (a.owners || []).filter(function (o) { return o.who !== S.decedent; }), payPct: a.kind === 'ins' && a.payPct !== '' && a.payPct != null ? +a.payPct : undefined }); });   
    S.assets.forEach(function (a) { if (aOk(a)) { var c = clone(a), sd = stdDef(a); if (sd != null) c.std = sd;
      
      if (c.kind === 'stock' && (c.acq === '' || c.acq == null)) c.acq = svSh(a) * svPer(a);
      var ad0 = acqDef(a), dp0 = depDef(a); if (ad0 != null && blankV(c.acq)) c.acq = ad0;
      if (c.kind !== 'cash' && c.kind !== 'listed' && acqDateNo(c) && acqDateDef()) c.acqDate = acqDateDef();
      if (dp0 != null && blankV(c.deposit)) c.deposit = dp0;
      delete c.sv; delete c.shares; delete c.acqPer;
      
      
      if (c.bizInh && c.bizInh.gift && +c.bizInh.years > 0) c.bizGift = { years: +c.bizInh.years, ratio: c.bizInh.ratio === '' || c.bizInh.ratio == null ? null : +c.bizInh.ratio };
      if (c.bizInh) { if (c.bizInh.inh === false) delete c.bizInh; else { delete c.bizInh.inh; delete c.bizInh.gift; } }
      M.assets.push(c); } });   
    S.plans.forEach(function (pl) {
      M.plans.push({ name: pl.name, sents: pl.sents.filter(function (x) { return !NA.length || x.verb === 'buy' || (x.items || []).some(function (i) { return NA.indexOf(i.asset) < 0; }); }).map(function (x) {
        var y = { verb: x.verb || 'give', from: x.from, items: (x.items || []).filter(function (i) { return NA.indexOf(i.asset) < 0; }).map(function (i) { return { asset: i.asset, pct: i.pct === '' || i.pct == null ? 100 : +i.pct }; }),
          to: (x.to || []).map(function (t) { return { who: t.who, pct: t.pct === '' || t.pct == null ? null : +t.pct }; }) };
        if (x.when === 'inherit') y.how = 'inherit'; else if (x.when !== '' && x.when != null) y.when = +x.when;
        if (y.verb === 'sell' && x.won) y.won = +x.won;
        if (y.verb === 'hold') y.years = +x.years || 5;
        if (y.verb === 'rent') y.rent = +x.rent || 0;
        if (y.verb === 'buy' && x.buy) { y.buy = clone(x.buy); var bsd = stdDef(x.buy); if (bsd != null) y.buy.std = bsd; if (fundOn() && !y.buy.lend) y.buy.loanAuto = true; }
        if ((y.verb === 'give' || y.verb === 'incorp') && x.unpaid) y.unpaid = true;   
        return y; }) }); });
    
    var PZ = (S.past || []).filter(function (x) { return +x.amount > 0 && personOf(x.to) && personOf(x.from || S.decedent); }).map(function (x) { var o = { from: x.from || S.decedent, to: x.to, date: x.date || '', amount: +x.amount };
      if (x.tax !== '' && x.tax != null) o.tax = +x.tax; if (x.ded !== '' && x.ded != null) o.ded = +x.ded; return o; });
    if (PZ.length) M.past = PZ;   
    return M; }

  
  function syncHold() { if (!Array.isArray(S.recv)) return; var T = goalTargets();
    S.people.forEach(function (p) { if (p.rel !== 'corp') return; var H = (p.holders || []).map(function (h) { return h.who; });
      if (H.length !== T.length || !T.every(function (id) { return H.indexOf(id) >= 0; })) p.holders = corpEven(T.slice()); }); }
  
  var FIXD = (function () { var m = /[?&]d=(\d{4}-\d{2}-\d{2})(?:&|$)/.exec(String(window.location && window.location.search || '')); return m ? m[1] : ''; })();
  function baseDate() { return FIXD || todayYmd(); }
  function recalc() { if (S && S.date !== baseDate()) S.date = baseDate(); syncHold(); ERR = ''; S.assets.forEach(svSync); syncGoal(); try { var M = model(); R = window.ISV.calc({ story: M }); } catch (e) { R = null; ERR = String(e && e.message || e); if (window.console) console.warn(e); }
    NOW = R ? nowRun() : null; G2R = R && S.g2 && S.g2.open ? g2Run() : null; liveSync();
    var hl = $('heirL'); if (hl) hl.innerHTML = heirTxt();
    if (R && SEL >= R.plans.length) { SEL = 0; SELUSER = false; } if (R && !SELUSER) { R.plans.forEach(function (p, i) { if (p.key === R.best) SEL = i; }); } renderRes(); goBar(); save(); }
  
  function goBar() { var g = $('goRes'); if (!g) return; var ok = S.assets.some(aOk); g.style.display = ok ? '' : 'none'; if (!R || !ok || !NOW || NOW.err) { g.innerHTML = '결과로 ↓'; return; }   
    var ih = NOW.inh, inhAmt = ih ? (ih.payable10 != null ? ih.payable10 : ih.payableTax) : 0, y0 = R.plans[0] && R.plans[0].years ? R.plans[0].years[0] : null;
    g.innerHTML = '<span>오늘 상속세 ' + eok(inhAmt) + '</span><span>보유세 ' + eok(y0 ? y0.hold : 0) + '/년</span><span>↓</span>'; }
  function soon() { clearTimeout(timer); timer = setTimeout(recalc, 260); }

  
  function opt(list, v) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function peopleOpts(v, noCorp) { return opt(S.people.filter(function (p) { return !noCorp || p.rel !== 'corp'; }).map(function (p) { return [p.id, p.name || RN[p.rel]]; }), v); }
  function assetOpts(v, pi, si) { var L = S.assets.filter(function (a) { return !isIR(a); }).map(function (a) { return [a.id, a.name || KN[a.kind]]; });
    (S.plans[pi] ? S.plans[pi].sents : []).forEach(function (x, j) { if (j < si && x.verb === 'buy' && x.buy) L.push([x.buy.id, (x.buy.name || KN[x.buy.kind]) + '(산 것)']); }); return opt(L, v); }
  function inp(path, v, cls, type, ph) { return '<input type="' + (type || 'text') + '" class="' + (cls || '') + '" data-p="' + path + '" value="' + esc(v == null ? '' : v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (type === 'number' ? ' inputmode="decimal"' : '') + '>'; }
  function eokInp(path, v, cls, ph) { return '<input type="text" inputmode="decimal" class="' + (cls || 'w5') + '" data-p="' + path + '" data-t="eok" value="' + esc(eokIn(v)) + '" placeholder="' + esc(ph || '억') + '">'; }
  function chk(path, v, lab) { return '<label><input type="checkbox" data-p="' + path + '" data-t="bool"' + (v ? ' checked' : '') + '>' + esc(lab) + '</label>'; }

  
  var KG = [['home', '아파트·주택', ['house', 'officetel']], ['re', '땅·건물', ['bldg', 'land']], ['co', '회사 주식', ['stock', 'corp']], ['fin', '현금·금융', ['cash', 'listed']], ['ir', '보험·퇴직금', ['ins', 'ret']]];
  function kgOf(k) { for (var i = 0; i < KG.length; i++) if (KG[i][2].indexOf(k) >= 0) return KG[i]; return KG[0]; }
  var GOALS = [['give', '자녀에게 넘기고 싶다'], ['sell', '팔고 싶다'], ['none', '세금만 알고 싶다']];
  var OPEN = {};   
  function more(key, sum, sub, body) { return '<details class="more" data-open="' + key + '"' + (OPEN[key] ? ' open' : '') + '><summary>' + esc(sum) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</summary><div class="mb">' + body + '</div></details>'; }
  function qh(n, t, s) { return '<div class="qh"><span class="n">' + n + '</span><b>' + esc(t) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</div>'; }
  function relLab(p) { return p.rel === 'child' ? (p.of === 'me' ? '자녀(나의 전혼)' : p.of === 'spouse' ? '자녀(배우자 전혼)' : '자녀') : RN[p.rel]; }

  
  var VALS = [1, 3, 5, 10, 20, 30];
  var SHEET = null, SHEET_LAST = null, SPLIT = {};   
  function kidsL() { return S.people.filter(function (p) { return p.rel === 'child'; }); }
  function grandsOf(id) { return S.people.filter(function (p) { return p.rel === 'grand' && p.of === id; }); }
  function spouseP() { return S.people.filter(function (p) { return p.rel === 'spouse'; })[0]; }
  function personOf(id) { return S.people.filter(function (p) { return p.id === id; })[0]; }
  function astOf(id) { return S.assets.filter(function (x) { return x.id === id; })[0]; }
  function isMinor(p) { return p.rel !== 'corp' && p.age !== '' && p.age != null && +p.age < 19; }
  var EZN = { house: '집', officetel: '오피스텔', bldg: '땅·건물', land: '땅', cash: '현금·예금', listed: '상장주식', stock: '회사 주식', corp: '법인 지분', ins: '사망보험금', ret: '퇴직금' };
  function aLab(a) { return !a.name || a.name === KN[a.kind] ? EZN[a.kind] : a.name.indexOf(KN[a.kind]) === 0 ? EZN[a.kind] + a.name.slice(KN[a.kind].length) : a.name; }
  function isHalf(a) { var ow = a.owners || [], sp = spouseP(); return !!sp && ow.length === 2 && ow.some(function (o) { return o.who === 'me'; }) && ow.some(function (o) { return o.who === sp.id; }) && +ow[0].pct === 50 && +ow[1].pct === 50; }
  
  function decP() { return personOf(S.decedent) || S.people[0]; }
  function dSide() { var d = decP(); return d.rel === 'me' || d.rel === 'spouse'; }
  function dSpouse() { var d = decP(); return d.rel === 'me' ? spouseP() : d.rel === 'spouse' ? S.people.filter(function (p) { return p.rel === 'me'; })[0] : null; }
  function roleOf(p) { var d = decP(); if (!p) return ''; if (p.id === d.id) return '피상속인'; if (p.rel === 'corp') return '가족 법인';
    if (dSide()) { if (p === dSpouse()) return '배우자';
      if (p.rel === 'child') { var mine = d.rel === 'me' ? p.of !== 'spouse' : p.of !== 'me'; return mine ? (p.of === 'both' || !p.of ? '자녀' : '전혼 자녀') : '배우자의 전혼 자녀'; }
      if (p.rel === 'grand') return '손주'; if (p.rel === 'inlaw') return '사위·며느리';
      if (p.rel === 'parent') return d.rel === 'me' ? '부모' : '배우자의 부모'; if (p.rel === 'sibling') return d.rel === 'me' ? '형제자매' : '배우자의 형제자매'; return RN[p.rel]; }
    if (d.rel === 'parent') { if (p.rel === 'me' || p.rel === 'sibling') return '자녀'; if (p.rel === 'parent') return '배우자'; if (p.rel === 'spouse') return '사위·며느리'; if (p.rel === 'child') return '손주'; }
    return RN[p.rel]; }
  function pn(p) { return p ? p.name || RN[p.rel] : ''; }
  function ownLab(a) { var ow = a.owners || [], d = decP(); if (isIR(a)) return ow.length ? ow.map(function (o) { return nm(o.who) + (ow.length > 1 ? ' ' + Math.round(+o.pct * 10) / 10 + '%' : ''); }).join(', ') + ' 받음' : '법정상속분대로 받음'; if (!ow.length) return '명의 ?';
    if (ow.length === 1 && +ow[0].pct === 100) { var p = personOf(ow[0].who); return p && p.id === d.id ? pn(p) + ' 단독' : nm(ow[0].who) + ' 명의'; }
    return ow.map(function (o) { return nm(o.who) + ' ' + o.pct + '%'; }).join(', '); }
  function astTxt(a) { return aLab(a) + ' ' + (+a.value > 0 ? eok(a.value) : '?억') + '(' + ownLab(a) + ')'; }
  function giveLab() { var d = decP(); if (Array.isArray(S.recv)) { var T = goalTargets(); return T.length ? (T.length > 3 ? T.slice(0, 3).map(nm).join(', ') + ' 등 ' + T.length + '명' : T.map(nm).join(', ')) + '에게 사전 이전' : '받을 사람 체크 필요'; }
    if (d.rel === 'parent') return pn(S.people.filter(function (p) { return p.rel === 'me'; })[0]) + '에게 사전 이전'; var k = kidsL().length;
    return k ? (S.gTo && S.people.some(function (p) { return p.rel === 'grand'; }) ? '자녀·손주에게 사전 이전' : '자녀에게 사전 이전') : dSpouse() ? '배우자에게 사전 이전' : '가족에게 사전 이전'; }
  function ageTxt(p) { return p.age === '' || p.age == null ? '나이 ?' : p.age + '세'; }
  function tk(act, v, lab, cls) { return '<button type="button" class="tk' + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (v != null ? ' data-v="' + esc(v) + '"' : '') + '>' + lab + '</button>'; }
  
  
  function famSort(list) { var P0 = S.people, K = P0.filter(function (q) { return q.rel === 'child'; }).map(function (q) { return q.id; }), RK = { me: 1, spouse: 2, parent: 900, sibling: 910, other: 920, corp: 990 };
    function rk(q) { if (!q) return 999; if (q.id === S.decedent) return 0; if (q.rel === 'child') return 100 + K.indexOf(q.id) * 10; var ci = K.indexOf(q.of); if ((q.rel === 'inlaw' || q.rel === 'grand') && ci >= 0) return 100 + ci * 10 + (q.rel === 'inlaw' ? 1 : 2); return RK[q.rel] != null ? RK[q.rel] : 930; }
    return list.map(function (x, i) { var q = x && x.rel ? x : P0.filter(function (p) { return p.id === (x.who || x.id || x); })[0]; return { x: x, r: rk(q), i: i }; }).sort(function (a, b) { return a.r - b.r || a.i - b.i; }).map(function (o) { return o.x; }); }
  window.ISV2_FAMSORT = famSort;
  function ownChipsHtml(a, act, extra) { var ow = a.owners || [], d = S.decedent, L = S.people.filter(function (q) { return (q.alive !== false || ow.some(function (o) { return o.who === q.id; })) && !(isIR(a) && (q.id === d || q.rel === 'corp')); }); L = famSort(L);
    return '<div class="ocs">' + L.map(function (q) { var o = ow.filter(function (x) { return x.who === q.id; })[0]; return ch(act, q.id, !!o, esc(pn(q)), extra); }).join('') + '</div>'; }
  function holdChipsHtml(c) { var hs = c.holders || [], L = S.people.filter(function (q) { return q.rel !== 'corp' && q.id !== S.decedent && (q.alive !== false || hs.some(function (o) { return o.who === q.id; })); }); L = famSort(L);
    return '<div class="ocs">' + L.map(function (q) { return ch('hold3', q.id, hs.some(function (o) { return o.who === q.id; }), esc(pn(q)), ' data-c="' + esc(c.id) + '"'); }).join('') + '</div>'; }
  function shareLine(arr, key, kind) { arr = arr || []; if (!arr.length) return '<div class="shl"><span class="sh0">' + (kind === 'hold' ? '주주를 눌러 넣어 주세요' : '명의를 눌러 넣어 주세요') + '</span></div>';
    var shs = function (o) { return kind === 'hold' ? '<small>' + Math.round(+o.pct * CORP_SH / 100).toLocaleString('ko-KR') + '주</small>' : ''; };
    if (arr.length === 1) return '<div class="shl"><span class="sh1"><b>' + esc(nm(arr[0].who)) + '</b> ' + (+arr[0].pct) + '%' + shs(arr[0]) + '</span></div>';
    return '<div class="shl">' + arr.map(function (o) { return '<label class="sh1"><b>' + esc(nm(o.who)) + '</b><input type="number" inputmode="decimal" step="0.01" min="0" max="100" data-share="' + kind + '" data-k="' + esc(key) + '" data-who="' + esc(o.who) + '" value="' + esc(+o.pct) + '" aria-label="' + esc(nm(o.who)) + ' 지분(%)">%' + shs(o) + '</label>'; }).join('') + '</div>'; }
  function corpAsm() { return '<div class="asmx">가정 : 1만 주, 주당 5천 원(자본금 5천만 원) · 주주 똑같이 주수로 나누고 자투리 주식 = 가장 나이 많은 주주</div>'; }
  function ch(act, val, on, lab, extra) { return '<button class="chip" type="button" data-act="' + act + '" data-v="' + esc(val) + '" aria-pressed="' + !!on + '"' + (extra || '') + '>' + lab + '</button>'; }

  
  
  function agoOf(d) { if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return null; var y = +S.date.slice(0, 4) - +d.slice(0, 4); if (S.date.slice(5) < d.slice(5)) y--; return y; }
  function agoDate(n) { var y = +S.date.slice(0, 4) - n; return y + S.date.slice(4); }
  function pastTxt(x) { var fr = x.from && x.from !== S.decedent ? pn(personOf(x.from)) + ' → ' : ''; return fr + (personOf(x.to) ? pn(personOf(x.to)) : '받은 사람 ?') + ' ' + (+x.amount > 0 ? eok(x.amount) : '?억') + (x.date ? '(' + x.date.slice(0, 7).replace('-', '.') + ')' : '(1년 전 봄)'); }
  function renderInp() { syncHold();
    var P = S.people, me = P.filter(function (p) { return p.rel === 'me'; })[0] || P[0], d = decP(), spo = dSpouse(), K = kidsL(), h = '', dn = esc(pn(d));
    h += '<div class="card sncard" id="cSen"><div class="sn" id="sn">';
    h += '<p class="dl">' + tk('sh', 'dec', dn, 'dc') + '<span class="rl">(피상속인, ' + tk('sh', 'person:' + d.id, esc(ageTxt(d))) + ')</span>의 상속을 봐요.</p>';
    var kT = function (t) { return tk('sh', 'kids', t, K.length ? '' : 'q'); };
    if (dSide()) {
      var spT = spo ? '배우자 ' + tk('sh', 'person:' + spo.id, esc((pn(spo) === '배우자' ? '' : pn(spo) + ' ') + ageTxt(spo))) : tk('addSp', null, '배우자 없음', 'q');
      h += '<p>' + spT + ', ' + kT(K.length ? '자녀 ' + K.length + '명' : '자녀 없음') + '</p>';
      K.forEach(function (c) { var G = grandsOf(c.id), r = roleOf(c);
        h += '<p class="kl"><span class="kn">' + esc(c.name || '자녀') + '</span>' + (r !== '자녀' && r !== c.name ? '<span class="rl">(' + esc(r) + ')</span>' : '') + ' ' + tk('sh', 'person:' + c.id, esc(ageTxt(c)) + (isMinor(c) ? ' 미성년' : ''), isMinor(c) ? 'mi' : '') + ', 손주 ' + tk('sh', 'grand:' + c.id, G.length ? G.length + '명' : '없음', G.length ? '' : 'q') + '</p>'; }); }
    var oth = P.filter(function (p) { return p.id !== d.id && p !== spo && !(dSide() && p.rel === 'child') && !(dSide() && p.rel === 'grand' && K.some(function (c) { return c.id === p.of; })); });
    h += '<p class="ol">' + (oth.length ? (dSide() ? '그 밖 가족 ' : '가족 ') + oth.map(function (p) { return tk('sh', 'person:' + p.id, esc(pn(p) + (p.rel === 'corp' ? '' : ' ' + ageTxt(p)))) + (roleOf(p) !== pn(p) ? '<span class="rl">(' + esc(roleOf(p)) + ')</span>' : ''); }).join(', ') + ' ' : '') + tk('sh', 'others', '+ 다른 가족', 'add') + '</p>';
    h += '<p class="hl" id="heirL">' + heirTxt() + '</p>';
    
    var has = function (a, id) { return (a.owners || []).some(function (o) { return o.who === id; }); };
    var irL = S.assets.filter(isIR), dA = S.assets.filter(function (a) { return !isIR(a) && (has(a, d.id) || !(a.owners || []).length); }), sA = spo ? S.assets.filter(function (a) { return !isIR(a) && dA.indexOf(a) < 0 && has(a, spo.id); }) : [], oA = S.assets.filter(function (a) { return !isIR(a) && dA.indexOf(a) < 0 && sA.indexOf(a) < 0; });
    var at = function (a) { return tk('sh', 'asset:' + a.id, esc(astTxt(a)), aOk(a) || (isIR(a) && +a.value > 0) ? '' : 'q'); };
    h += '<p>' + dn + ' 명의 재산 ' + (dA.length ? dA.map(at).join(', ') + ' ' + dA.length + '건 ' + tk('addA2', null, '+ 재산', 'add') : tk('addA2', null, '+ 재산 넣기', 'q')) + '</p>';
    if (sA.length) h += '<p class="ol">' + esc(pn(spo)) + ' 명의 재산<span class="rl">(2차 상속 때 봄)</span> ' + sA.map(at).join(', ') + '</p>';
    if (oA.length) h += '<p class="ol">그 밖 명의 ' + oA.map(at).join(', ') + '</p>';
    if (irL.length) h += '<p class="ol">사망보험금·퇴직금<span class="rl">(상속재산으로 봄)</span> ' + irL.map(at).join(', ') + '</p>';   
    
    var PS = S.past || [];
    h += '<p class="ol" id="pastL">10년 안 이미 준 것 ' + (PS.length ? PS.map(function (x) { return tk('sh', 'past:' + x.id, esc(pastTxt(x)), +x.amount > 0 && personOf(x.to) ? '' : 'q'); }).join(', ') + ' ' : '') + tk('addPast', null, PS.length ? '+ 더' : '+ 이미 준 것', PS.length ? 'add' : 'add') + '</p>';
    var gl = S.goal === 'custom' ? '직접 정한 안 ' + S.plans.length + '개' : S.goal === 'sell' ? '제3자 양도(매매)' : S.goal === 'none' ? '현행 유지' : giveLab();
    h += '<p>' + dn + (S.goal === 'give' || S.goal === 'sell' ? ' 재산을 ' : ' 재산은 ') + tk('sh', 'goal', esc(gl)) + (S.goal === 'none' ? '로 상속개시까지 낼 세액을 봐요.' : S.goal === 'custom' ? '와 현행 유지를 비교해요.' : '하는 안과 현행 유지를 비교해요.') + '</p>';
    h += '</div><div class="hint snh">밑줄 친 말을 누르면 바꿔요 · 바꾸면 결과가 바로 다시 계산돼요</div>';
    h += '<div class="tree ft" id="ezTree">' + ezTree() + '</div>';
    h += '</div>';
    $('inp').innerHTML = h; if (SHEET) renderSheet(); fillAuto(); }
  
  function heirTxt() { var H = R && R.heirs; if (!H) return ''; if (!H.list || !H.list.length) return '<b>상속인</b> 없음(민법 §1000) — 받는 사람 = 넣은 사람들';
    return '<b>상속인 · 법정상속분</b> ' + H.list.slice().sort(function (a, b) { return (b.spouse ? 1 : 0) - (a.spouse ? 1 : 0); }).map(function (x) { var p = personOf(x.id); var rr = x.spouse ? '배우자' : roleOf(p); return esc(pn(p)) + (rr !== pn(p) ? '<span class="rl">(' + esc(rr) + ')</span>' : '') + ' ' + Math.round(x.share * 1000) / 10 + '%'; }).join(', '); }

  
  function shHead(t, s) { return '<div class="shh"><h3>' + esc(t) + '</h3>' + (s ? '<div class="hint">' + esc(s) + '</div>' : '') + '</div>'; }
  function shDone(left) { return '<div class="shf">' + (left || '<span></span>') + '<button class="btn acc" type="button" data-act="shX">다 됐어요</button></div>'; }
  function ageRow(p, lab) { var i = S.people.indexOf(p); return '<div class="pr"><span class="who"><b>' + esc(lab || p.name || RN[p.rel]) + '</b>' + (p.rel === 'child' || p.rel === 'grand' ? '<small>19세 미만 = 미성년</small>' : '') + '</span><label class="in">' + inp('people.' + i + '.age', p.age, '', 'number', '나이') + '<b>세</b></label><span></span></div>'; }
  function openSheet(v) { SHEET = v; renderSheet(); }
  function closeSheet() { SHEET = null; SHEET_LAST = null; $('lensBg').classList.remove('on'); }
  function renderSheet() { var v = SHEET, h = '', K = kidsL(), sp = spouseP(), m; if (!v) return;
    var keep = SHEET_LAST === v ? $('lens').scrollTop : 0; SHEET_LAST = v;
    if (v === 'kids') { h += shHead('자녀는 몇 명이에요?', '누르면 바로 바뀌어요 · 손주는 문장에서 자녀마다 넣어요');
      h += '<div class="chips n4">' + [0, 1, 2, 3, 4, 5, 6].map(function (n) { return ch('kidsN', n, K.length === n, n ? n + '명' : '없어요'); }).join('') + '</div>' + shDone(); }
    else if ((m = /^grand:(.+)$/.exec(v))) { var c = personOf(m[1]); if (!c) { closeSheet(); return; } var G = grandsOf(c.id);
      h += shHead(c.name + '의 자녀(손주)는 몇 명이에요?', '손주는 ' + c.name + ' 밑에 붙어요 · 누르면 바로 바뀌어요');
      h += '<div class="chips n4">' + [0, 1, 2, 3, 4].map(function (n) { return ch('grandN', n, G.length === n, n ? n + '명' : '없어요', ' data-of="' + esc(c.id) + '"'); }).join('') + '</div>';
      if (G.length) h += more('gAge', '손주 나이(선택)', '처음엔 10세로 두었어요', G.map(function (g) { return ageRow(g); }).join(''));
      h += shDone(); }
    else if ((m = /^person:(.+)$/.exec(v))) { var p = personOf(m[1]); if (!p) { closeSheet(); return; } var i = S.people.indexOf(p);
      h += shHead(pn(p), p.rel === 'grand' && p.of ? nm(p.of) + '의 자녀 · 피상속인의 ' + roleOf(p) : roleOf(p) === '피상속인' ? '피상속인' : '피상속인의 ' + roleOf(p));
      if (p.rel !== 'corp') h += ageRow(p, '나이');
      if (p.rel === 'child') h += '<div class="gr"><b>' + esc(p.name) + '의 자녀(손주)</b><div class="chips n4 sm">' + [0, 1, 2, 3].map(function (n) { return ch('grandN', n, grandsOf(p.id).length === n, n ? n + '명' : '없어요', ' data-of="' + esc(p.id) + '"'); }).join('') + '</div></div>';
      if (p.rel === 'corp') h += '<div class="ezs">주주 <small>누르면 넣고, 다시 누르면 빼요 · 여러 명 = 똑같이</small></div>' + holdChipsHtml(p) + shareLine(p.holders, p.id, 'hold') + corpAsm();
      h += more('pd', '추가 기입', '', personDetail(i));
      h += shDone(p.rel === 'me' || p.id === S.decedent ? '' : '<button class="btn x" type="button" data-act="rmP2" data-v="' + esc(p.id) + '">' + esc(p.name || RN[p.rel]) + ' 빼기</button>'); }
    else if (v === 'dec') { var dd = decP(), C = S.people.filter(function (q) { return (q.rel === 'me' || q.rel === 'spouse' || q.rel === 'parent') && q.alive !== false; });
      h += shHead('누구의 상속을 볼까요?', '피상속인 = 상속이 일어난다고 보는 한 사람 · 상속재산 = 그 사람 명의 재산(공동명의는 그 지분) + 10년 안 사전증여 가산');
      h += '<div class="chips n3">' + C.map(function (q) { return ch('dec2', q.id, S.decedent === q.id, esc(pn(q))); }).join('') + '</div>';
      h += ageRow(dd, pn(dd) + ' 나이') + '<div class="hint" style="margin-top:6px">다른 사람을 고르면 상속재산, 상속인, 법정상속분, 결과가 모두 그 사람 기준으로 바뀌어요</div>' + shDone(); }
    else if (v === 'others') { h += shHead('다른 가족 더하기', '누르면 문장에 붙고, 나이를 바로 넣어요');
      h += '<div class="chips n3">' + [['parent', '부모'], ['sibling', '형제자매'], ['inlaw', '사위·며느리'], ['other', '그 밖'], ['corp', '가족 법인']].map(function (r) { return ch('addP2', r[0], false, '+ ' + r[1]); }).join('') + '</div>' + shDone(); }
    else if ((m = /^asset:(.+)$/.exec(v))) { var a = astOf(m[1]); if (!a) { closeSheet(); return; } var ai = S.assets.indexOf(a), g = kgOf(a.kind), ow = a.owners || [], one = ow.length === 1 && +ow[0].pct === 100 ? ow[0].who : null, half = isHalf(a), split = SPLIT[a.id] || (!one && !half && ow.length > 0);
      h += shHead(aLab(a), '무엇 → 명의(소유자) → 시가 순서로 누르면 끝 · 상속재산 = 피상속인 지분만');
      h += '<div class="ezs">무엇이에요?</div><div class="chips n4 sm">' + KG.map(function (k) { return '<button class="chip" type="button" data-act="kindG2" data-a="' + esc(a.id) + '" data-g="' + k[0] + '" aria-pressed="' + (k === g) + '">' + k[1] + '</button>'; }).join('') + '</div>';
      
      h += '<div class="ezs">' + (isIR(a) ? '누가 받아요? <small>빈칸 = 법정상속분대로 · 여러 명 = 똑같이</small>' : '누구 명의예요? <small>누르면 넣고, 다시 누르면 빼요 · 여러 명 = 똑같이</small>') + '</div>' + ownChipsHtml(a, 'own3', ' data-a="' + esc(a.id) + '"') + ((a.owners || []).length || !isIR(a) ? shareLine(a.owners, a.id, 'own') : '');
      if (a.kind === 'ins') h += '<div class="ezs">피상속인이 낸 보험료 비율 <small>빈칸 = 100%(전부 상속재산)</small></div><div class="row"><label><input type="number" class="w5" data-p="assets.' + ai + '.payPct" data-t="num" value="' + esc(a.payPct === '' || a.payPct == null ? '' : a.payPct) + '" placeholder="100" aria-label="피상속인이 낸 보험료 비율">%</label></div>';
      svSync(a); var vE = +a.value / EOK || 0, svOn = a.kind === 'stock' && a.sv && a.sv.on, dis = svOn ? ' disabled' : '';
      h += '<div class="ezs">시가는요? <small>' + (a.kind === 'stock' ? '그냥 적으면 산 값(취득가)에서 이만큼 커진 걸로 봐요 · 「추가 기입」에서 주식을 평가하면 그 값으로 바뀜' : '막대로 맞추거나 숫자 칸에 직접 · 100억 넘으면 숫자 칸') + '</small></div>';
      if (svOn) h += '<div class="svr" data-svtop="' + esc(a.id) + '"><b>주식 평가액 반영 : ' + eok(a.value) + ' · 위 시가 대신</b><small>적어 둔 시가 ' + (+a.sv.mkt > 0 ? eok(a.sv.mkt) : '없음') + ' · 「추가 기입」 평가 칸을 비우면 다시 그 값</small></div>';
      h += '<div class="slv' + (svOn ? ' off' : '') + '"><input type="range" min="0" max="1000" step="1" data-slv="' + esc(a.id) + '" value="' + v2sl(vE) + '" aria-label="시가 막대(0~100억)"' + dis + '><label class="in"><input type="text" inputmode="decimal" class="v" data-p="assets.' + ai + '.value" data-t="eok" data-slt="' + esc(a.id) + '" value="' + esc(eokIn(a.value)) + '" placeholder="억" aria-label="시가(억)"' + dis + '><b>억</b></label></div>';
      h += '<div class="slt" aria-hidden="true">' + [[0, '0'], [5, '5억'], [10, '10억'], [30, '30억'], [100, '100억']].map(function (t) { return '<span style="left:' + (v2sl(t[0]) / 10) + '%">' + t[1] + '</span>'; }).join('') + '</div>';
      if (isRE(a.kind)) h += regionChips(a);
      if (a.kind === 'stock') h += '<div class="hint" data-svacq="' + esc(a.id) + '">' + svAcqTxt(a) + '</div>';
      h += more('ad', '추가 기입', a.kind === 'stock' ? '주식 수, 산 값, 주식 평가, 가업 체크' : '', astOne(ai));
      h += shDone('<button class="btn x" type="button" data-act="rmA2" data-a="' + esc(a.id) + '">이 재산 빼기</button>'); }
    else if (v === 'goal') { var hasG = !Array.isArray(S.recv) && K.length && S.people.some(function (q) { return q.rel === 'grand' && K.some(function (c) { return c.id === q.of; }); }), sv = S.gTo; S.gTo = false; var gl0 = giveLab(); S.gTo = sv;
      h += shHead(pn(decP()) + ' 재산을 어떻게 할까요?', '누르면 바로 결과가 바뀌어요 · 「현행 유지」는 늘 기준으로 함께 계산');
      h += '<div class="chips' + (hasG ? '' : ' n3') + '">' + ch('goal2', 'give', S.goal === 'give' && !(hasG && S.gTo), gl0) + (hasG ? ch('goal2', 'giveG', S.goal === 'give' && S.gTo, '자녀·손주에게 사전 이전') : '') + ch('goal2', 'sell', S.goal === 'sell', '제3자 양도(매매)') + ch('goal2', 'none', S.goal === 'none', '현행 유지(세액만)') + '</div>';
      h += '<div class="hint" style="margin-top:8px">' + esc(goalHint()) + '</div>';
      h += more('plan', S.goal === 'custom' ? '직접 고르기 ✓ 쓰는 중' : '직접 고르기', '누가, 무엇을, 누구에게, 언제 — 문장으로 안을 여러 개', plansEditor());
      h += more('set', '계산 가정(선택)', '상속개시 시점, 기준일', '<div class="row"><label>상속개시 ' + inp('years', S.years, 'w4', 'number') + '년 뒤</label><label>기준일 ' + inp('date', S.date, '', 'date') + '</label></div><div class="hint">오름률(예금 이자, 주식, 부동산, 물가) = 결과 맨 위 「오름률 가정」 칸</div>');
      h += shDone(); }
    else if ((m = /^past:(.+)$/.exec(v))) { var px = (S.past || []).filter(function (z) { return z.id === m[1]; })[0]; if (!px) { closeSheet(); return; } var pi2 = S.past.indexOf(px), pb = 'past.' + pi2, fr0 = px.from || S.decedent, ago = agoOf(px.date);
      h += shHead('이미 준 것(사전증여)', '오늘 전에 이미 한 증여 · 상속개시 전 상속인 10년, 그 밖 5년 안이면 상속재산에 더하고 그때 증여세는 빼 줘요(증여세액공제) · 앞으로 줄 증여와 10년 합산');
      h += '<div class="ezs">누구에게 줬어요?</div><div class="chips n3 sm">' + S.people.filter(function (q) { return q.rel !== 'corp' && q.id !== fr0; }).map(function (q) { return ch('pTo', q.id, px.to === q.id, esc(pn(q)), ' data-pid="' + esc(px.id) + '"'); }).join('') + '</div>';
      h += '<div class="ezs">얼마예요? <small>그때 증여재산가액(받은 사람이 떠안은 빚 뺀 값)</small></div><div class="chips n3">' + [0.5, 1, 3, 5, 10, 20].map(function (x) { return ch('pAmt', x, +px.amount === x * EOK, x + '억', ' data-pid="' + esc(px.id) + '"'); }).join('') + '</div>';
      h += '<div class="ezv"><span class="lb">직접</span><label class="in"><input type="text" inputmode="decimal" class="v" data-p="' + pb + '.amount" data-t="eok" value="' + esc([0.5, 1, 3, 5, 10, 20].indexOf(+px.amount / EOK) >= 0 ? '' : eokIn(px.amount)) + '" placeholder="예 2.5" aria-label="이미 준 금액 직접(억)"><b>억</b></label></div>';
      h += '<div class="ezs">언제예요? <small>모르면 1년 전으로 봐요(합산·가산 되는 쪽)</small></div><div class="chips n4 sm">' + [1, 3, 5, 7, 9, 11].map(function (n) { return ch('pAgo', n, ago === n && px.date === agoDate(n), n + '년 전', ' data-pid="' + esc(px.id) + '"'); }).join('') + '</div>';
      h += '<div class="row" style="margin-top:6px"><label>증여일 ' + inp(pb + '.date', px.date, '', 'date') + '</label></div>';
      h += more('pastD', '더 정확히(선택)', '준 사람, 그때 증여세 산출세액, 그때 받은 증여재산공제 · 비우면 그때 날짜로 자동 계산',
        '<div class="row"><label>준 사람 <select data-p="' + pb + '.from" data-re="1" aria-label="준 사람">' + opt(S.people.filter(function (q) { return q.rel !== 'corp'; }).map(function (q) { return [q.id, pn(q) + (q.id === S.decedent ? '(피상속인)' : '')]; }), fr0) + '</select></label></div>' +
        '<div class="row"><label>그때 증여세 산출세액 ' + eokInp(pb + '.tax', px.tax, 'w5', '모름') + '억</label><label>그때 받은 증여재산공제 ' + eokInp(pb + '.ded', px.ded, 'w5', '모름') + '억</label></div>' + (px.tax !== '' && px.tax != null && +px.amount > 0 && +px.tax > +px.amount * 0.5 ? '<div class="ex" id="pastTaxW">⚠ 그때 증여세 산출세액 ' + eok(+px.tax) + ' > 증여재산가액 ' + eok(+px.amount) + '의 50%(증여세 최고세율) — 값을 다시 확인해 주세요(너무 크면 증여세액공제가 부풀어 상속세가 줄어 보임)</div>' : '') +
        '<div class="hint">피상속인이 아닌 사람(예 배우자)이 준 것은 상속재산에 안 더하고, 앞으로 줄 증여와 10년 합산(직계존속이면 그 배우자 포함)에만 써요</div>');
      h += shDone('<button class="btn x" type="button" data-act="rmPast" data-pid="' + esc(px.id) + '">이 증여 빼기</button>'); }
    else if (v === 'samples') { h += shHead('예시 가족 보기', '누르면 그 가족으로 바뀌어요 · 모두 가상');
      h += '<div class="sl">' + SAMPLES.map(function (f) { return ch('pick', f.id, SAMPLE_ID === f.id, esc(f.title)); }).join('') + '</div>' + shDone('<button class="btn" type="button" data-act="blank2">빈 판으로</button>'); }
    $('lens').innerHTML = h; $('lensBg').classList.add('on'); $('lens').scrollTop = keep; }

  function goalHint() {
    if (S.goal === 'give') { var T = goalTargets(); return T.length ? '수증자(가계도 체크) 「' + T.map(nm).join(', ') + '」 — 사전증여, 부담부증여, 양도(매매), 저가양도(상증법 §35 한도 안), 법인 현물출자 후 증여·양도, 상속(그대로) 중 방법과 시기(지금 ~ ' + (S.years - 1) + '년 뒤)를 모두 돌려 총부담 세액이 가장 적은 쪽을 고름' : Array.isArray(S.recv) ? '받을 사람(수증자)을 가계도 상자에서 체크해 주세요' : '수증자(자녀 등)를 가족에 더해 주세요'; }
    if (S.goal === 'sell') return pn(decP()) + ' 명의 부동산과 회사 주식을 지금 제3자에게 양도(양도가액 = 시가)한다고 보고 현행 유지와 비교';
    if (S.goal === 'none') return '이전 없이 ' + S.years + '년 뒤 상속개시까지 보유세 등과 상속세만 계산';
    return '직접 정한 안 ' + S.plans.length + '개로 계산 · 위 칩을 누르면 그 안으로 바뀜'; }
  
  
  function recvOk(id) { var p = personOf(id); return !!p && p.rel !== 'corp' && p.alive !== false && id !== S.decedent; }
  function goalTargets() { if (Array.isArray(S.recv)) return S.recv.filter(recvOk);
    var dec = S.people.filter(function (p) { return p.id === S.decedent; })[0] || S.people[0], L;
    if (dec.rel === 'parent') L = S.people.filter(function (p) { return p.rel === 'me'; });
    else { L = S.people.filter(function (p) { return p.rel === 'child' && p.alive !== false && p.id !== dec.id; });
      
      if (S.gTo && L.length) L = L.concat(S.people.filter(function (p) { return p.rel === 'grand' && p.alive !== false && L.some(function (c) { return c.id === p.of; }); })); }
    if (!L.length) L = S.people.filter(function (p) { return p.rel === 'spouse' && p.id !== dec.id; });
    if (!L.length) L = S.people.filter(function (p) { return p.rel !== 'corp' && p.id !== dec.id; });
    return L.map(function (p) { return p.id; }); }
  
  function corpOfRecv(T) { return S.people.filter(function (p) { return p.rel === 'corp' && (p.holders || []).length === T.length && T.every(function (id) { return p.holders.some(function (h) { return h.who === id; }); }); })[0] || null; }
  function recvShares() { var T = goalTargets(); if (!T.length) return []; var src = null, c = S.recvLink !== false ? corpOfRecv(T) : null;
    if (c) src = c.holders; else if (S.recvPct && T.every(function (id) { return S.recvPct.some(function (o) { return o.who === id; }); })) src = S.recvPct;
    var L = T.map(function (id) { var o = src ? src.filter(function (h) { return h.who === id; })[0] : null; return { who: id, pct: o ? +o.pct || 0 : 100 / T.length }; });
    var t = L.reduce(function (a, o) { return a + o.pct; }, 0); if (!(t > 0)) L.forEach(function (o) { o.pct = 100 / T.length; }); else L.forEach(function (o) { o.pct = Math.round(o.pct / t * 10000) / 100; });
    var g = 0; L.forEach(function (o, k) { if (k === L.length - 1) o.pct = Math.round((100 - g) * 100) / 100; g += o.pct; });
    return L.map(function (o) { return { who: o.who, pct: o.pct, from: c ? 'corp' : src ? 'own' : 'even' }; }); }
  function recvSame(L) { return L.every(function (o) { return Math.abs(o.pct - 100 / L.length) < 0.01; }); }
  function setRecv(list) { if (S.goal === 'custom' && S.plans && S.plans.length) S.plansCustom = clone(S.plans);
    S.recv = list.filter(recvOk); S.goal = 'give'; S.recvPct = null; S.recvLink = true; SELUSER = false;
    S.people.forEach(function (p) { if (p.rel === 'corp') p.holders = corpEven(S.recv.slice()); }); }
  function setRecvPct(who, v) { var L = recvShares().map(function (o) { return { who: o.who, pct: o.pct }; }); setShare(L, who, v, 'recv'); S.recvPct = L; S.recvLink = false; }
  function syncGoal() { if (S.goal === 'custom' || !S.goal) return;
    var dec = S.decedent, mine = S.assets.filter(function (a) { return aOk(a) && (a.owners || []).some(function (o) { return o.who === dec; }); });
    if (S.goal === 'give' && S.g3 && S.g3.off) mine = mine.filter(function (a) { return !S.g3.off[a.id]; });   
    if (S.goal === 'none') { S.plans = []; return; }
    if (S.goal === 'give') { var T = goalTargets(); var rl = function (id) { var q = S.people.filter(function (p) { return p.id === id; })[0]; return q && q.rel; };
      S.plans = T.length && mine.length ? [{ name: (T.every(function (id) { return rl(id) === 'child'; }) ? '자녀' : T.every(function (id) { return rl(id) === 'child' || rl(id) === 'grand'; }) ? '자녀·손주' : T.map(nm).join(', ')) + '에게 사전 이전(방법·시기 = 자동 비교)', sents: mine.map(function (a) { return { verb: 'give', from: dec, items: [{ asset: a.id }], to: (function () { var L = Array.isArray(S.recv) ? recvShares() : []; return L.length > 1 && !recvSame(L) ? L.map(function (o) { return { who: o.who, pct: o.pct }; }) : T.map(function (id) { return { who: id }; }); })(), when: '' }; }) }] : []; return; }
    if (S.goal === 'sell') { var sl = mine.filter(function (a) { return a.kind !== 'cash' && a.kind !== 'listed'; }); S.plans = sl.length ? [{ name: '지금 제3자 양도', sents: sl.map(function (a) { return { verb: 'sell', from: dec, items: [{ asset: a.id }], to: [], when: 0 }; }) }] : []; } }

  
  function personDetail(i) { var p = S.people[i], b = 'people.' + i, h = '<div class="hd row">';
    if (p.rel === 'me') h += '<span class="tag">' + esc(pn(p)) + '</span>'; else h += '<select data-p="' + b + '.rel" data-re="1" aria-label="관계">' + opt(Object.keys(RN).filter(function (k) { return k !== 'me'; }).map(function (k) { return [k, RN[k]]; }), p.rel) + '</select>';
    h += inp(b + '.name', p.name, 'w7', 'text', '이름(별칭)');
    if (p.rel === 'child') h += '<label>누구 자녀 <select data-p="' + b + '.of" data-re="1">' + opt([['both', pn(S.people.filter(function (q) { return q.rel === 'me'; })[0]) + '·' + (pn(spouseP()) || '배우자') + ' 사이'], ['me', pn(S.people.filter(function (q) { return q.rel === 'me'; })[0]) + '의 전혼 자녀'], ['spouse', (pn(spouseP()) || '배우자') + '의 전혼 자녀']], p.of || 'both') + '</select></label>';
    if (p.rel === 'grand' || p.rel === 'inlaw') h += '<label>' + (p.rel === 'grand' ? '부모' : '배우자') + ' <select data-p="' + b + '.of" data-re="1">' + opt(S.people.filter(function (q) { return q.rel === 'child'; }).map(function (q) { return [q.id, q.name]; }), p.of) + '</select></label>';
    h += '</div>';
    if (p.rel !== 'corp') {
      h += '<div class="row">' + chk(b + '.res', p.res !== false, '국내 거주');
      if (p.rel === 'child' || p.rel === 'parent') h += chk(b + '.alive', p.alive !== false, '살아 계심');
      if ((p.rel === 'child' || p.rel === 'parent') && p.alive === false) h += '<label>돌아가신 날 ' + inp(b + '.died', p.died, '', 'date') + '</label>';   
      h += '<label><input type="radio" name="dec" data-dec="' + esc(p.id) + '"' + (S.decedent === p.id ? ' checked' : '') + '>피상속인으로 보기</label></div>';
      h += '<div class="row"><label>자금출처 ' + eokInp(b + '.fund', p.fund, 'w5', '모름') + '억</label>' + (NOGB ? '' : '<label>건보 <select data-p="' + b + '.hi">' + opt([['', p.rel === 'me' || p.rel === 'spouse' ? '모름(지역)' : '모름(직장)']].concat(HI), p.hi || '') + '</select></label>') + '<label>연 소득(급여) ' + eokInp(b + '.inc', p.inc, 'w5', S.decedent === p.id ? eokIn(SAL_DEF) + ' (가정)' : '0') + '억</label></div>'; }
    else { h += '<div class="row">' + chk(b + '.small', p.small !== false, '부동산 임대 주업(소규모 성실신고)') + '</div>'; }
    return h; }
  
  function regionChips(a) { var m = a.metro === true ? 'y' : a.metro === false ? 'n' : '';
    var h = '<div class="ezs">어디 있어요? <small>대도시 = 법인이 받을 때(현물출자 등) 취득세 중과 · 모르면 대도시로 봐요(세금이 많은 쪽)</small></div><div class="chips n3 sm">' +
      [['y', '대도시(과밀억제권역)'], ['n', '대도시 아님'], ['', '모름']].map(function (o) { return ch('rgM', o[0], m === o[0], o[1], ' data-a="' + esc(a.id) + '"'); }).join('') + '</div>';
    if (a.kind === 'house') h += '<div class="chips sm" style="margin-top:6px">' + [['y', '조정대상지역'], ['n', '조정대상지역 아님']].map(function (o) { return ch('rgA', o[0], (o[0] === 'y') === !!a.adj, o[1], ' data-a="' + esc(a.id) + '"'); }).join('') + '</div><div class="hint">조정대상지역 = 이 집을 사거나 받을 때 다주택 취득세 중과, 팔 때 양도세 중과 판정에 씀</div>';
    return h; }
  function astOne(i) { var a = S.assets[i], re = isRE(a.kind), fin = a.kind === 'cash' || a.kind === 'listed', b = 'assets.' + i;
    var h = '<div class="row">' + inp(b + '.name', a.name, 'w9', 'text', '이름') + '<select data-p="' + b + '.kind" data-re="1" aria-label="자세한 종류">' + opt(Object.keys(KN).filter(function (k) { return (k === 'ins' || k === 'ret') === isIR(a); }).map(function (k) { return [k, KN[k]]; }), a.kind) + '</select></div><div class="row">';
    if (isIR(a)) return h.slice(0, -('<div class="row">'.length));   
    if (re) { var sdf = stdDef(a); h += '<label>공시가격 ' + eokInp(b + '.std', a.std, 'w5', sdf != null ? String(Math.round(sdf / EOK * 100) / 100) : '모름') + '억</label>'; }
    if (a.kind === 'stock') h += '<label>주식 수 <input type="number" class="w7" data-p="' + b + '.shares" data-t="num" value="' + esc(+a.shares > 0 ? a.shares : '') + '" placeholder="10000" aria-label="주식 수">주</label><label>주당 산 값 <input type="number" class="w7" data-p="' + b + '.acqPer" data-t="num" value="' + esc(+a.acqPer > 0 ? a.acqPer : '') + '" placeholder="5000" aria-label="주당 산 값">원</label>';
    if (!fin) h += '<label>산 값' + (a.kind === 'stock' ? '(합계)' : '') + ' ' + eokInp(b + '.acq', a.acq, 'w5', a.kind === 'stock' ? String(Math.round(svSh(a) * svPer(a) / EOK * 10000) / 10000) : acqDef(a) != null ? String(Math.round(acqDef(a) / EOK * 100) / 100) : '모름') + '억</label><label>산 날 <input type="text" inputmode="numeric" class="w7" data-p="' + b + '.acqDate" data-t="ymd" value="' + esc(a.acqDate || '') + '" placeholder="' + esc((acqDateDef() || '2001-01-01').replace(/-/g, '')) + '" aria-label="산 날"></label>';
    if (!fin) h += '<label>대출 ' + eokInp(b + '.debt', a.debt, 'w5', '0') + '억</label>';
    var hLv = HRon() && isHs(a) ? liveOf(a) : null, hDp = hLv === false ? hDepDef(a) : null, hRt = hLv === false ? hRentDef(a) : null;   
    if (re) h += '<label>임대보증금 ' + eokInp(b + '.deposit', a.deposit, 'w5', depDef(a) != null ? String(Math.round(depDef(a) / EOK * 100) / 100) : hDp != null ? String(Math.round(hDp / EOK * 100) / 100) : '0') + '억</label>';
    if (re) h += '<label>연 임대료 ' + eokInp(b + '.rent', a.rent, 'w5', rentDef(a) != null ? String(Math.round(rentDef(a) / EOK * 100) / 100) : hRt != null ? String(Math.round(hRt / EOK * 10000) / 10000) : '0') + '억</label>';   
    if (a.kind === 'house') h += '<label>' + (hLv === false ? '예전에 산 기간 ' : '산 사람 거주 ') + inp(b + '.hRes', a.hRes, 'w4', 'number', hLv === true && engA(a) && engA(a).hResAuto ? String(engA(a).hRes) : '') + '년</label>';   
    if (a.kind === 'officetel') h += chk(b + '.homeUse', a.homeUse, '주거용');
    if (a.kind === 'stock' || a.kind === 'corp') h += chk(b + '.sme', a.sme !== false, '중소기업');
    h += '</div>';
    var gs0 = []; if (acqDef(a) != null && blankV(a.acq)) gs0.push('산 값 = 시가 × 20% = ' + eok(acqDef(a))); if (!fin && acqDateNo(a) && acqDateDef()) gs0.push('산 날 = ' + ACQ_YEARS + '년 전(' + acqDateDef() + ' · 장기보유특별공제 반영)'); if (depDef(a) != null && blankV(a.deposit)) gs0.push('임대보증금 = 시가 × 3%(연 임대수익 3% 가정의 1년치) = ' + eok(depDef(a))); if (rentDef(a) != null && blankV(a.rent)) gs0.push('연 임대료 = 시가 × 3% = ' + eok(rentDef(a)) + '(지금부터 · 받는 사람 소득에 합쳐 종합과세)');
    if (hDp != null && blankV(a.deposit)) gs0.push('임대보증금 = 시가 × ' + Math.round(ISV.R.houseJeonse * ISV.R.houseDepShare * 1000) / 10 + '% = ' + eok(hDp) + '(전세 환산가 = 시가 × ' + Math.round(ISV.R.houseJeonse * 100) + '% 의 절반 · KB부동산 서울 아파트 전세가율 50.92%, 2026년 1월)'); if (hRt != null && blankV(a.rent)) gs0.push('연 임대료 = (전세 환산가 − 보증금) × ' + Math.round(ISV.R.houseConv * 10000) / 100 + '% = ' + eok(hRt) + '(법정 전월세전환율 = 기준금리 3.25% + 2% · 주택임대차보호법 §7의2, 시행령 §9②)');
    if (hLv === true) h += '<div class="asmx">거주 연수 = 양도세 1세대 1주택 거주 요건, 종부세 1주택 공제(14억)와 거주 기간 세액공제에 같이 쓰임 · 빈칸 = 보유 기간 내내 거주(가정)</div>'; else if (hLv === false) h += '<div class="asmx">거주 아닌 주택 = 임대 놓은 집으로 계산(종부세 거주 공제 없음) · 예전에 산 기간을 넣으면 양도세 장기보유특별공제(소득세법 §95② 표2)에 씀 · 재산 줄 「거주」를 누르면 바뀜</div>';
    if (gs0.length) h += '<div class="asmx">가정 : ' + esc(gs0.join(' · ')) + ' · 실제 값을 적으면 그 값으로 계산</div>';
    if (re && stdNo(a)) h += '<div class="asmx">가정 : 공시가격 = ' + esc(stdRateLab(a)) + (stdDef(a) != null ? ' = ' + eok(stdDef(a)) : '') + ' · 쓰는 곳 = 보유세(재산세·종부세), 상속 취득세, 증여 취득세</div>';
    
    
    if (a.kind === 'stock') { var sv = a.sv || {}, sb = b + '.sv', re0 = svReOf(a)[0];
      h += '<div class="svb"><div class="ezs">주식 평가 <small>채우면 이 평가액이 위 시가 대신 들어가요 · 비우면 위 시가</small></div>';
      h += '<div class="row"><label>직전 1년 순이익 ' + eokInp(sb + '.n1', sv.n1, 'w5', '억') + '억</label><label>직전 2년 ' + eokInp(sb + '.n2', sv.n2, 'w5', '억') + '억</label><label>직전 3년 ' + eokInp(sb + '.n3', sv.n3, 'w5', '억') + '억</label></div>';
      h += '<div class="row"><label>순자산(자산 − 부채) ' + eokInp(sb + '.na', sv.na, 'w5', '억') + '억</label><label>발행주식총수 <input type="number" class="w7" data-p="' + sb + '.total" data-t="num" value="' + esc(+sv.total > 0 ? sv.total : '') + '" placeholder="' + svSh(a) + '" aria-label="발행주식총수">주</label></div>';
      h += '<div class="ezs">부동산 비율 <small>회사 자산 중 땅·건물</small></div><div class="chips n3 sm">' + SV_RE.map(function (r) { return ch('svRe', r[0], r[0] === re0, r[1], ' data-a="' + esc(a.id) + '"'); }).join('') + '</div>';
      h += '<div data-svout="' + esc(a.id) + '">' + svOut(a) + '</div></div>'; }
    
    if (a.kind === 'stock' || a.kind === 'corp') { var bz = a.bizInh || {}, by = bz.years === '' || bz.years == null ? '' : +bz.years, byo = [[10, '10년 이상'], [20, '20년 이상'], [30, '30년 이상']], bInh = +by > 0 && bz.inh !== false, bGift = !!bz.gift;
      if (by !== '' && [10, 20, 30].indexOf(by) < 0) byo.push([by, by + '년']);
      var bkb = function (k, on, lab) { return '<button class="chip" type="button" data-act="bizK" data-a="' + esc(a.id) + '" data-v="' + k + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '') + esc(lab) + '</button>'; };
      h += '<div class="ezs">가업 <small>누르면 체크, 다시 누르면 풀림</small></div><div class="chips sm">' + bkb('gift', bGift, '중소기업 증여특례 가능(조특법 §30의6)') + bkb('inh', bInh, '가업상속공제 가능(상증법 §18의2)') + '</div>';
      if (bInh || bGift) { h += '<div class="row"><label>피상속인 경영 기간 <select data-p="' + b + '.bizInh.years" data-t="num" data-re="1" aria-label="가업 경영 기간">' + opt(byo, by) + '</select></label>';
        h += '<label>정확히 ' + inp(b + '.bizInh.years', by, 'w4', 'number') + '년</label><label>사업용 자산 ' + inp(b + '.bizInh.ratio', bz.ratio, 'w4', 'number', '100') + '%</label><label>회사 크기 <select data-p="' + b + '.bizInh.size" data-re="1">' + opt([['', '모름(중소)'], ['small', '중소기업'], ['mid', '중견기업'], ['big', '대기업(매출 5천억↑)']], bz.size || '') + '</select></label></div>'; }
      if (bInh) h += '<div class="hint">가업상속공제 = 상속 때 18세 이상 자녀(상속인)가 받는 이 주식 × 사업용 자산 비율 · 경영 기간은 상속 때까지 늘어남 · 2027.7.1. 뒤 상속 = 개정법(20년 이상, 경영 연수 × 20억, 50년 이상 1,000억) · 사후관리는 「챙겨 볼 것」</div>';
      if (bGift) h += '<div class="hint">증여특례 = 이 주식을 자녀에게 넘길 때 「특례 증여」(10억 공제, 10% · 과세표준 120억 초과 20% · 한도 경영 10년 300억, 20년 400억, 30년 600억)가 비교에 들어감 · 부모 60세 이상, 자녀 18세 이상 · 사업용 자산 % = 가업자산상당액 비율 · 특례 주식은 상속 때 기간 관계없이 상속재산에 더함(조특법 §30의5⑨)</div>'; }
    if (a.kind === 'house' || (a.kind === 'officetel' && a.homeUse)) { var lk = S.people.filter(function (q) { return q.rel === 'child' || q.rel === 'grand'; });
      if (lk.length) { h += '<div class="row"><label>상속인과 10년 이상 함께 삶 <select data-p="' + b + '.cohab" data-re="1" aria-label="함께 산 자녀">' + opt([['', '아니요']].concat(lk.map(function (q) { return [q.id, q.name + '와(과)']; })), a.cohab || '') + '</select></label></div>';
        if (a.cohab) h += '<div class="hint">동거주택 상속공제(최대 6억) = 그 자녀가 상속받는 몫 − 그 몫 대출 · 요건 = 10년 이상 한 집에서 동거, 그동안 1세대 1주택, 그 자녀 무주택 · 다른 집이 있으면 0</div>'; } }
    if (+a.debt > 0) h += '<div class="hint">대출(금융회사) = 상속 때 금융채무 → 순금융재산에서 뺌(상증령 §19④) · 임대보증금은 금융채무 아님</div>';
    return h; }
  function plansEditor() { var h = '<div class="hint">「아무것도 안 함」은 늘 기준으로 함께 계산 · 「어떻게」는 모든 방법을 돌려 세금 합이 가장 적은 것으로 추천 · 「언제」를 비우면 자동</div>';
    S.plans.forEach(function (pl, pi) {
      h += '<div class="plan"><div class="hd"><span class="tag">안 ' + (pi + 1) + '</span>' + inp('plans.' + pi + '.name', pl.name, 'wn') + '<button class="btn x" data-act="rmPl" data-i="' + pi + '">안 빼기</button></div>';
      pl.sents.forEach(function (x, si) { h += sentHtml(pi, si, x); });
      h += '<div class="row">' + VB.map(function (v) { return '<button class="btn" data-act="addS" data-i="' + pi + '" data-verb="' + v[0] + '">+ ' + esc(v[1]) + '</button>'; }).join('') + '</div></div>'; });
    return h + '<div class="row"><button class="btn acc" data-act="addPl">+ 안 더하기</button></div>'; }

  function whenSel(b, x, canAuto, canInh) { var yo = []; if (canAuto) yo.push(['', '자동']); for (var y = 0; y < Math.max(1, +S.years); y++) yo.push([y, y === 0 ? '지금' : y + '년 뒤']); if (canInh) yo.push(['inherit', '상속 때']);
    var v = x.when == null ? (canAuto ? '' : 0) : x.when; return '<select data-p="' + b + '.when" data-t="when">' + opt(yo, v) + '</select>'; }
  function itemsHtml(b, x, pi, si, one) { var h = '';
    x.items.forEach(function (it, j) { h += '<select data-p="' + b + '.items.' + j + '.asset">' + assetOpts(it.asset, pi, si) + '</select> ' + inp(b + '.items.' + j + '.pct', it.pct, 'w4', 'number', '100') + '<span class="w">%</span>' + (x.items.length > 1 ? ' <button class="btn x" data-act="rmI" data-i="' + pi + '" data-j="' + si + '" data-k="' + j + '">×</button>' : '') + ' '; });
    if (!one) h += '<button class="btn" data-act="addI" data-i="' + pi + '" data-j="' + si + '">+ 재산</button>'; return h; }
  function toHtml(b, x, pi, si, noCorp) { var h = '';
    x.to.forEach(function (t, j) { h += '<select data-p="' + b + '.to.' + j + '.who" data-re="1">' + peopleOpts(t.who, noCorp) + '</select> ' + inp(b + '.to.' + j + '.pct', t.pct, 'w4', 'number', '똑같이') + '<span class="w">%</span>' + (x.to.length > 1 ? ' <button class="btn x" data-act="rmT" data-i="' + pi + '" data-j="' + si + '" data-k="' + j + '">×</button>' : '') + ' '; });
    return h + '<button class="btn" data-act="addT" data-i="' + pi + '" data-j="' + si + '">+ 받는 사람</button>'; }
  function sentHtml(pi, si, x) {
    var b = 'plans.' + pi + '.sents.' + si, v = x.verb || 'give';
    var h = '<div class="sent" data-pi="' + pi + '" data-si="' + si + '"><select data-p="' + b + '.verb" data-re="1" aria-label="사건">' + opt(VB, v) + '</select> <select data-p="' + b + '.from" data-re="1">' + peopleOpts(x.from, v !== 'buy') + '</select><span class="w">이(가) </span>';
    if (v === 'give') { h += itemsHtml(b, x, pi, si) + '<span class="w"> 을(를) </span>' + toHtml(b, x, pi, si, false) + '<span class="w">에게 </span>' + whenSel(b, x, true, true) + '<div class="row">' + chk(b + '.unpaid', x.unpaid, '양도로 고르면 대금 안 받음(받을 돈 = 상속재산)') + '</div>'; }
    else if (v === 'incorp') { h += itemsHtml(b, x, pi, si) + '<span class="w"> 로 법인을 세우고 주식은 </span>' + toHtml(b, x, pi, si, true) + '<span class="w">에게 </span>' + whenSel(b, x, true, false) + '<div class="row">' + chk(b + '.unpaid', x.unpaid, '주식 양도 대금 안 받음(받을 돈 = 상속재산)') + '</div>'; }
    else if (v === 'buy') { var bu = x.buy || {}, bb = b + '.buy';
      h += whenSel(b, x, false, false) + '<span class="w"> 에 </span><select data-p="' + bb + '.kind" data-re="1">' + opt(Object.keys(KN).filter(function (k) { return isRE(k); }).map(function (k) { return [k, KN[k]]; }), bu.kind) + '</select> ' + inp(bb + '.name', bu.name, 'w7', 'text', '이름') + '<span class="w"> 을(를) 삼</span>';
      h += '<div class="row"><label>값 ' + eokInp(bb + '.value', bu.value) + '억</label><label>공시가격 ' + eokInp(bb + '.std', bu.std, 'w5', '모름') + '억</label><label>대출 ' + eokInp(bb + '.debt', bu.debt, 'w5', '0') + '억</label>' + chk(bb + '.build', bu.build, '신축') + '<label>대도시 <select data-p="' + bb + '.metro" data-t="tri">' + opt([['', '모름(대도시)'], ['y', '예'], ['n', '아니오']], bu.metro === true ? 'y' : bu.metro === false ? 'n' : '') + '</select></label></div>'; }
    else if (v === 'sell') { h += itemsHtml(b, x, pi, si) + '<span class="w"> 을(를) </span>' + whenSel(b, x, false, false) + '<span class="w"> 남에게 팖 · 값 </span>' + eokInp(b + '.won', x.won, 'w5', '시가') + '<span class="w">억</span>'; }
    else if (v === 'hold') { h += itemsHtml(b, x, pi, si) + '<span class="w"> 을(를) </span>' + whenSel(b, x, false, false) + '<span class="w"> 부터 </span>' + inp(b + '.years', x.years || 5, 'w4', 'number') + '<span class="w">년 보유</span>'; }
    else if (v === 'rent') { h += itemsHtml(b, x, pi, si) + '<span class="w"> 을(를) </span>' + whenSel(b, x, false, false) + '<span class="w"> 부터 세 줌 · 연 임대료 </span>' + eokInp(b + '.rent', x.rent, 'w5') + '<span class="w">억</span>'; }
    h += ' <button class="btn x" data-act="rmS" data-i="' + pi + '" data-j="' + si + '">사건 빼기</button>';
    h += '<div class="auto" data-auto="' + pi + '.' + si + '"></div>';
    return h + '</div>'; }

  
  function ezTree() {
    var P = S.people, W = 76, H = 46, GX = 8, GY = 28, U = W + GX;
    var me = P.filter(function (p) { return p.rel === 'me'; })[0], sp = spouseP(), K = kidsL();
    var par = P.filter(function (p) { return p.rel === 'parent'; }), top = P.filter(function (p) { return p.rel === 'sibling'; }).concat([me], sp ? [sp] : [], P.filter(function (p) { return p.rel === 'other'; }));
    var span = K.map(function (c) { return Math.max(1, grandsOf(c.id).length); }), etc = P.filter(function (p) { return p.rel === 'inlaw' || p.rel === 'corp' || (p.rel === 'grand' && !K.some(function (c) { return c.id === p.of; })); });
    var kidU = span.reduce(function (s, x) { return s + x; }, 0) + etc.length, nU = Math.max(top.length, par.length, kidU, 1), w = Math.max(240, nU * U + GX);
    var pos = {}, y = 8, rows = [];
    function row(L, yy) { var x0 = (w - (L.length * U - GX)) / 2; L.forEach(function (p, i) { pos[p.id] = { x: x0 + i * U, y: yy }; }); }
    if (par.length) { row(par, y); y += H + GY; }
    row(top, y); var yTop = y; y += H + GY;
    var yKid = y, x = (w - (kidU * U - GX)) / 2, hasG = false;
    K.forEach(function (c, i) { var G = grandsOf(c.id), sw = span[i] * U - GX; pos[c.id] = { x: x + (sw - W) / 2, y: yKid };
      G.forEach(function (g, j) { pos[g.id] = { x: x + j * U, y: yKid + H + GY }; hasG = true; }); x += span[i] * U; });
    etc.forEach(function (p) { pos[p.id] = { x: x, y: yKid }; x += U; });
    var hh = (K.length || etc.length ? yKid + H : yTop + H) + (hasG ? H + GY : 0) + 8;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '" role="img" aria-label="가족 그림">';
    function ln(x1, y1, x2, y2, d) { s += '<path d="M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + '" stroke="#7FA3D6" stroke-width="1.6" fill="none"' + (d ? ' stroke-dasharray="4 3"' : '') + '/>'; }
    function down(fx, fy, L) { if (!L.length) return; var by = L.map(function (p) { return pos[p.id].y; })[0] - GY / 2; ln(fx, fy, fx, by); var xs = L.map(function (p) { return pos[p.id].x + W / 2; }).concat([fx]);
      ln(Math.min.apply(null, xs), by, Math.max.apply(null, xs), by); L.forEach(function (p) { ln(pos[p.id].x + W / 2, by, pos[p.id].x + W / 2, pos[p.id].y); }); }
    if (sp) ln(pos[me.id].x + W, yTop + H / 2, pos[sp.id].x, yTop + H / 2);
    par.forEach(function (p) { ln(pos[p.id].x + W / 2, pos[p.id].y + H, pos[me.id].x + W / 2, yTop, true); });
    if (K.length) down(sp ? (pos[me.id].x + W + pos[sp.id].x) / 2 : pos[me.id].x + W / 2, sp ? yTop + H / 2 : yTop + H, K);
    K.forEach(function (c) { var G = grandsOf(c.id); if (G.length) down(pos[c.id].x + W / 2, pos[c.id].y + H, G); });
    P.forEach(function (p) { var q = pos[p.id]; if (!q) return; var dec = S.decedent === p.id, minor = p.age !== '' && p.age != null && +p.age < 19 && p.rel !== 'corp';
      s += '<g data-act="person" data-pid="' + esc(p.id) + '" style="cursor:pointer"><rect x="' + q.x + '" y="' + q.y + '" width="' + W + '" height="' + H + '" rx="' + (p.rel === 'corp' ? 4 : 12) + '" fill="' + (p.rel === 'me' ? '#E3EAF6' : '#fff') + '" stroke="' + (p.alive === false ? '#BCD0EC' : '#1F3A68') + '" stroke-width="' + (dec ? 2.4 : 1.2) + '"' + (p.alive === false ? ' stroke-dasharray="4 3"' : '') + '/>';
      var t1 = p.name || RN[p.rel]; if (t1.length > 6) t1 = t1.slice(0, 6) + '…';
      s += '<text x="' + (q.x + W / 2) + '" y="' + (q.y + 20) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#17233B">' + esc(t1) + '</text>';
      var t2 = p.rel === 'corp' ? '법인' : (p.age !== '' && p.age != null ? p.age + '세' : '') + (minor ? ' 미성년' : '');
      s += '<text x="' + (q.x + W / 2) + '" y="' + (q.y + 37) + '" text-anchor="middle" font-size="12" fill="' + (minor ? '#C2372C' : '#55607A') + '">' + esc(t2.trim()) + '</text></g>'; });
    return s + '</svg>'; }

  function rmAsset(aid) { var i = S.assets.map(function (x) { return x.id; }).indexOf(aid); if (i < 0) return; S.assets.splice(i, 1);
    S.plans.forEach(function (pl) { pl.sents.forEach(function (x) { x.items = x.items.filter(function (t) { return t.asset !== aid; }); }); pl.sents = pl.sents.filter(function (x) { return x.items.length || x.verb === 'buy'; }); }); }

  
  function lineWhen(l, P) { return l.t === 'y' ? '해마다(' + P.N + '년 합)' : l.t === 'N' ? '상속 때(' + P.N + '년 뒤)' : l.t === 0 ? '지금' : l.t + '년 뒤'; }
  function tw(t) { return t === 0 ? '지금' : t + '년 뒤'; }
  function famOf(k) { return k.indexOf('법인세') === 0 ? '법인세' : k.indexOf('증여세') === 0 ? '증여세' : k.indexOf('취득세') === 0 ? '취득세' : k.indexOf('양도세') === 0 ? '양도세' : k; }
  function mixTxt(m) { if (!m) return ''; var a = []; if (m.g0) a.push('지금 증여 ' + m.g0 + '%'); if (m.s0) a.push('지금 양도 ' + m.s0 + '%'); if (m.g5) a.push('5년 뒤 증여 ' + m.g5 + '%'); if (m.s5) a.push('5년 뒤 양도 ' + m.s5 + '%'); return a.length ? a.join(' + ') : '주식 넘기지 않음(대표가 가짐)'; }
  function methodTxt(x, MN) { var n = (MN && MN[x.how]) || VBN[x.how] || x.how; if (x.how === 'incorp') n = '현물출자 후 ' + mixTxt(x.mix); return n + (x.how !== 'inherit' && x.how !== 'keep' && x.when != null ? ' · ' + tw(x.when) : ''); }
  function sentLab(x) { var v = x.verb || 'give';
    if (v === 'buy') return nm(x.from) + ' ' + (x.buy ? x.buy.name : '') + ' 취득';
    var its = (x.items || []).map(function (i) { return aname(i.asset) + (i.pct < 100 ? ' ' + Math.round(i.pct * 100) / 100 + '%' : ''); }).join(', ');
    if (v === 'give' || v === 'incorp') return nm(x.from) + ' → ' + its + ' → ' + (x.to || []).map(function (t) { return nm(t.who); }).join(', ') + (v === 'incorp' ? ' (현물출자)' : '');
    return nm(x.from) + ' ' + its + ' ' + VBN[v]; }
  function renderRes() {
    var h = '';
    if (ERR) { $('res').innerHTML = '<div class="card"><div class="ex"><b>계산 멈춤</b> — ' + esc(ERR) + '</div></div>'; return; }
    if (!R) { $('res').innerHTML = ''; return; }
    if (!S.assets.some(aOk)) { $('res').innerHTML = '<div class="card" id="cWait"><h2>결과</h2><div class="gx-sub" style="text-align:center">위 「재산」에 시가를 넣으면 여기에 세금이 나와요</div></div>'; return; }
    h += tabBar() + rateBox() + tpOpen(1) + nowCard() + '</div>';   
    h += tpOpen(2) + g2Card() + (TAB === 2 ? b2Card() : '') + '</div>' + tpOpen(3) + g3Card() + (TAB === 3 ? p3Card() : '');      
    var base = R.plans[0], P = R.plans[SEL] || base, maxT = Math.max.apply(null, R.plans.map(function (p) { return p.total; })) || 1, MN = R.MN || {};
    var bp = R.plans.filter(function (p) { return p.key === R.best; })[0] || base, bd = bp.total - base.total, GI = !!R.gbrIn, GIc = GI ? ' <span class="chip">건보료 포함</span>' : '';   
    
    var bs = (bp.sents || []).filter(function (x) { return x.auto || x.whenAuto || x.how === 'incorp'; });
    h += '<details class="det" id="cCmp" data-open="cmp"' + (OPEN.cmp ? ' open' : '') + '><summary>안끼리 직접 비교<small>' + (bp === base ? '현행 유지 ' + eok(base.total) : '추천 ' + esc(bp.name) + ' ' + eok(bp.total) + ' (' + (bd <= 0 ? '▼' + eok(-bd) : '▲' + eok(bd)) + ')') + ' · 안 ' + R.plans.length + '개 세금 합, 세액 구성, 세금 내역</small></summary><div class="db">';
    h += '<div class="hero" id="cRec"><div class="h0">' + (bp === base ? '현행 유지' : '추천 · 가족 세금 합' + (GI ? '(건보료 포함)' : '') + '이 가장 적은 안') + ' · ' + esc(pn(decP())) + '(피상속인) ' + R.N + '년 뒤 상속개시 기준</div>';
    h += '<div class="h1">' + (bp === base ? (R.plans.length > 1 ? '현행 유지가 가장 적음' : '아무것도 안 할 때') : '추천 : ' + esc(bp.name)) + '</div>';
    h += '<div class="h2"><span class="k">세금 합 <span data-won="' + bp.total + '" data-k="rec.total">' + eok(bp.total) + '</span></span>' + (bp === base ? '' : '<span class="sv">현행 유지보다 <span data-won="' + (-bd) + '" data-k="rec.save">▼' + eok(-bd) + '</span></span>') + '</div>';
    if (bs.length) h += '<ul>' + bs.slice(0, 3).map(function (x) { return '<li>' + esc(sentLab(x)) + ' : <b>' + esc(methodTxt(x, MN)) + '</b></li>'; }).join('') + (bs.length > 3 ? '<li>외 ' + (bs.length - 3) + '건 = 자세히</li>' : '') + '</ul>';
    h += '</div>';
    
    h += '<div class="card" id="cSum"><h2>안끼리 세금 합 비교' + (GI ? ' <span class="tag">건보료 포함</span>' : '') + '</h2><div class="cmp">';
    var XP = R.plans.map(function (p) { return xOf(p, R.N); }), x2ok = XP.every(function (x) { return !!x.sec; });
    R.plans.forEach(function (p, i) { var d = p.total - base.total;
      h += '<button type="button" class="pc' + (i === SEL ? ' on' : '') + (p.key === R.best ? ' best' : '') + '" data-sel="' + i + '" aria-pressed="' + (i === SEL) + '"><span class="nm">' + esc(i ? p.name : '현행 유지(기준)') + (p.key === R.best && R.plans.length > 1 ? '<span class="best-t">추천</span>' : '') + (i && keepSame(p, base) ? '<span class="best-t kp">증여보다 그대로가 세금 적음</span>' : '') + '</span><span class="tt" data-won="' + p.total + '" data-k="total.' + i + '">' + eok(p.total) + '</span>' +
        '<span class="bk"><i style="width:' + Math.max(1, p.total / maxT * 100).toFixed(2) + '%"></i></span>' +
        (i ? '<span class="df ' + (d <= 0 ? 'dn' : 'up') + '" data-won="' + d + '" data-k="diff.' + i + '">' + (d <= 0 ? '▼' + eok(-d) + ' 적음' : '▲' + eok(d) + ' 많음') + '</span>' : '<span class="df">기준(아무것도 안 함)</span>') +
        (XP[i].sec ? '<span class="x2">2차 포함 합 <b data-won="' + XP[i].sec.all + '" data-k="all2.' + i + '">' + eok(XP[i].sec.all) + '</b></span>' : '') + (XP[i].pay || XP[i].yu.length ? '<span class="x2 w">' + [XP[i].pay ? '⚠ 낼 현금 ' + eok(XP[i].pay.short) + ' 부족' : '', XP[i].yu.length ? '⚠ 유류분 부족(추정) ' + XP[i].yu.length + '명' : ''].filter(Boolean).join(' · ') + '</span>' : '') + '</button>'; });
    if (x2ok && R.plans.length > 1) { var m1 = 0, m2 = 0; R.plans.forEach(function (p, i) { if (p.total < R.plans[m1].total) m1 = i; if (XP[i].sec.all < XP[m2].sec.all) m2 = i; });
      if (m1 !== m2) h += '<div class="ex" id="sec2Flip">⚠ 2차 상속까지 보면 <b>' + esc(m2 ? R.plans[m2].name : '현행 유지') + '</b> 안이 가장 적음(2차 포함 합 ' + eok(XP[m2].sec.all) + ') · 순위는 세금 합(1차까지) 기준 그대로</div>'; }
    h += xWarn(XP[SEL] || XP[0], 'sel');
    if (TAB === 3 && S.p3 && S.p3.how) { var cA = astOf(S.p3.asset), cO = cA ? p3Get(S.p3.how, cA.id, R.N) : null, cN = '고객 선택 : ' + (cA ? aLab(cA) + ' ' : '') + (P3M.filter(function (x) { return x[0] === S.p3.how; })[0] || [0, S.p3.how])[1];
      if (cA && !cO) { clearTimeout(CQ); CQ = setTimeout(function () { p3Calc(S.p3.how, cA.id, R.N); if (TAB === 3) renderRes(); }, 60); h += '<div class="pc cust"><span class="nm">' + esc(cN) + '<span class="best-t cu">고객 선택</span></span><span class="tt hint">계산 중…</span></div>'; }
      else if (cO && cO.total != null) { var cd = cO.total - base.total;
        h += '<div class="pc cust"><span class="nm">' + esc(cN) + '<span class="best-t cu">고객 선택</span></span><span class="tt" data-won="' + cO.total + '" data-k="total.cust">' + eok(cO.total) + '</span><span class="bk"><i style="width:' + Math.min(100, Math.max(1, cO.total / maxT * 100)).toFixed(2) + '%"></i></span><span class="df ' + (cd <= 0 ? 'dn' : 'up') + '" data-won="' + cd + '" data-k="diff.cust">' + (cd <= 0 ? '▼' + eok(-cd) + ' 적음' : '▲' + eok(cd) + ' 많음') + '</span></div>'; }
      else if (cO && cO.no) h += '<div class="pc cust"><span class="nm">' + esc(cN) + '</span><span class="tt hint">' + esc(cO.no) + '</span></div>'; }
    h += '</div>' + (R.plans.length > 1 ? '<div class="hint" style="margin-top:8px;text-align:center">안을 누르면 아래 표가 그 안으로 바뀌어요</div>' : '') + '</div>';
    h += taxCard(base, P, GI);
    
    var L = P.lines.slice().sort(function (a, b) { function o(t) { return t === 'y' ? 9998 : t === 'N' ? 9999 : +t; } return o(a.t) - o(b.t); });
    var main = L.filter(function (l) { return !l.ref; }).slice().sort(function (a, b) { return b.amt - a.amt; }).slice(0, 6), A1 = L.filter(function (l) { return main.indexOf(l) >= 0; }), A2 = L.filter(function (l) { return main.indexOf(l) < 0; });
    function lrow(l) { var ix = P.lines.indexOf(l); return '<tr' + (l.ref ? ' class="ref"' : '') + '><td class="nw">' + esc(nm(l.who)) + (l.from ? '<div class="hint">← ' + esc(nm(l.from)) + '</div>' : '') + '</td><td>' + esc(lineWhen(l, P)) + '</td><td>' + esc(l.tax) + (l.ref ? ' <span class="tag g">참고, 합계 밖</span>' : '') + '</td><td class="r"><button class="v" type="button" data-lens="' + ix + '" data-won="' + l.amt + '" data-k="line.' + SEL + '.' + ix + '">' + eok(l.amt) + '</button></td></tr>'; }
    var TH = '<thead><tr><th>누가</th><th>언제</th><th>무슨 세금</th><th class="r">얼마</th></tr></thead>';
    var Lp = L.filter(function (l) { return !l.ref && l.amt > 0; });
    h += '<div class="card" id="cDet"><h2>세금 내역 — 누가, 언제, 얼마</h2><div class="hint" style="margin:-2px 0 8px">' + esc(SEL ? P.name : '현행 유지') + ' 기준 · 사람별 낼 세금(때마다 색)</div>' + (Lp.length ? p3Ppl({ lines: Lp }, R.N, 'det.ppl.' + SEL + '.') : '<div class="hint">낼 세금 없음</div>');
    h += '<details class="more" data-open="lines"' + (OPEN.lines ? ' open' : '') + '><summary>표로 자세히 — ' + L.length + '줄 · 금액을 누르면 계산 과정</summary><div class="mb tw"><table>' + TH + '<tbody>' + L.map(lrow).join('') + (L.length ? '' : '<tr><td colspan="4" class="hint">낼 세금 없음</td></tr>') + '</tbody></table></div></details></div>';
    
    var dk = (R.defaults || []).filter(function (d) { return /모름/.test(d); }).length;
    h += '<div class="asm" id="cAsm"><b>가정</b> : ' + R.N + '년 뒤 상속, ' + rTxt() + (dk ? ', 안 넣은 칸 ' + dk + '개 = 세금이 많은 쪽 값' : '') + asmAcq() + ' · 세금 숫자 = 계산 엔진 값 그대로' +
      '<details data-open="asm"' + (OPEN.asm ? ' open' : '') + '><summary>가정 ' + asmAll().length + '개 모두 보기</summary><ul class="ls">' + asmAll().map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul></details></div>';
    
    h += '<details class="det" id="cMore" data-open="res"' + (OPEN.res ? ' open' : '') + '><summary>자세히<small>세목, 상속 시점, 방법 순위, 사건마다, 해마다, 사람별, 챙겨 볼 것</small></summary><div class="db">';
    var taxes = []; R.plans.forEach(function (p) { Object.keys(p.byTax).forEach(function (k) { if (taxes.indexOf(k) < 0 && p.byTax[k]) taxes.push(k); }); });
    h += '<div class="sec" id="cTax"><h4>세목별 — 안마다</h4><div class="yr"><span class="hint">상속 시점</span><input type="range" min="1" max="40" step="1" value="' + R.N + '" id="yrs" aria-label="상속 시점"><b id="yrsV">' + R.N + '년 뒤</b></div><div class="bars" style="margin-top:8px">';
    R.plans.forEach(function (p) { h += '<div class="br"><span>' + esc(p.name) + '</span><span class="bk">' + taxes.map(function (k) { var v = p.byTax[k] || 0; return v > 0 ? '<span style="width:' + (v / maxT * 100).toFixed(2) + '%;background:' + (TAXC[k] || TAXC[famOf(k)] || '#999') + '" title="' + esc(k + ' ' + eok(v)) + '"></span>' : ''; }).join('') + '</span><b>' + eok(p.total) + '</b></div>'; });
    h += '<div class="lg">' + taxes.map(function (k) { return '<span><i style="background:' + (TAXC[k] || TAXC[famOf(k)] || '#999') + '"></i>' + esc(k) + '</span>'; }).join('') + '</div></div>';
    h += '<div class="tw" style="margin-top:8px"><table><thead><tr><th>' + esc(P.name) + '</th>' + taxes.map(function (k) { return '<th class="r">' + esc(k.replace('(재산세 + 종부세)', '')) + '</th>'; }).join('') + '</tr></thead><tbody><tr><td>합계' + (GI ? '<div class="hint">건보료 포함</div>' : '') + '</td>' + taxes.map(function (k) { var v = P.byTax[k] || 0; return '<td class="r" data-won="' + v + '" data-k="bytax.' + SEL + '.' + esc(k) + '">' + eok(v) + '</td>'; }).join('') + '</tr></tbody></table></div></div>';
    
    var rk = (P.rank || []).filter(function (r) { return r.rows.length > 1 || r.no.length; });
    if (rk.length) {
      h += '<div class="sec" id="cRank"><h4>' + esc(P.name) + ' — 방법 순위</h4>';
      rk.forEach(function (r) { var x = P.sents[r.i], top = r.rows[0] ? r.rows[0].total : 0;
        h += '<div class="hint" style="margin-top:6px"><b>' + esc(sentLab(x)) + '</b></div><div class="tw"><table><thead><tr><th>순위</th><th>방법</th><th>때</th><th class="r">세금 합' + (GI ? '(건보료 포함)' : '') + '</th><th class="r">1위와 차이</th></tr></thead><tbody>';
        r.rows.forEach(function (z, j) { h += '<tr' + (j === 0 ? ' class="r1"' : '') + '><td>' + (j + 1) + '</td><td>' + esc(z.name) + (z.m === 'incorp' && z.h && z.h.mix ? '<div class="hint">' + esc(mixTxt(z.h.mix)) + '</div>' : '') + '</td><td class="nw">' + (z.when == null ? '상속 때' : tw(z.when)) + '</td><td class="r" data-won="' + z.total + '" data-k="rank.' + SEL + '.' + r.i + '.' + j + '">' + eok(z.total) + '</td><td class="r">' + (j ? '▲' + eok(z.total - top) : '—') + '</td></tr>'; });
        h += '</tbody></table></div>';
        if (r.no.length) h += '<ul class="ls no">' + r.no.map(function (z) { return '<li><b>' + esc(z.name || MN[z.m] || z.m) + '</b> 적용 불가 — ' + esc(z.why) + '</li>'; }).join('') + '</ul>'; });
      h += '<div class="hint">세금 합 = 그 사건 방법·때만 바꾸고 나머지는 같게 둔 안 전체 합' + (GI ? '(건보료 포함)' : '') + ' · 같으면 자녀 몫 큰 쪽</div></div>'; }

    
    var mx = (P.sents || []).map(function (x, i) { return { x: x, i: i }; }).filter(function (z) { return z.x.how === 'incorp' && z.x.mix; });
    if (mx.length) {
      h += '<div class="sec" id="cMix"><h4>현물출자 후 증여·양도 섞기 — 최선 비율</h4>';
      mx.forEach(function (z) { var m = z.x.mix, c = z.x.mixCheck, info = (P.mixes || {})[z.i] || {};
        h += '<div class="pp"><div><b>' + esc(sentLab(z.x)) + '</b> · ' + tw(z.x.when) + ' 설립</div><div class="mixg">' +
          [['지금 증여', m.g0], ['지금 양도', m.s0], ['5년 뒤 증여', m.g5], ['5년 뒤 양도', m.s5]].map(function (q) { return '<div><span class="hint">' + q[0] + '</span><b>' + (q[1] || 0) + '%</b></div>'; }).join('') + '</div>';
        h += '<ul class="ls"><li>5년 안 넘긴 몫 ' + ((m.g0 || 0) + (m.s0 || 0)) + '% ≤ 49% → 이월과세액 대표 납부 없음(조특법 §32⑤2호 · 50% 이상이면 납부)</li>';
        if (info.mkt) h += '<li>자녀 양도가 = 그때 시가(순자산 × 할증) : 설립 때 ' + eok(info.V0) + (info.V5 != null ? ', 5년 뒤 ' + eok(info.V5) : '') + '(주식 전체) · 자금출처 한도도 그때 값</li><li>현물출자가액(설립 때 순자산 · 주식 취득가액) ' + eok(info.P0) + '</li>';
        else if (info.P0) h += '<li>현물출자가액(주식 1주당 값의 바탕 · 설립 때 순자산) ' + eok(info.P0) + ' · 자녀 양도가 = 현물출자가액</li>';
        if (info.defer) h += '<li>이월과세액 ' + eok(info.defer) + ' = 법인이 그 부동산을 팔 때 법인이 냄(참고 · 주식 평가에서 안 뺌)</li>';
        if (c) h += '<li>이웃 확인(±1%p) : ' + (c.ok ? '모두 같거나 큼 → 이 조합이 가장 적음' : '더 적은 이웃 있음 — 확인 필요') + ' · ' + c.tried + '가지 돌림</li>';
        h += '</ul></div>'; });
      h += '</div>'; }

    
    var EV = P.events || [];
    if (EV.length) {
      h += '<div class="sec" id="cEv"><h4>' + esc(P.name) + ' — 사건마다 세금 전/후</h4>';
      EV.forEach(function (e, j) { var x = P.sents[e.i] || {}, b0 = e.before ? e.before.sum : null, a0 = e.after ? e.after.sum : null;
        function yv(o) { return o ? o.hold + o.rtx + (o.itx || 0) + (GI ? o.gbr : 0) : 0; }
        h += '<div class="ev"><div class="eh"><span class="tag">' + esc(tw(e.t)) + '</span> <b>' + esc(sentLab(x)) + '</b>' + (x.how && x.how !== x.verb ? ' <span class="hint">' + esc(methodTxt(x, MN)) + '</span>' : '') + '</div>';
        h += '<div class="eg"><div><span class="hint">그 순간 세금</span><b data-won="' + e.now + '" data-k="ev.' + SEL + '.' + j + '.now">' + eok(e.now) + '</b></div>';
        if (b0) { var d = yv(a0) - yv(b0);
          h += '<div><span class="hint">해마다 세금 전</span><b data-won="' + yv(b0) + '" data-k="ev.' + SEL + '.' + j + '.before">' + eok(yv(b0)) + '</b></div><div><span class="hint">해마다 세금 후</span><b data-won="' + yv(a0) + '" data-k="ev.' + SEL + '.' + j + '.after">' + eok(yv(a0)) + '</b></div><div><span class="hint">해마다 차이</span><b class="' + (d <= 0 ? 'dn' : 'up') + '">' + (d === 0 ? '변화 없음' : d < 0 ? '▼' + eok(-d) : '▲' + eok(d)) + '</b></div>'; }
        h += '</div>';
        if (b0) h += '<div class="hint">해마다 = 보유세(재산세 + 종부세 · 사람별 합산) ' + eok(b0.hold) + ' → ' + eok(a0.hold) + ', 임대소득세 ' + eok(b0.rtx) + ' → ' + eok(a0.rtx) + (NOGB ? '' : ' · 건보료' + (GI ? '' : '(참고)') + ' ' + eok(b0.gbr) + ' → ' + eok(a0.gbr)) + ' · 그 해 법령·값</div>';
        if (e.lines && e.lines.length) { var eK = {}, eL = [];   
          e.lines.filter(function (l) { return !l.ref; }).forEach(function (l) { var mk = l.id === 'cgt' ? l.tax + '|' + l.who + '|' + String(l.note || '').split(' ')[0] : ''; if (mk && eK[mk]) { eK[mk].amt += l.amt; eK[mk].n++; } else eL.push(eK[mk || ('_' + eL.length)] = { tax: l.tax, who: l.who, amt: l.amt, n: 1 }); });
          h += '<ul class="ls">' + eL.map(function (l) { return '<li>' + esc(l.tax) + (l.n > 1 ? '(' + l.n + '줄 합)' : '') + ' ' + esc(nm(l.who)) + ' ' + eok(l.amt) + '</li>'; }).join('') + '</ul>'; }
        h += '</div>'; });
      h += '</div>'; }

    
    var YP = P.years || [], YB = base.years || [];
    if (YP.length) { var yt = function (y) { return y ? y.now + y.hold + y.rtx + (y.itx || 0) + (GI ? y.gbr : 0) : 0; }, mY = 1;
      YP.forEach(function (y, k) { mY = Math.max(mY, yt(y), yt(YB[k])); });
      h += '<div class="sec" id="cYr"><h4>해마다 낸 세금 — 시간축</h4><div class="lg"><span><i style="background:#BCD0EC"></i>아무 사건 없음</span><span><i style="background:#1F3A68"></i>' + esc(P.name) + '</span></div><div class="yrs">';
      YP.forEach(function (y, k) { var b = YB[k];
        h += '<div class="yb"><span>' + tw(y.t) + '</span><span class="bk2"><span style="width:' + (yt(b) / mY * 100).toFixed(2) + '%;background:#BCD0EC"></span><span style="width:' + (yt(y) / mY * 100).toFixed(2) + '%;background:#1F3A68"></span></span><b data-won="' + yt(y) + '" data-k="yr.' + SEL + '.' + y.t + '">' + eok(yt(y)) + '</b></div>'; });
      h += '</div><div class="hint">해마다 = 그 해 사건 세금(취득세·증여세·양도세 등) + 보유세 + 임대소득세' + (NOGB ? '' : GI ? ' + 건보료' : ' · 건보료는 참고라 뺌') + ' · 상속세는 「상속 때」 한 번</div></div>'; }

    
    h += '<div class="sec" id="cPpl"><h4>사람별 — 낸 세금과 손에 남는 돈 <span class="tag w">손에 남는 돈 = 엔진 밖 계산</span></h4><div class="tw"><table><thead><tr><th>사람</th><th class="r">낸 세금</th><th class="r">받은 재산</th><th class="r">떠안은 빚</th><th class="r">손에 남는 돈</th></tr></thead><tbody>';
    P.people.forEach(function (q) { h += '<tr><td>' + esc(q.name) + '</td><td class="r" data-won="' + q.taxes + '" data-k="ptax.' + SEL + '.' + esc(q.id) + '">' + eok(q.taxes) + '</td><td class="r">' + eok(q.gross) + '</td><td class="r">' + eok(q.debt) + '</td><td class="r"><b>' + eok(q.net) + '</b></td></tr>'; });
    if (!P.people.length) h += '<tr><td colspan="5" class="hint">받는 사람 없음</td></tr>';
    h += '</tbody></table></div><div class="hint">손에 남는 돈 = 받은 재산(오른 값) − 떠안은 빚 − 낸 세금 · 더하기·빼기만 하고 세금 숫자는 엔진 값 · 상속세는 받은 몫대로 나눔(상증법 §3의2)</div>';
    if (P.short && P.short.length) h += '<div class="ex"><b>자금출처 부족</b> — ' + P.short.map(function (z) { return esc(nm(z.who) + ' 살 돈 ' + eok(z.need) + ' > 자금출처 ' + eok(z.fund)); }).join(' / ') + ' · 증여 추정(상증법 §45) 걱정</div>';
    h += '</div>';

    
    h += '<div class="sec" id="cTrend"><h4>상속이 언제냐에 따라</h4><div class="tw"><table><thead><tr><th>상속</th>' + R.plans.map(function (p) { return '<th class="r">' + esc(p.name) + '</th>'; }).join('') + '</tr></thead><tbody>';
    R.trend.forEach(function (t) { var mi = t.totals.indexOf(Math.min.apply(null, t.totals)); h += '<tr><td>' + t.n + '년 뒤</td>' + t.totals.map(function (v, i) { return '<td class="r"' + (i === mi ? ' style="color:#1F3A68;font-weight:800"' : '') + ' data-won="' + v + '" data-k="trend.' + t.n + '.' + i + '">' + eok(v) + '</td>'; }).join('') + '</tr>'; });
    h += '</tbody></table></div><div class="hint">방법·때는 ' + R.N + '년 뒤 상속 기준으로 고른 것 그대로</div></div>';

    
    h += '<div class="sec" id="cRisk"><h4>챙겨 볼 것</h4>';
    if (P.risks.length) h += '<ul class="ls">' + P.risks.map(function (x) { return '<li>' + esc(x.lvl + ' ' + x.t) + (x.law ? ' <span class="hint">(' + esc(x.law) + ')</span>' : '') + '</li>'; }).join('') + '</ul>';
    h += '<details><summary>가정(모르는 칸에 넣은 값) ' + asmAll().length + '개</summary><ul class="ls">' + asmAll().map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul></details>';
    h += '<details><summary>엔진 밖 계산 · 아직 없는 것</summary><ul class="ls"><li>손에 남는 돈(더하기·빼기)</li>' + (R.corpHoldEst ? '<li>법인 주식을 받은 뒤 5년 안 개발사업·인허가·상장 같은 사유로 오른 몫 증여(상증법 §42의3)</li><li>법인이 원래 가진 재산(입력 없음 · 이 계산에서 들어간 재산만 상속재산에 넣음)</li>' : '<li>법인에게 준 뒤 늘어난 법인 주식 가치의 상속재산 반영</li>') + '<li>상장주식·현금 매매(증여로 바꿔 계산)</li><li>상속세 연부연납 가산금</li><li>가업상속공제 사후관리 추징, 동거주택 요건(10년 동거·1세대 1주택) 확인 = 답 기준</li><li>이미 한 사전증여 중 부과제척기간이 지나 증여세가 부과되지 않은 것(§28① 단서 — 증여세액공제 안 됨) = 답 기준(신고한 것으로 봄)</li><li>2차 상속세 = 참고(총부담 밖) · 배우자 본인 재산 = 엔진 값 빼기</li><li>상속세 낼 현금 = 부족 경고만(연부연납 가산금, 재산을 팔아 낼 때 양도세는 세금 합 밖)</li><li>유류분 = 추정 경고만(민법 · 세금 합과 순위 밖)</li></ul></details></div>';
    h += '</div></details>';
    h += '</div></details>';   
    h += '</div>';   
    $('res').innerHTML = h;
    fillAuto(); }
  
  var TROW = [['상속세', '1차 상속세'], ['증여세', '증여세(사전증여 등)'], ['양도세', '양도소득세'], ['취득세', '취득세'], ['상속 취득세', '상속 취득세'], ['보유세(재산세 + 종부세)', '보유세(재산세 + 종부세)'], ['임대소득세', '임대소득세'], ['법인세', '법인세'], ['등록면허세', '등록면허세'], ['건강보험료(지역)', '건강보험료(지역)']];
  function fam2(k) { var f = famOf(k); return /^증여세/.test(f) ? '증여세' : /^상속 취득세/.test(k) ? '상속 취득세' : f; }
  function rowsOf(p) { var o = {}; Object.keys(p.byTax || {}).forEach(function (k) { var f = fam2(k); o[f] = (o[f] || 0) + (p.byTax[k] || 0); }); return o; }
  function taxCard(base, P, GI) {
    var two = P !== base, A = rowsOf(base), B = rowsOf(P), keys = TROW.map(function (x) { return x[0]; }), ex = [];
    Object.keys(A).concat(Object.keys(B)).forEach(function (k) { if (keys.indexOf(k) < 0 && ex.indexOf(k) < 0) ex.push(k); });
    var L = TROW.concat(ex.map(function (k) { return [k, k]; })).filter(function (x) { return (A[x[0]] || 0) || (B[x[0]] || 0); });
    var h = '<div class="card" id="cTaxT"><h2>세액 구성 — ' + esc(pn(decP())) + '(피상속인) 기준</h2><div class="hint" style="text-align:center;margin:-6px 0 8px">' + R.N + '년 뒤 상속개시 · ' + (two ? '현행 유지 vs ' + esc(P.name) : '현행 유지') + '</div>';
    
    h += two ? gxBA(L.map(function (x) { return { lab: x[1], a: A[x[0]] || 0, b: B[x[0]] || 0, k: 'tax.' + x[0] }; }).concat([{ lab: '총부담' + (GI ? '(건보료 포함)' : ''), a: base.total, b: P.total, k: 'tax.total' }]), '현행 유지', P.key === R.best ? '추천안' : '선택한 안', true) : gxHB(L.map(function (x) { return { lab: x[1], v: B[x[0]] || 0, k: 'tax.' + x[0] + '~bar' }; }), '세목별');
    h += '<details class="gx-more" data-open="taxT"' + (OPEN.taxT ? ' open' : '') + '><summary>세목 표 자세히</summary><div class="mb"><div class="tw"><table class="tt2"><thead><tr><th>세목</th><th class="r">현행 유지</th>' + (two ? '<th class="r">' + esc(P.key === R.best ? '추천안' : '선택한 안') + '</th><th class="r">차이</th>' : '') + '</tr></thead><tbody>';
    L.forEach(function (x) { var a = A[x[0]] || 0, b = B[x[0]] || 0, d = b - a;
      h += '<tr><td>' + esc(x[1]) + '</td><td class="r"' + (two ? '' : ' data-won="' + b + '" data-k="tax.' + esc(x[0]) + '"') + '>' + eok(a) + '</td>' + (two ? '<td class="r" data-won="' + b + '" data-k="tax.' + esc(x[0]) + '">' + eok(b) + '</td><td class="r ' + (d < 0 ? 'dn' : d > 0 ? 'up' : '') + '">' + (d === 0 ? '—' : d < 0 ? '▼' + eok(-d) : '▲' + eok(d)) + '</td>' : '') + '</tr>'; });
    
    var pv = function (p) { return { add: (p.inhIn && +p.inhIn.prior) || 0, cr: (p.inh && +p.inh.giftTaxCredit) || 0 }; }, pa = pv(base), pq = pv(P);
    var subR = function (lab, a, b) { var d = b - a; return '<tr class="sub"><td>' + lab + '</td><td class="r">' + eok(a) + '</td>' + (two ? '<td class="r">' + eok(b) + '</td><td class="r">' + (d === 0 ? '—' : d < 0 ? '−' + eok(-d) : '+' + eok(d)) + '</td>' : '') + '</tr>'; };
    if (pa.add || pq.add) h = h.replace(/(<tr><td>1차 상속세<\/td>.*?<\/tr>)/, function (m0) { return m0 + subR('그중 사전증여 가산액(과세가액에 더함)', pa.add, pq.add) + subR('그중 증여세액공제(산출세액에서 뺌)', pa.cr, pq.cr); });
    var dt = P.total - base.total;
    h += '<tr class="sum"><td>총부담' + (GI ? '(건보료 포함)' : '') + '</td><td class="r">' + eok(base.total) + '</td>' + (two ? '<td class="r" data-won="' + P.total + '" data-k="tax.total">' + eok(P.total) + '</td><td class="r ' + (dt < 0 ? 'dn' : dt > 0 ? 'up' : '') + '">' + (dt === 0 ? '—' : dt < 0 ? '▼' + eok(-dt) : '▲' + eok(dt)) + '</td>' : '') + '</tr></tbody></table></div></div></details>';
    h += '<div class="gx-cap" style="margin-top:14px">계산 근거 — 누르면 과정이 펼쳐져요</div>';
    h += inhSteps(P, two ? 'inhP' : 'inhB', two ? '상속세 계산 과정 — 넘긴 뒤(이 안)' : '상속세 계산 과정');
    if (two) h += inhSteps(base, 'inhB', '상속세 계산 과정 — 현행 유지(안 넘김)');
    h += secondBox(P, two);
    return h + '</div>'; }
  function inhSteps(p, key, title) { if (p && (p.noHeir || (p.heirs && p.heirs.list && !p.heirs.list.length))) return '<div class="ex" data-noheir="1"><b>' + esc(title) + ' —</b> 상속인 없음 · 받을 사람(배우자, 자녀, 부모, 형제자매)을 넣어 주세요</div>';
    var l = (p.lines || []).filter(function (x) { return /^상속세/.test(x.tax) && Array.isArray(x.lens) && x.lens.length; })[0];
    var body; if (!l) body = '<div class="hint">상속재산 없음 → 상속세 없음</div>';
    else { body = '<div class="hint" style="margin-bottom:6px">' + esc(String(l.note || '').replace(/^상속세 전체 [^·]+ 중 받은 몫 [\d.]+% · /, '')) + '</div><table class="st2"><tbody>' + l.lens.map(function (x) { var v = x.rate ? Math.round(x.v * 1000) / 10 + '%' + (x.deduct ? ' (누진공제 ' + eok(x.deduct) + ')' : '') : eok(x.v);
        return '<tr' + (x.big ? ' class="sum"' : '') + '><td>' + esc(String(x.k || '').trim()) + (x.sub ? '<div class="hint">' + esc(x.sub) + '</div>' : '') + '</td><td class="r nw">' + esc(v) + '</td></tr>'; }).join('') + '</tbody></table><div class="hint" style="margin-top:4px">' + esc(l.law || '') + ' · 상속인마다 받은 비율로 나눠 냄(아래 「누가, 언제」 표)</div>'; }
    return '<details class="more" data-open="' + key + '"' + (OPEN[key] ? ' open' : '') + '><summary>' + esc(title) + '<small>과세가액, 배우자상속공제, 일괄공제, 금융재산상속공제, 가업·동거주택 상속공제, 과세표준, 세율, 산출세액</small></summary><div class="mb">' + body + '</div></details>'; }
  
  function nowRun() { var ST = window.ISV && window.ISV._STORY; if (!ST || !ST.run || !ST.norm || !ST.kin) return { err: '엔진에 없음 — 오늘 상속(0년) 계산 길(ISV._STORY.run)' };
    try { var M0 = model(); M0.plus1 = false; M0.plans = []; var M = ST.norm(M0); M._K = ST.kin(M); var r = ST.run(M, { name: '오늘 상속', sents: [] }, [], 0); r.M = M; return r; }
    catch (e) { if (window.console) console.warn(e); return { err: String(e && e.message || e) }; } }
  function nowBasis(a) { var sa = S.assets.filter(function (x) { return x.id === a.id; })[0] || {};
    if (a.kind === 'stock') return sa.sv && sa.sv.on ? '비상장주식 평가액(평가 엔진 · 상증령 §54)' : '적은 시가(주식 평가 칸 비움)';
    if (isRE(a.kind)) return '적은 시가' + (+a.std > 0 ? ' · 공시가격 ' + eok(a.std) + (stdNo(sa) ? '(가정 : ' + stdRateLab(sa) + ')' : '') : '');
    return a.kind === 'cash' ? '적은 금액' : '적은 값'; }
  var NOWINH = null;
  
  var GXC = ['#1F3A68', '#3E68A6', '#7FA3D6', '#BCD0EC', '#4D6280', '#8E9DB6', '#2C4C82', '#A9B8CF', '#DCE6F4'];
  function gxMore(key, sum, body) { return '<details class="gx-more" data-open="' + key + '"' + (OPEN[key] ? ' open' : '') + '><summary>' + esc(sum) + '</summary><div class="mb">' + body + '</div></details>'; }
  function gxPct(v, t) { return t > 0 ? Math.round(v / t * 1000) / 10 : 0; }
  
  function gxS100(items, aria) { var L = items.filter(function (x) { return x.v > 0; }), t = L.reduce(function (s, x) { return s + x.v; }, 0); if (!L.length) return '';
    return '<div class="gx-strip gx-s100" role="img" aria-label="' + esc(aria || '구성비') + '">' + L.map(function (x, i) { return '<i style="width:' + Math.max(0.6, x.v / t * 100).toFixed(2) + '%;background:' + (x.c || GXC[i % GXC.length]) + '" title="' + esc(x.lab + ' ' + (x.txt || eok(x.v))) + '"></i>'; }).join('') + '</div>' +
      '<div class="gx-leg">' + L.map(function (x, i) { return '<span><i style="background:' + (x.c || GXC[i % GXC.length]) + '"></i>' + esc(x.lab) + ' <b' + (x.k ? ' data-won="' + x.v + '" data-k="' + x.k + '"' : '') + '>' + esc(x.txt || eok(x.v)) + '</b>' + (x.txt ? '' : ' <em>' + gxPct(x.v, t) + '%</em>') + '</span>'; }).join('') + '</div>'; }
  
  function gxHB(rows, aria) { var mx = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.v) || 0; }).concat([1]));
    return '<div class="gx-hb" role="img" aria-label="' + esc(aria || '막대') + '">' + rows.map(function (r) { return '<div class="gx-hb-r' + (r.ref ? ' ref' : '') + '"><span class="l">' + esc(r.lab) + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</span><span class="t"><i style="width:' + Math.max(r.v > 0 ? 1.5 : 0, Math.abs(r.v) / mx * 100).toFixed(2) + '%"></i></span><b' + (r.k ? ' data-won="' + r.v + '" data-k="' + r.k + '"' : '') + '>' + eok(r.v) + '</b></div>'; }).join('') + '</div>'; }
  
  function gxBA(rows, labA, labB, compact) {
    if (compact) { var mxc = Math.max.apply(null, rows.map(function (r) { return Math.max(r.a, r.b); }).concat([1]));   
      return '<div class="gx-ba c">' + rows.map(function (r) { var d = r.b - r.a; return '<div class="gx-ba-c"><span class="l">' + esc(r.lab) + '</span><span class="t2"><span class="t"><i style="width:' + Math.max(r.a > 0 ? 1 : 0, r.a / mxc * 100).toFixed(2) + '%" title="' + esc((labA || '전') + ' ' + eok(r.a)) + '"></i></span><span class="t af"><i style="width:' + Math.max(r.b > 0 ? 1 : 0, r.b / mxc * 100).toFixed(2) + '%" title="' + esc((labB || '후') + ' ' + eok(r.b)) + '"></i></span></span><span class="v"><b' + (r.k ? ' data-won="' + r.b + '" data-k="' + r.k + '~bar"' : '') + '>' + eok(r.b) + '</b>' + (d ? '<em class="' + (d > 0 ? 'up' : 'dn') + '">' + dTxt(r.a, r.b) + '</em>' : '<em>—</em>') + '</span></div>'; }).join('') +
        '<div class="gx-leg"><span><i style="background:#BCD0EC"></i>' + esc(labA || '전') + '</span><span><i style="background:#1F3A68"></i>' + esc(labB || '후') + '(금액)</span></div></div>'; }
    return '<div class="gx-ba">' + rows.map(function (r) { var mx = Math.max(1, r.a, r.b), d = r.b - r.a;
      var bar = function (v, seg) { if (!seg) return '<i style="width:' + Math.max(v > 0 ? 1.5 : 0, v / mx * 100).toFixed(2) + '%"></i>'; return seg.map(function (s, i) { return '<i style="width:' + (s.v > 0 ? Math.max(0.8, s.v / mx * 100) : 0).toFixed(2) + '%;background:' + GXC[i % GXC.length] + '" title="' + esc(s.lab + ' ' + eok(s.v)) + '"></i>'; }).join(''); };
      return '<div class="gx-ba-g"><div class="gx-ba-h"><b>' + esc(r.lab) + '</b><span><span' + (r.k ? ' data-won="' + r.b + '" data-k="' + r.k + '~bar"' : '') + '>' + eok(r.b) + '</span>' + (d ? ' <em class="' + ((d > 0) !== !!r.inv ? 'up' : 'dn') + '">(' + dTxt(r.a, r.b) + ')</em>' : ' <em>(변화 없음)</em>') + '</span></div>' +
        '<div class="gx-ba-r"><span class="l">' + esc(labA || '전') + '</span><span class="t">' + bar(r.a, r.segA) + '</span><b>' + eok(r.a) + '</b></div>' +
        '<div class="gx-ba-r af"><span class="l">' + esc(labB || '후') + '</span><span class="t">' + bar(r.b, r.segB) + '</span><b>' + eok(r.b) + '</b></div></div>'; }).join('') +
      (rows.some(function (r) { return r.segA || r.segB; }) ? '<div class="gx-leg">' + (rows.filter(function (r) { return r.segA || r.segB; })[0].segB || rows.filter(function (r) { return r.segA || r.segB; })[0].segA).map(function (s, i) { return '<span><i style="background:' + GXC[i % GXC.length] + '"></i>' + esc(s.lab) + '</span>'; }).join('') + '</div>' : '') + '</div>'; }
  
  function gxWF(lines, kp) { if (!lines || !lines.length) return '<div class="hint">상속재산 없음 → 상속세 없음</div>';
    var T = function (x) { return String(x.k || '').trim(); }, sp = -1, i;
    for (i = 0; i < lines.length; i++) if (/^=\s*과세표준/.test(T(lines[i]))) { sp = i; break; }
    var stage = function (a, b, cap, k2) { var R0 = [], cur = 0, mx = 1, rate = '';   
      for (var j = a; j <= b; j++) { var x = lines[j], t = T(x), v = +x.v || 0;
        if (x.rate) { rate = Math.round(x.v * 1000) / 10 + '%' + (x.deduct ? ', 누진공제 ' + eok(x.deduct) : ''); continue; }
        if (j === a) { cur = v; mx = Math.max(mx, cur); R0.push({ lab: t.replace(/^=\s*/, ''), v: v, x0: 0, x1: v, c: 'tot', j: j, k2: !!k2 }); continue; }
        if (/^=/.test(t)) { R0.push({ lab: t.replace(/^=\s*/, '').replace('납부할 세액', '납부세액') + (/산출세액/.test(t) && rate ? ' (세율 ' + rate + ')' : ''), v: v, x0: 0, x1: v, c: x.big ? 'tot big' : 'tot', j: j }); cur = v; mx = Math.max(mx, v); continue; }
        if (/^[−\-]/.test(t)) { if (!v) continue; var nx = null; for (var q = j + 1; q <= b; q++) if (/^=/.test(T(lines[q]))) { nx = +lines[q].v || 0; break; }
          var to = Math.max(nx != null ? Math.min(cur, nx) : 0, cur - v); R0.push({ lab: t.replace(/^[−\-]\s*/, ''), v: v, x0: to, x1: cur, c: 'dn' + (cur - v < to - 0.5 ? ' cut' : ''), j: j }); cur = to; continue; }
        if (/^\+/.test(t)) { if (!v) continue; R0.push({ lab: t.replace(/^\+\s*/, ''), v: v, x0: cur, x1: cur + v, c: 'up', j: j }); cur += v; mx = Math.max(mx, cur); continue; } }
      return '<div class="gx-wf" role="img" aria-label="' + esc(cap) + '"><div class="gx-wf-c">' + esc(cap) + '</div>' + R0.map(function (r) {
        return '<div class="gx-wf-r ' + r.c + '"><span class="l">' + esc(r.lab) + (/cut/.test(r.c) ? '<small>한도까지만</small>' : '') + '</span><span class="t"><i style="left:' + (r.x0 / mx * 100).toFixed(2) + '%;width:' + Math.max(r.x1 > r.x0 ? 0.8 : 0, (r.x1 - r.x0) / mx * 100).toFixed(2) + '%"></i></span><b data-won="' + r.v + '" data-k="' + kp + r.j + (r.k2 ? '~bar2' : '~bar') + '">' + (/dn/.test(r.c) ? '− ' : r.c === 'up' ? '+ ' : '') + eok(r.v) + '</b></div>'; }).join('') + '</div>'; };
    var last = lines.length - 1; while (last > 0 && !/^=/.test(T(lines[last]))) last--;
    return sp > 0 ? stage(0, sp, '① 상속재산가액 → 과세표준') + stage(sp, last, '② 과세표준 → 납부세액', true) : stage(0, last, '상속세 계산'); }
  
  function gxStepT(lines, kp) { return '<table class="st2"><tbody>' + (lines || []).map(function (x, i) { var v = x.rate ? Math.round(x.v * 1000) / 10 + '%' + (x.deduct ? ' (누진공제 ' + eok(x.deduct) + ')' : '') : eok(x.v);
      return '<tr' + (x.big ? ' class="sum"' : '') + '><td>' + esc(String(x.k || '').trim()) + (x.sub ? '<div class="hint">' + esc(x.sub) + '</div>' : '') + '</td><td class="r nw"' + (x.rate ? '' : ' data-won="' + (+x.v || 0) + '" data-k="' + kp + i + '"') + '>' + esc(v) + '</td></tr>'; }).join('') + '</tbody></table>'; }
  
  function nowGraph() { var L = [{ lab: '오늘', v: NOWINH ? NOWINH.v : 0, e: NOWINH ? NOWINH.e : 0, dN: NOWINH ? NOWINH.dN : S.date, k: 'now.g.0' }].concat(G3N.map(function (n) { var o = g3Get(n); return { lab: n + '년 뒤', v: o && !o.err ? o.inhB : null, e: o && !o.err ? o.estB : null, err: o && o.err, dN: o && o.dN, k: 'now.g.' + n }; }));
    var N = L.length, mx = Math.max.apply(null, L.map(function (x) { return Math.max(x.v || 0, x.e || 0); }).concat([1])), z = L[L.length - 1];
    var X = function (i) { return (i + 0.5) / N * 100; }, Y = function (v) { return 84 - v / mx * 66; };
    var line = function (key, cls) { var segs = [], cur = []; L.forEach(function (x, i) { if (x[key] != null) cur.push(X(i).toFixed(2) + ',' + Y(x[key]).toFixed(2)); else { if (cur.length > 1) segs.push(cur); cur = []; } }); if (cur.length > 1) segs.push(cur);
      return segs.map(function (q) { return '<polyline class="' + cls + '" points="' + q.join(' ') + '" vector-effect="non-scaling-stroke"/>'; }).join(''); };
    var dots = L.map(function (x, i) { if (x.v == null) return ''; var st = function (v) { return ' style="left:' + X(i).toFixed(2) + '%;top:' + Y(v).toFixed(2) + '%"'; };
      return (x.e != null ? '<i class="a"' + st(x.e) + '></i><span' + st(x.e) + '>' + eok(x.e) + '</span>' : '') + '<i class="p"' + st(x.v) + '></i><span class="p" title="' + esc(x.lab + ' (' + (x.dN || '') + ') 상속세 ' + won(x.v)) + '"' + st(x.v) + ' data-won="' + x.v + '" data-k="' + x.k + '">' + eok(x.v) + '</span>'; }).join('');
    var h = '<div class="gx-ln tx" role="img" aria-label="상속 시점별 안 넘길 때 상속재산과 상속세 꺾은선"><div class="gx-ln-p"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + line('e', 'a') + line('v', 'p') + '</svg>' + dots + '</div><div class="gx-vb" style="grid-template-columns:repeat(' + N + ',minmax(0,1fr))">' + L.map(function (x) {
      if (x.v == null) return '<div class="gx-vb-c"><b class="hint">' + (x.err ? '계산 멈춤' : '계산 중…') + '</b><small>' + esc(x.lab) + '</small></div>';
      return '<div class="gx-vb-c"><small>' + esc(x.lab) + '</small>' + (x.e > 0 ? '<em class="up">세금 ' + Math.round(x.v / x.e * 1000) / 10 + '%</em>' : '') + '</div>'; }).join('') + '</div></div><div class="gx-leg"><span><i style="background:#BCD0EC"></i>상속재산</span><span><i style="background:#1F3A68"></i><b>상속세</b></span></div>';
    if (z.v != null && NOWINH) h += '<div class="gx-one">넘기지 않으면 30년 뒤 상속세 <b>' + eok(z.v) + '</b> <em class="' + dCls(NOWINH.v, z.v) + '">(' + dTxt(NOWINH.v, z.v) + ')</em></div>';
    return h + gxMore('nowGa', '가정 자세히', '<div class="hint">가정 : ' + rTxt() + ' · 지금 재산 그대로(넘기지 않음) · 상속개시일 = 기준일 + N년 + 1일 · 값 = 계산 엔진 현행 유지 상속재산가액, 상속세(납부세액) · 세금 % = 상속세 ÷ 상속재산가액(화면에서 나눈 값)</div>'); }
  
  
  function incSum(P) { var o = {}, Y = (P && P.years) || []; Y.forEach(function (y, i) { var B = y.byW || {};
      function g(w) { return o[w] = o[w] || { sal: 0, stx: 0, rent: 0, rtx: 0, fin: 0, itx: 0, nC: 0, y0: null }; }
      Object.keys(B.sal || {}).forEach(function (w) { var z = g(w); z.sal += B.sal[w].gross; z.stx += (B.stx || {})[w] || 0; z.def = z.def || B.sal[w].def; });
      Object.keys(B.rinc || {}).forEach(function (w) { var z = g(w); z.rent += B.rinc[w].gross; z.rtx += (B.rtx || {})[w] || 0; });
      Object.keys(B.fin || {}).forEach(function (w) { var z = g(w); z.fin += B.fin[w].F; z.itx += (B.itx || {})[w] || 0; if (B.fin[w].comb) z.nC++; });
      if (i === 0) Object.keys(o).forEach(function (w) { var z = o[w]; z.y0 = { sal: B.sal && B.sal[w] ? B.sal[w].gross : 0, stx: (B.stx || {})[w] || 0, rent: B.rinc && B.rinc[w] ? B.rinc[w].gross : 0, rtx: (B.rtx || {})[w] || 0, fin: B.fin && B.fin[w] ? B.fin[w].F : 0, itx: (B.itx || {})[w] || 0, comb: !!(B.fin && B.fin[w] && B.fin[w].comb) }; }); });
    return o; }
  function incSec(P, key, B, lab) { if (!P || !P.years || !P.years.length || !P.years[0].byW || !P.years[0].byW.sal) return '';
    var Z = incSum(P), ZB = B ? incSum(B) : null, N = P.years.length, ws = Object.keys(Z).filter(function (w) { var z = Z[w]; return z.sal || z.rent || z.fin; });
    if (!ws.length) return '';
    var T = { rtx: 0, itx: 0, stx: 0 }, TB = { rtx: 0, itx: 0 }; ws.forEach(function (w) { T.rtx += Z[w].rtx; T.itx += Z[w].itx; T.stx += Z[w].stx; }); if (ZB) Object.keys(ZB).forEach(function (w) { TB.rtx += ZB[w].rtx; TB.itx += ZB[w].itx; });
    function dl(a, b) { var d = a - b; return Math.abs(d) < 5e5 ? '' : ' (' + (d < 0 ? '▼' : '▲') + eok(Math.abs(d)) + ')'; }
    var body = '<div class="tw"><table class="tt2"><thead><tr><th>사람</th><th class="r">올해 소득</th><th class="r">올해 세금</th><th class="r">' + N + '년 세금 합</th></tr></thead><tbody>';
    ws.forEach(function (w) { var z = Z[w], y = z.y0 || {}, ln = function (a) { return a.filter(Boolean).map(function (x) { return '<div>' + x + '</div>'; }).join(''); };
      body += '<tr><td>' + esc(nm(w)) + '</td><td class="r nw">' + ln([y.sal ? '급여 ' + eok(y.sal) + (z.def ? '<small class="hint"> 가정</small>' : '') : '', y.rent ? '임대 ' + eok(y.rent) : '', y.fin ? '이자 ' + eok(y.fin) : '']) + '</td>' +
        '<td class="r nw">' + ln([y.stx ? '근로 ' + eok(y.stx) : '', y.rtx ? '임대 <span data-won="' + y.rtx + '" data-k="' + key + '.rtx0.' + esc(w) + '">' + eok(y.rtx) + '</span>' : '', y.itx ? '이자 <span data-won="' + y.itx + '" data-k="' + key + '.itx0.' + esc(w) + '">' + eok(y.itx) + '</span>' + (y.comb ? '<small class="hint"> 종합</small>' : '<small class="hint"> 분리</small>') : '']) + '</td>' +
        '<td class="r nw">' + ln([z.stx ? '근로 ' + eok(z.stx) : '', z.rtx ? '임대 ' + eok(z.rtx) : '', z.itx ? '이자 ' + eok(z.itx) + (z.nC ? '<small class="hint"> 종합 ' + z.nC + '년</small>' : '') : '']) + '</td></tr>'; });
    body += '</tbody></table></div><div class="hint">급여 + 임대(경비율 뺀 소득) + 이자(2천만 넘는 해) = 사람마다 합쳐 종합과세 · 이자 2천만 이하 = 14% 분리 · 지방소득세 10% 포함 · 근로소득세 = 참고(세금 합 밖 · 모든 안 같음), 임대·이자 세금 = 세금 합에 넣음 · 이자 = 그 해 초 현금 × 연 ' + (+S.gOther) + '%</div>';
    body += fundLine(P, key);
    var sub = '임대소득세 ' + eok(T.rtx) + (ZB ? dl(T.rtx, TB.rtx) : '') + ', 이자소득세 ' + eok(T.itx) + (ZB ? dl(T.itx, TB.itx) : '') + ' · ' + N + '년 합';
    return '<div class="sec">' + more(key, lab || '해마다 소득·세금 · 자금출처', sub, body) + '</div>'; }
  
  function fundLine(P, key) { var F = P && P.funds; if (!F) return ''; var dec = S.decedent;
    var ws = Object.keys(F).filter(function (w) { var a = F[w].by; return w === dec || a[a.length - 1] !== a[0]; }).sort(function (a, b) { return (b === dec) - (a === dec) || F[b].by[F[b].by.length - 1] - F[a].by[F[a].by.length - 1]; }).slice(0, 6);
    if (!ws.length) return ''; var n = F[ws[0]].by.length - 1, mx = 1; ws.forEach(function (w) { F[w].by.forEach(function (v) { if (v > mx) mx = v; }); });
    var Wd = 320, Ht = 150, L = 8, Rr = 8, Tp = 10, Bt = 22, C = ['#B4362F', '#1F3A68', '#3E68A6', '#7FA3D6', '#4D6280', '#A9B8CF'];
    function X(i) { return L + (Wd - L - Rr) * (n ? i / n : 0); } function Yv(v) { return Tp + (Ht - Tp - Bt) * (1 - v / mx); }
    var s = '<svg class="fl" viewBox="0 0 ' + Wd + ' ' + Ht + '" role="img" aria-label="사람별 해마다 자금출처">';
    [0, 0.5, 1].forEach(function (q) { s += '<line x1="' + L + '" x2="' + (Wd - Rr) + '" y1="' + Yv(mx * q).toFixed(1) + '" y2="' + Yv(mx * q).toFixed(1) + '" stroke="#E3E8F0" stroke-width="1"/>'; });
    ws.forEach(function (w, j) { var a = F[w].by; s += '<polyline fill="none" stroke="' + C[j] + '" stroke-width="' + (w === dec ? 2.4 : 1.8) + '" points="' + a.map(function (v, i) { return X(i).toFixed(1) + ',' + Yv(v).toFixed(1); }).join(' ') + '"/>'; });
    s += '<text x="' + L + '" y="' + (Ht - 6) + '" font-size="12" fill="#6B7890">지금</text><text x="' + (Wd - Rr) + '" y="' + (Ht - 6) + '" font-size="12" fill="#6B7890" text-anchor="end">' + n + '년 뒤</text><text x="' + (Wd - Rr) + '" y="' + (Tp + 2) + '" font-size="12" fill="#6B7890" text-anchor="end">' + esc(eok(mx)) + '</text></svg>';
    var lg = '<div class="gx-leg">' + ws.map(function (w, j) { var a = F[w].by; return '<span><i style="background:' + C[j] + '"></i>' + esc(nm(w)) + ' ' + eok(a[0]) + ' → <b data-won="' + a[n] + '" data-k="' + key + '.fund.' + esc(w) + '">' + eok(a[n]) + '</b></span>'; }).join('') + '</div>';
    return '<h4 style="margin-top:12px">해마다 자금출처</h4>' + s + lg + '<div class="hint">가진 돈 + 해마다 쌓인 ' + (S.salNet === false ? '급여(세전)' : '세후 급여') + '·임대료·이자 − 그 세금 − 보유세 − 생활비(세후 급여의 ' + liveP() + '% · 가정)</div>'; }
  function nowCard() {
    var Z = NOW, h = '<div class="card gx now" id="cNow"><div class="gx-h"><span class="gx-dot"></span><b>① 지금 모습</b><span class="tag">기준일 ' + esc(S.date) + '</span></div>';
    if (!Z || Z.err) return h + '<div class="ex"><b>계산 없음</b> — ' + esc(Z ? Z.err : '계산 없음') + '</div></div>';
    var M = Z.M, dn = pn(decP()), pv = {}, decSum = 0, inh = Z.inh, inhAmt = inh ? (inh.payable10 != null ? inh.payable10 : inh.payableTax) : 0;
    (Z.parts || []).forEach(function (z) { pv[z.id] = (pv[z.id] || 0) + z.v; decSum += z.v; });
    var acqI = Z.lines.filter(function (l) { return l.id === 'acqI' && !l.ref; }).reduce(function (s, l) { return s + l.amt; }, 0), instI = Z.lines.filter(function (l) { return l.id === 'inhInst' && !l.ref; }).reduce(function (s, l) { return s + l.amt; }, 0);   
    var y0 = R && R.plans[0] && R.plans[0].years ? R.plans[0].years[0] : null, HO = y0 ? y0.byW.hold : {}, holdT = y0 ? y0.hold : 0, HL = (Z.heirs && Z.heirs.list) || [];
    NOWINH = { v: inhAmt, e: Z.estate || 0, dN: Z.dN };
    
    var NOH = !!Z.noHeir || !HL.length;
    if (NOH) h += '<div class="gx-big" data-k="now.total" id="nowNoHeir">—</div><div class="ex"><b>상속인 없음</b> — 받을 사람(배우자, 자녀, 부모, 형제자매)을 넣어 주세요</div>';
    else h += '<div class="gx-big" data-won="' + Z.total + '" data-k="now.total">' + eok(Z.total) + '</div><div class="gx-sub">오늘 상속하면 낼 세금 합 · ' + esc(dn) + '(피상속인)</div>' + (instI > 0 ? '<div class="hint" id="nowInstAsm">가정 : 상속세 10년 연부연납(가산금 포함) · 가산금 <span data-won="' + instI + '" data-k="now.instI">' + eok(instI) + '</span></div>' : '');
    h += '<div class="gx-tot">' + gxS100([{ lab: '상속세', v: inhAmt, k: 'now.inh', c: P3COL['상속세'] }, { lab: '상속 취득세', v: acqI, k: 'now.acqI~bar', c: P3COL['상속 취득세'] }], '오늘 상속 때 세목 구성') + (inhAmt ? '' : '<div class="gx-one">상속세 <b data-won="0" data-k="now.inh">0원</b>' + (acqI ? '' : ' · 상속 취득세 0원') + '</div>') + '</div>';
    var X0 = NOH ? { pay: null, yu: [], sec: null } : xOf(Z, 0); if (X0.sec) h += '<div class="gx-sec2" id="nowSec">' + secTxt(X0, 'now') + ' · 1차 + 2차 합 <b data-won="' + X0.sec.sum12 + '" data-k="now.sum12">' + eok(X0.sec.sum12) + '</b><div class="hint">1차 = 오늘 상속세 ' + eok(X0.sec.tax1) + ' · 2차 상속개시 ' + esc(X0.sec.d2) + ' · 자세히 = ③ 「2차 상속」</div></div>';
    h += xWarn(X0, 'now');
    if (false && !HL.length && inhAmt > 0) h += '<div class="ex"><b>상속인 없음</b> — 세금 낼 사람이 없어 위 세금 합에 상속세 ' + eok(inhAmt) + '이 안 들어감 · 가족관계에 상속인(배우자, 자녀, 부모, 형제자매)을 넣어 주세요</div>';   
    
    var t1 = '<div class="tw"><table class="tt2"><thead><tr><th>재산</th><th class="r">평가액</th><th class="r">' + esc(dn) + ' 몫</th></tr></thead><tbody>';
    M.assets.forEach(function (a) { var db = (+a.debt || 0) + (+a.deposit || 0), ow = (a.owners || []).map(function (o) { return nm(o.who) + ' ' + Math.round(o.pct * 10) / 10 + '%'; }).join(', ');
      t1 += '<tr><td>' + esc(a.name || KN[a.kind]) + '<div class="hint">' + esc(nowBasis(a)) + '</div><div class="hint">명의 ' + esc(ow) + (db > 0 ? ' · 대출·보증금 ' + eok(db) : '') + '</div></td><td class="r" data-won="' + a.value + '" data-k="now.a.' + esc(a.id) + '">' + eok(a.value) + '</td><td class="r" data-won="' + (pv[a.id] || 0) + '" data-k="now.ad.' + esc(a.id) + '">' + (pv[a.id] ? eok(pv[a.id]) : '—') + '</td></tr>'; });
    (Z.parts || []).forEach(function (z) { if (!M.assets.some(function (a) { return a.id === z.id; })) t1 += '<tr><td>' + esc(z.name) + '</td><td class="r">—</td><td class="r" data-won="' + z.v + '" data-k="now.ad.' + esc(z.id) + '">' + eok(z.v) + '</td></tr>'; });
    t1 += '<tr class="sum"><td>합계</td><td class="r" data-won="' + Z.keepN + '" data-k="now.fam">' + eok(Z.keepN) + '<div class="hint">가족 전체</div></td><td class="r">' + eok(decSum) + '<div class="hint">피상속인</div></td></tr></tbody></table></div>';
    t1 += '<div class="hint">' + esc(dn) + ' 몫 빚(대출·보증금) ' + eok(Z.debts) + ' · 평가액 = 계산 엔진에 들어간 값 그대로</div>';
    var AP = []; (Z.parts || []).forEach(function (z) { var e = AP.filter(function (q) { return q.id === z.id; })[0]; if (e) e.v += z.v; else AP.push({ id: z.id, lab: z.name, v: z.v, k: 'now.ad.' + z.id + '~bar' }); });
    var heirTxt = HL.length ? '' : '<div class="hint">상속인 없음</div>';
    var t2 = '<div class="hint">상속개시일 ' + esc(Z.dN) + '(기준일) · 상속인 ' + (HL.length ? HL.map(function (x) { return esc(nm(x.id)) + ' ' + Math.round(x.share * 1000) / 10 + '%'; }).join(', ') : '없음') + '(법정상속분)</div><div class="hint">상속세 = 상속인마다 받은 비율로 나눠 냄(상증법 §3의2) · 사전증여 가산·증여세액공제 = 이미 한 사전증여만</div>';
    var hw = Object.keys(HO).filter(function (w) { return HO[w] > 0; }), t3 = '';
    if (!hw.length) t3 += '<div class="hint">보유세 낼 부동산 없음</div>';
    else { var PR = y0.byW.prop || {}, JB = y0.byW.jbs || {};   
      t3 += '<div class="tw"><table class="tt2"><thead><tr><th>사람</th><th class="r">재산세</th><th class="r">종부세</th><th class="r">합</th></tr></thead><tbody>' + hw.map(function (w) { return '<tr><td>' + esc(nm(w)) + (y0.one && y0.one[w] ? ' <span class="tag g">1세대1주택</span>' : '') + '</td><td class="r" data-won="' + (PR[w] || 0) + '" data-k="now.prop.' + esc(w) + '">' + eok(PR[w] || 0) + '</td><td class="r" data-won="' + (JB[w] || 0) + '" data-k="now.jbs.' + esc(w) + '">' + eok(JB[w] || 0) + '</td><td class="r" data-won="' + HO[w] + '" data-k="now.hold.' + esc(w) + '">' + eok(HO[w]) + '</td></tr>'; }).join('') +
        '<tr class="sum"><td>합계(1년)</td><td class="r" data-won="' + (y0.prop || 0) + '" data-k="now.propT">' + eok(y0.prop || 0) + '</td><td class="r" data-won="' + (y0.jbs || 0) + '" data-k="now.jbsT">' + eok(y0.jbs || 0) + '</td><td class="r">' + eok(holdT) + '</td></tr></tbody></table></div>'; }
    t3 += '<div class="hint">올해 법령, 지금 공시가격 기준 · 재산세 = 도시지역분·지방교육세(건물 소방분) 포함, 종부세 = 농특세 포함 · 사람마다 따로(종부세 = 인별 합산)</div>';
    h += '<div class="gx-steps gx-sum3">';
    h += '<div class="gx-st"><small>상속재산 · ' + esc(dn) + ' 몫</small><b data-won="' + decSum + '" data-k="now.dec">' + eok(decSum) + '</b><div class="hint">가족 전체 ' + eok(Z.keepN) + (Z.debts ? ' · 빚 ' + eok(Z.debts) : '') + '</div>' + gxS100(AP, '재산별 구성비') + gxMore('now1', '재산 평가 표 자세히', t1) + '</div>';
    h += '<div class="gx-st"><small>상속인 · 법정상속분</small><b>' + (HL.length ? HL.length + '명' : '없음') + '</b><div class="hint">상속개시일 ' + esc(Z.dN) + (Z.dN === todayYmd() ? '(오늘)' : '(기준일)') + '</div>' + heirTxt + gxS100(HL.map(function (x) { return { lab: nm(x.id), v: x.share, txt: Math.round(x.share * 1000) / 10 + '%' }; }), '법정상속분') + gxMore('now2', '상속인 자세히', t2) + '</div>';
    h += '<div class="gx-st"><small>해마다 보유세 · 가족 합</small><b data-won="' + holdT + '" data-k="now.hold">' + eok(holdT) + '</b><div class="hint">재산세 + 종부세</div>' + (y0 ? gxS100([{ lab: '재산세', v: y0.prop || 0, k: 'now.propT~bar' }, { lab: '종부세', v: y0.jbs || 0, k: 'now.jbsT~bar' }], '보유세 구성') : '') + gxMore('now3', '사람별 보유세 표 자세히', t3) + '</div>';
    h += '</div>';
    
    h += '<div class="gx-cap">왜 ' + eok(inhAmt) + '인가 — 상속세 계산</div>';
    if (!inh) h += '<div class="hint must">상속재산 없음 → 상속세 없음</div>';
    else h += gxWF(inh.lines, 'now.st.') + gxMore('nowSt', '계산 단계 표 자세히', gxStepT(inh.lines, 'now.st.') + '<div class="tw" style="margin-top:8px"><table class="tt2"><tbody><tr><td>상속세(납부세액)</td><td class="r" data-won="' + inhAmt + '" data-k="now.inh2">' + eok(inhAmt) + '</td></tr>' + (acqI ? '<tr class="sub"><td>상속 취득세(부동산 받은 사람)</td><td class="r" data-won="' + acqI + '" data-k="now.acqI">' + eok(acqI) + '</td></tr>' : '') + (instI ? '<tr class="sub"><td>연부연납 가산금(10년 분납 가정)</td><td class="r" data-won="' + instI + '" data-k="now.instI~t">' + eok(instI) + '</td></tr>' : '') +
      '<tr class="sum"><td>오늘 상속 때 세금 합</td><td class="r" data-won="' + Z.total + '" data-k="now.total~t">' + eok(Z.total) + '</td></tr></tbody></table></div>');   
    
    h += '<div class="gx-cap">상속이 늦어지면 — 안 넘길 때 상속세</div><div id="nowG">' + nowGraph() + '</div>';
    h += incSec(R && R.plans[0], 'nowinc', null, '해마다 소득·세금 · 자금출처');   
    
    var g30 = g3Get(30);
    h += '<div class="gx-band"><span>현행 유지 · 30년 뒤 상속세</span><span class="gx-bb" id="nowB30">' + (g30 && !g30.err ? eok(g30.inhB) : '계산 중…') + '</span><span class="gx-go2"><button type="button" class="gx-go" data-act="gate" data-v="3">③ 절감 플랜 보기</button><button type="button" class="gx-go" data-act="gate" data-v="2" aria-pressed="' + !!(S.g2 && S.g2.open) + '">② 사고팔기 해 보기</button></span></div>';
    return h + '</div>'; }
  
  var G2V = [['buy', '새로 사기(취득)'], ['sell', '팔기(양도)'], ['gift', '증여'], ['burden', '부담부증여'], ['biz', '특례 증여(§30의6)'], ['incorp', '현물출자(법인전환)']];
  var G2V2 = ['buy', 'sell', 'incorp'];   
  var G2K = [['house', '주택'], ['officetel', '오피스텔'], ['bldg', '상가·건물'], ['land', '토지']];
  function g2Ok(v, a) { if (!a || !aOk(a)) return false; if (v === 'sell') return a.kind !== 'cash' && a.kind !== 'listed'; if (v === 'incorp') return isRE(a.kind); if (v === 'burden') return isRE(a.kind) && ((+a.debt || 0) + depOf(a)) > 0; if (v === 'biz') return (a.kind === 'stock' || a.kind === 'corp') && !!(a.bizInh && a.bizInh.gift && +a.bizInh.years > 0); return true; }
  function g2Has(who, a) { return (a.owners || []).some(function (o) { return o.who === who && +o.pct > 0; }); }
  function g2Assets(e) { return S.assets.filter(function (a) { return g2Has(e.who, a) && g2Ok(e.verb, a); }); }
  function g2Ppl() { return S.people.filter(function (q) { return q.rel !== 'corp' && q.alive !== false; }); }
  function g2Fix(e) { if (e.who === 'fam' && !(e.verb === 'buy' && recvShares().length)) e.who = S.decedent; if (e.who !== 'fam' && (!personOf(e.who) || (e.verb !== 'buy' && personOf(e.who).rel === 'corp'))) e.who = S.decedent; var L = g2Assets(e); if (e.verb !== 'buy' && !L.some(function (a) { return a.id === e.asset; })) e.asset = L[0] ? L[0].id : '';
    if (!personOf(e.to) || e.to === e.who) e.to = firstTo(e.who); if (e.pct === '' || e.pct == null || !(+e.pct > 0)) e.pct = 100; e.pct = Math.min(100, +e.pct);
    if (e.verb === 'buy' && +e.value > 0 && +e.debt > +e.value) e.debt = +e.value;   
    return e; }
  function g2New(v) { var e = { id: uid('e'), verb: v, who: S.decedent, asset: '', pct: 100, to: '', kind: 'bldg', value: 10 * EOK, debt: '', adj: false, metro: '', std: '' }; return g2Fix(e); }
  
  function g2Region(k, e, a) { var tri = function (v) { return v === true ? 'y' : v === false ? 'n' : ''; }, h = '', house = a ? a.kind === 'house' : e.kind === 'house';
    if (house) h += '<label>조정대상지역 <select data-g2="' + k + '.' + (a ? 'aAdj' : 'adj') + '" data-t="tri" aria-label="조정대상지역">' + opt([['n', '아니오'], ['y', '예']], (a ? a.adj : e.adj) ? 'y' : 'n') + '</select></label>';
    if (!a || e.verb === 'incorp') h += '<label>대도시(과밀억제권역) <select data-g2="' + k + '.' + (a ? 'aMetro' : 'metro') + '" data-t="tri" aria-label="대도시(과밀억제권역)">' + opt([['', '모름(대도시로 봄)'], ['y', '예'], ['n', '아니오']], tri(a ? a.metro : e.metro)) + '</select></label>';
    return h; }
  
  function g2CashOf(p) { var fo = p ? fundOf(p) : null; return fo && fo.fund != null ? +fo.fund : 0; }
  function g2CashSet(p, v) { if (!p) return; v = Math.max(0, Math.round(+v || 0)); var fo = fundOf(p);
    if (!(fo.par && fundOn() && (p.fund === '' || p.fund == null))) { p.fund = v; return; }
    var d = v - fundCash(p); if (!d) return;
    var mine = S.assets.filter(function (a) { return a.kind === 'cash' && (a.owners || []).length === 1 && a.owners[0].who === p.id; })[0];
    if (mine) { mine.value = Math.max(0, (+mine.value || 0) + d); return; }
    if (d > 0) { S.assets.push({ id: uid('a'), kind: 'cash', name: KN.cash, value: d, owners: [{ who: p.id, pct: 100 }] }); return; }
    S.assets.forEach(function (a) { if (d >= 0 || a.kind !== 'cash') return; var o = (a.owners || []).filter(function (x) { return x.who === p.id; })[0]; if (!o || !(+o.pct > 0)) return;
      var cut = Math.min(Math.round(+a.value * o.pct / 100), -d); a.value = Math.max(0, Math.round(+a.value - cut * 100 / o.pct)); d += cut; }); }
  function g2CashIn(k, e) { if (e.who === 'fam') { var ft = recvShares().reduce(function (t, o) { return t + g2CashOf(personOf(o.who)); }, 0);
      return '<label class="g2cash' + (ft > 0 ? '' : ' g2cash0') + '">현금 <b>' + eok(ft) + '</b>' + (ft > 0 ? '' : '<span class="g2cashT">현금이 비었어요</span>') + '</label><div class="hint" style="flex-basis:100%">지분율 ' + esc(g2FamTxt()) + ' · 현금 = 위 자금출처 칸의 합</div>'; }
    var p = personOf(e.who), c = g2CashOf(p), z = !(c > 0);
    return '<label class="g2cash' + (z ? ' g2cash0' : '') + '">현금 <input type="text" inputmode="decimal" class="w4" data-g2="' + k + '.cash" data-t="eok" value="' + (z ? '' : esc(eokIn(c))) + '" placeholder="0" aria-label="현금">억' + (z ? '<span class="g2cashT">현금이 비었어요</span>' : '') + '</label>'; }
  
  function g2FamTxt() { return recvShares().map(function (o) { return nm(o.who) + ' ' + Math.round(o.pct * 10) / 10 + '%'; }).join(', '); }
  function g2BuyOpts(e) { var L = [[S.decedent, pn(decP())]]; if (recvShares().length) L.push(['fam', '가족 공동(지분율대로)']); S.people.forEach(function (q) { if (q.rel === 'corp') L.push([q.id, pn(q)]); });
    if (e.who !== 'fam' && personOf(e.who) && !L.some(function (z) { return z[0] === e.who; })) L.push([e.who, pn(personOf(e.who))]); return L; }
  function g2Sents(e) { if (!(e.verb === 'buy' && e.who === 'fam')) return [g2Sent(e)];
    return recvShares().map(function (o, k) { var x = Object.assign({}, e, { who: o.who, id: e.id + '_' + k, value: Math.round((+e.value || 0) * o.pct / 100), debt: blankV(e.debt) ? '' : Math.round(+e.debt * o.pct / 100), std: +e.std > 0 ? Math.round(+e.std * o.pct / 100) : '', lend: '' });
      var sn = g2Sent(x); if (sn.buy) sn.buy.grp = 'B_' + e.id; if (sn.buy) sn.buy.name += '(' + nm(o.who) + ' ' + Math.round(o.pct * 10) / 10 + '%)'; return sn; }); }
  function g2No(e) { var Z = G2R, u = Z && Z.ui, k = u && u[e.i] != null ? u[e.i] : e.i, n = u ? u.filter(function (x) { return x === k; }).length : 1, sn = n > 1 && Z.M && Z.M.plans[0] && Z.M.plans[0].sents[e.i]; return '사건 ' + (k + 1) + (sn ? ' ' + nm(sn.from) : ''); }
  function g2Std(e) { var b = { kind: e.kind, value: +e.value || 0, std: e.std }; return +e.std > 0 ? +e.std : stdDef(b); }
  
  function g2BuyUse(e) { var B = G2R && G2R.M && G2R.M._B, L = []; if (!B || e.kind !== 'house' || !HRon()) return '';
    Object.keys(B).forEach(function (id) { var b = B[id]; if (id.indexOf('B_' + e.id) !== 0) return; L.push((e.who === 'fam' ? esc(b.name.replace(/^.*\(/, '').replace(/\)$/, '')) + ' : ' : '') + (b.live ? '거주(임대 없음)' : '임대 · 보증금 ' + eok(b.deposit || 0) + ', 연 임대료 ' + eok(b.rentY || 0)) + (b.liveAuto ? ' · 자동' : '')); });
    return L.length ? '<div class="hint" style="flex-basis:100%">산 집 쓰임 = ' + L.join(' / ') + '</div>' : ''; }
  function ltvPct() { var R = window.ISV && window.ISV.R; return R && R.storyLtv > 0 ? Math.round(R.storyLtv * 100) : 0; }
  function noBuyOf(evs) { var L = (evs || []).map(function (z) { return z.noBuy; }).filter(Boolean); return L.length ? { n: L.length, short: L.reduce(function (t, z) { return t + z.short; }, 0), list: L } : null; }
  function g2Sent(e) { var o = g2Sent0(e); if (e.verb === 'buy' && o.buy && e.metro !== '' && e.metro != null) o.buy.metro = !!e.metro; return o; }
  function g2Sent0(e) { var it = [{ asset: e.asset, pct: +e.pct || 100 }];
    if (e.verb === 'buy') { var bo = { verb: 'buy', from: e.who, items: [], to: [], when: 0, buy: { id: 'B_' + e.id, kind: e.kind, name: '새 ' + (G2K.filter(function (k) { return k[0] === e.kind; })[0] || G2K[2])[1], value: +e.value || 0, debt: +e.debt || 0, adj: e.kind === 'house' && !!e.adj, std: g2Std(e) } };
      
      if ((personOf(e.who) || {}).rel === 'corp' && e.lend !== '') bo.buy.lend = { from: S.decedent, amt: e.lend === 'set' && +e.lendAmt >= 0 && e.lendAmt !== '' ? +e.lendAmt : null };
      else if (fundOn()) bo.buy.loanAuto = true;
      if (e.kind === 'house' && (e.live === 'y' || e.live === 'n')) bo.buy.live = e.live === 'y';   
      return bo; }
    
    if (e.verb === 'sell') return { verb: 'sell', from: e.who, items: it, to: [], when: 0 };
    if (e.verb === 'incorp') return { verb: 'incorp', from: e.who, items: it, to: [{ who: e.to }], when: 0 };
    return { verb: 'give', how: e.verb, from: e.who, items: it, to: [{ who: e.to }], when: 0 }; }
  
  var G2EX = [10, 8, 7, 6, 5, 4, 3, 2.5, 2, 1.5, 1, 0.5];
  function g2ExFit(e) { var ST = window.ISV && window.ISV._STORY; if (!ST || !ST.run || e.verb !== 'buy') return e; g2Fix(e);
    for (var i = 0; i < G2EX.length; i++) { e.value = G2EX[i] * EOK; try { var M0 = model(); M0.plus1 = false; M0.plans = [{ name: '견본', sents: g2Sents(e) }]; var M = ST.norm(M0); M._K = ST.kin(M); var pl = M.plans[0]; if (!pl || !pl.sents.length) continue;
        var r = ST.run(M, pl, pl.sents.map(function (x) { return { m: x.verb }; }), 0, { now: true }); if (!noBuyOf(r.events)) return e; } catch (er) { if (window.console) console.warn(er); e.value = 10 * EOK; return e; } }
    e.value = G2EX[G2EX.length - 1] * EOK; return e; }
  function g2Run() { var ST = window.ISV && window.ISV._STORY; if (!ST || !ST.run || !ST.norm || !ST.kin) return { err: '엔진에 없음 — 사건 직후 계산 길(ISV._STORY.run)' };
    var evs = (S.g2.evs || []).map(g2Fix).filter(function (e) { return e.verb === 'buy' ? +e.value > 0 : !!e.asset; }); if (!evs.length) return { none: true };
    try { var M0 = model(); M0.plus1 = false; var UI2 = [], SN2 = []; evs.forEach(function (e, k) { g2Sents(e).forEach(function (sn) { SN2.push(sn); UI2.push(k); }); }); M0.plans = [{ name: '사고팔기', sents: SN2 }]; var M = ST.norm(M0); M._K = ST.kin(M); var pl = M.plans[0];
      if (!pl || !pl.sents.length) return { none: true };
      var hows = pl.sents.map(function (x) { return x.verb === 'give' ? { m: x.how || 'gift', when: 0 } : x.verb === 'incorp' ? { m: 'incorp', when: 0, mix: { g0: 0, s0: 0, g5: 0, s5: 0 } } : { m: x.verb }; });
      var r = ST.run(M, pl, hows, 0, { now: true }); r.M = M; r.evs = evs; r.ui = UI2; return r; } catch (e) { if (window.console) console.warn(e); return { err: String(e && e.message || e) }; } }
  
  function acqWhy(l) { var r = l && l.raw && l.raw.k === 'acq' && l.raw.r; if (!r) return ''; var st = r.steps || [], g = function (id) { var x = st.filter(function (z) { return z.id === id; })[0]; return x ? x.v : null; };
    var c = g('cnt'), rt = st.filter(function (z) { return z.id === 'rate'; })[0], W = (r.why || []).filter(Boolean);
    return '<div class="hint aw2">' + (c ? '1세대 ' + esc(String(c).replace('주택', '주택째')) + ' · ' : '') + (W.length ? esc(W[W.length - 1]) : '') + (rt ? ' → ' + esc(rt.s || rt.v) : '') + '</div>'; }
  function g2Inh(z) { var i = z && z.inh; return i ? (i.payable10 != null ? i.payable10 : i.payableTax) : 0; }
  function g2AcqI(z) { return (z && z.lines || []).filter(function (l) { return l.id === 'acqI' && !l.ref; }).reduce(function (s2, l) { return s2 + l.amt; }, 0); }
  function g2Dec(z) { return (z && z.parts || []).reduce(function (s2, p) { return s2 + p.v; }, 0); }
  function dTxt(a, b) { var d = b - a; return d === 0 ? '—' : d < 0 ? '▼' + eok(-d) : '▲' + eok(d); }
  function dCls(a, b) { return b < a ? 'dn' : b > a ? 'up' : ''; }
  
  function g2Card() { if (!S.g2 || !S.g2.open) return '';
    var h = '<div class="card gx g2" id="cG2"><div class="gx-h"><span class="gx-dot"></span><b>② 사고팔기</b><span class="tag">지금(기준일 ' + esc(S.date) + ') 하면</span></div>';
    var evs = S.g2.evs || [], notes = [];
    evs.forEach(function (e, k) { g2Fix(e); var L = g2Assets(e), P = g2Ppl();
      h += '<div class="ev2"><div class="eh2"><b>사건 ' + (k + 1) + '</b>' + (e.ex ? '<span class="tag g" data-ex="1">예시 값</span>' : '') + '<button type="button" class="tk q" data-act="g2Rm" data-ev="' + k + '">빼기</button></div>';
      h += '<div class="chips n3 sm">' + G2V.filter(function (v) { return G2V2.indexOf(v[0]) >= 0 || e.verb === v[0]; }).map(function (v) { return ch('g2Verb', v[0], e.verb === v[0], esc(v[1]), ' data-k="' + k + '"'); }).join('') + '</div>';
      var PB = e.verb === 'buy' ? P.concat(S.people.filter(function (q) { return q.rel === 'corp'; })) : P, isCoB = e.verb === 'buy' && (personOf(e.who) || {}).rel === 'corp';
      h += '<div class="row"><label>' + (e.verb === 'buy' ? '사는 사람' : e.verb === 'sell' ? '파는 사람' : '주는 사람') + ' <select data-g2="' + k + '.who" aria-label="누가">' + opt(e.verb === 'buy' ? g2BuyOpts(e) : PB.map(function (q) { return [q.id, pn(q)]; }), e.who) + '</select></label>';
      if (isCoB) h += '<label>부모 무이자 대여 <select data-g2="' + k + '.lend" aria-label="부모 무이자 대여">' + opt([['auto', '대여(한도 자동)'], ['set', '대여(금액 직접)'], ['', '대여 안 함']], e.lend == null ? 'auto' : e.lend) + '</select></label>' + (e.lend === 'set' ? '<label>대여금 <input type="text" inputmode="decimal" class="w4" data-g2="' + k + '.lendAmt" data-t="eok" value="' + esc(eokIn(e.lendAmt)) + '" aria-label="대여금">억</label>' : '');
      if (e.verb === 'buy') h += '<label>무엇을 <select data-g2="' + k + '.kind" aria-label="무엇을">' + opt(G2K, e.kind) + '</select></label><label>값 <input type="text" inputmode="decimal" class="w5" data-g2="' + k + '.value" data-t="eok" value="' + esc(eokIn(e.value)) + '" aria-label="값">억</label><label>대출 <input type="text" inputmode="decimal" class="w4" data-g2="' + k + '.debt" data-t="eok" value="' + esc(eokIn(e.debt)) + '" placeholder="0" aria-label="대출">억</label>' + g2CashIn(k, e) +
        '<label>공시가격 <input type="text" inputmode="decimal" class="w4" data-g2="' + k + '.std" data-t="eok" value="' + esc(eokIn(e.std)) + '" placeholder="' + esc(eokIn(g2Std(Object.assign({}, e, { std: '' })))) + '" aria-label="공시가격">억</label>' + (e.kind === 'house' && HRon() ? '<label>쓰임 <select data-g2="' + k + '.live" aria-label="산 집 쓰임">' + opt([['', '자동'], ['y', '거주'], ['n', '임대']], e.live || '') + '</select></label>' : '') + g2Region(k, e, null) + g2BuyUse(e);
      else { h += '<label>무엇을 ' + (L.length ? '<select data-g2="' + k + '.asset" aria-label="무엇을">' + opt(L.map(function (a) { return [a.id, aLab(a) + ' ' + eok(a.value)]; }), e.asset) + '</select>' : '<span class="tag w">' + (e.verb === 'biz' ? '증여특례 체크한 회사 주식 없음' : e.verb === 'burden' ? '대출·보증금 있는 부동산 없음' : e.verb === 'incorp' ? '부동산 없음' : '가진 재산 없음') + '</span>') + '</label>';
        var ga = astOf(e.asset); if (ga && isRE(ga.kind)) h += g2Region(k, e, ga);
        var gop = ga ? ((ga.owners || []).filter(function (o) { return o.who === e.who; })[0] || {}).pct : null, gwh = gop != null && +gop < 100 && +e.pct > 0 ? Math.round(+gop * +e.pct) / 100 : null;   
        h += '<label>가진 몫의 <input type="number" inputmode="decimal" class="w4" min="1" max="100" data-g2="' + k + '.pct" data-t="num" value="' + esc(e.pct) + '" aria-label="가진 몫의 퍼센트">%' + (gwh != null ? '<span class="hint">(전체의 ' + gwh + '%)</span>' : '') + '</label>';
        if (e.verb !== 'sell' && e.verb !== 'incorp') h += '<label>받는 사람 <select data-g2="' + k + '.to" aria-label="받는 사람">' + opt(P.filter(function (q) { return q.id !== e.who; }).map(function (q) { return [q.id, pn(q)]; }), e.to) + '</select></label>'; }
      h += '</div></div>';
      notes.push('사건 ' + (k + 1) + ' : ' + (e.verb === 'buy' ? '산 값 = 값 전부(대출 뺀 나머지는 현금) · 공시가격 = 시가 × 비율 가정' : e.verb === 'sell' ? '양도가액 = 지금 시가 · 판 돈(대출 뺀 나머지) = 판 사람 현금' : e.verb === 'incorp' ? '부동산을 새 법인에 현물출자(법인 취득세, 양도세 이월과세 · 조특법 §32) · 주식은 낸 사람이 가짐' : e.verb === 'burden' ? '받는 사람이 넘긴 지분만큼 대출·보증금을 떠안음(채무분 = 양도)' : e.verb === 'biz' ? '가업승계 증여특례(조특법 §30의6) · 요건이 안 되면 엔진이 일반 증여로 계산' : '대출·보증금은 주던 사람에게 남음')); });
    h += '<div class="chips n3 sm">' + G2V.filter(function (v) { return G2V2.indexOf(v[0]) >= 0; }).map(function (v) { return '<button class="chip add" type="button" data-act="g2Add" data-v="' + v[0] + '">+ ' + esc(v[1]) + '</button>'; }).join('') + '</div>';
    h += gxMore('g2n', '사건 설명 자세히', '<ul class="ls"><li>사건을 고르면 그 순간 세금, 보유세 전/후, 오늘 상속세 전/후가 나와요 · 여러 개를 쌓으면 위에서부터 차례로</li>' + notes.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '<li>증여·부담부증여·특례 증여 = ③ 절감 플랜</li></ul>');
    var Z = G2R, B = NOW;
    if (!evs.length) return h + '<div class="hint must" style="margin-top:10px;text-align:center">위에서 사건을 하나 골라 주세요</div></div>';
    if (!Z || Z.err) return h + '<div class="ex"><b>계산 없음</b> — ' + esc(Z ? Z.err : '계산 없음') + '</div></div>';
    if (Z.none) return h + '<div class="hint must" style="margin-top:10px">사건에 재산·값을 넣어 주세요</div></div>';
    var EV = Z.events || [], now = EV.reduce(function (s2, e) { return s2 + (e.now || 0); }, 0), b0 = EV[0] && EV[0].before, a0 = EV.length && EV[EV.length - 1].after;
    h += '<div class="gx-res">';
    var NB = noBuyOf(EV); if (NB) h += '<div class="ex" id="g2NoBuy"><b>못 삼</b> — ' + NB.list.map(function (z) { return z.withWho ? esc(nm(z.who) + ' ' + z.name) + ' : 같이 사는 ' + esc(nm(z.withWho)) + '가 대출 한도를 넘어 이 매입 전체를 못 삼' : esc(nm(z.who) + ' ' + z.name) + ' : 대출 한도 ' + ltvPct() + '%를 넘어 못 삼 · 자기 돈 <b data-won="' + z.short + '">' + eok(z.short) + '</b> 부족(매입가 ' + eok(z.value) + ' × ' + ltvPct() + '% = ' + eok(z.lim) + ' < 은행 대출 ' + eok(z.loan) + (z.dep ? ' + 임대보증금 ' + eok(z.dep) : '') + ')'; }).join('<br>') + '<div class="hint">이 매입은 계산에서 뺌(유지와 같음) · 현금을 늘리거나 값을 낮추면 다시 계산</div></div>';
    
    var HB = [], t1 = '<div class="tw"><table class="tt2"><thead><tr><th>사건</th><th>누가</th><th>무슨 세금</th><th class="r">얼마</th></tr></thead><tbody>', any = 0;
    var HBK = {};
    EV.forEach(function (e, j) { (e.lines || []).forEach(function (l) { any++; var kk = 'g2.line.' + j + '.' + l.id;
      var mk = l.id === 'cgt' && !l.ref ? j + '|' + l.who + '|' + String(l.note || '').split(' ')[0] : ''; if (mk && HBK[mk]) { HBK[mk].v += l.amt; HBK[mk].n = (HBK[mk].n || 1) + 1; HBK[mk].lab = l.tax + '(' + HBK[mk].n + '줄 합)'; } else { HB.push(HBK[mk || ('_' + any)] = { lab: l.tax, sub: (EV.length > 1 ? (g2No(e).indexOf(nm(l.who)) >= 0 ? g2No(e) : g2No(e) + ' · ' + nm(l.who)) : nm(l.who)) + (l.ref ? ' · 참고, 합계 밖' : ''), v: l.amt, k: kk + '~bar', ref: !!l.ref }); }
      t1 += '<tr' + (l.ref ? ' class="sub"' : '') + '><td class="nw">' + g2No(e) + '</td><td>' + esc(nm(l.who)) + '</td><td>' + esc(l.tax) + (l.ref ? ' <span class="tag g">참고, 합계 밖</span>' : '') + '<div class="hint">' + esc(l.law || '') + '</div>' + acqWhy(l) + '</td><td class="r" data-won="' + l.amt + '" data-k="' + esc(kk) + '">' + eok(l.amt) + '</td></tr>'; }); });
    if (!any) t1 += '<tr><td colspan="4" class="hint">그 순간 낼 세금 없음</td></tr>';
    t1 += '<tr class="sum"><td colspan="3">그 순간 세금 합</td><td class="r">' + eok(now) + '</td></tr></tbody></table></div>';
    h += '<div class="gx-big" data-won="' + now + '" data-k="g2.now">' + eok(now) + '</div><div class="gx-sub">이번에 낼 세금 합(그 순간 세금)' + (evs.length > 1 ? ' · 사건 ' + evs.length + '개' : '') + '</div>';
    h += HB.length ? gxHB(HB, '그 순간 세금 세목별') : '<div class="hint">그 순간 낼 세금 없음</div>';
    h += gxMore('g2t', '그 순간 세금 표 자세히', t1);
    
    EV.forEach(function (e, j) { var f = e.fund; if (!f) return; var it = [], seg = [];
      if (f.lend) { it.push('부모 무이자 대여 <b data-won="' + f.lend + '" data-k="g2.fund.' + j + '.lend">' + eok(f.lend) + '</b>' + (f.lendAuto ? '(한도 자동 · 주주별 이익 1억 미만 최대 ' + eok(f.lim) + ')' : '')); seg.push({ lab: '부모 무이자 대여', v: f.lend, k: 'g2.fund.' + j + '.lend~bar' }); }
      if (f.own) { var ol = (personOf(f.who) || {}).rel === 'corp' ? '법인 가진 돈' : '가진 돈(자금출처)'; it.push(ol + ' <b>' + eok(f.own) + '</b>'); seg.push({ lab: ol, v: f.own }); }
      if (f.shSum) { it.push('주주 자금출처 <b>' + eok(f.shSum) + '</b>'); seg.push({ lab: '주주 자금출처', v: f.shSum }); }
      if (f.bank) { it.push('은행 대출 <b data-won="' + f.bank + '" data-k="g2.fund.' + j + '.bank">' + eok(f.bank) + '</b>(연 ' + Math.round(f.rate * 1000) / 10 + '% 이자만 · 연 <span data-won="' + f.int + '" data-k="g2.fund.' + j + '.int">' + eok(f.int) + '</span>)'); seg.push({ lab: '은행 대출', v: f.bank, k: 'g2.fund.' + j + '.bank~bar', c: '#8E9DB6' }); }
      h += '<div class="gx-cap">' + (EV.length > 1 ? '' + g2No(e) + ' ' : '') + '살 돈 ' + eok(f.need) + '</div>' + gxS100(seg, '살 돈 구성') + (f.bank ? '<div class="gx-one">은행 대출 연 이자 <b>' + eok(f.int) + '</b> <span class="hint">(세금 아님)</span></div>' : '');
      h += gxMore('g2f' + j, '살 돈 식 자세히', '<div class="fsrc"><b>' + g2No(e) + ' 살 돈 ' + eok(f.need) + '</b>(값 + 취득세 − 넣은 대출·보증금) = ' + it.join(' + ') + '</div>'); });
    
    var ib = g2Inh(B), ia = g2Inh(Z), qb = g2AcqI(B), qa = g2AcqI(Z), eb = B ? B.estate : 0, ea = Z.estate, db = g2Dec(B), da = g2Dec(Z), tb = B ? B.total : 0, ta = Z.total;
    var BA = [], t3 = '';
    if (b0 && a0) { var W0 = {}; [b0, a0].forEach(function (y) { Object.keys(y.hold || {}).forEach(function (w) { if ((y.hold[w] || 0) > 0) W0[w] = 1; }); });
      var ws = famSort(Object.keys(W0)).map(function (z) { return z.x || z; }), sb = b0.sum || {}, sa = a0.sum || {};
      t3 += '<div class="gx-cap">해마다 보유세 — 전 → 후</div>';
      if (!ws.length) t3 += '<div class="hint">보유세 낼 부동산 없음</div>';
      else { t3 += '<div class="tw"><table class="tt2"><thead><tr><th>사람</th><th class="r">재산세</th><th class="r">종부세</th><th class="r">합</th></tr></thead><tbody>';
        ws.forEach(function (w) { var pb = (b0.prop || {})[w] || 0, pa = (a0.prop || {})[w] || 0, jb = (b0.jbs || {})[w] || 0, ja = (a0.jbs || {})[w] || 0, hb = (b0.hold || {})[w] || 0, ha = (a0.hold || {})[w] || 0;
          t3 += '<tr><td>' + esc(nm(w)) + '</td><td class="r">' + eok(pb) + ' → <b data-won="' + pa + '" data-k="g2.prop.' + esc(w) + '">' + eok(pa) + '</b></td><td class="r">' + eok(jb) + ' → <b data-won="' + ja + '" data-k="g2.jbs.' + esc(w) + '">' + eok(ja) + '</b></td><td class="r">' + eok(hb) + ' → <b data-won="' + ha + '" data-k="g2.hold.' + esc(w) + '">' + eok(ha) + '</b><div class="' + dCls(hb, ha) + '">' + dTxt(hb, ha) + '</div></td></tr>'; });
        t3 += '<tr class="sum"><td>합계(1년)</td><td class="r">' + eok(sb.prop || 0) + ' → ' + eok(sa.prop || 0) + '</td><td class="r">' + eok(sb.jbs || 0) + ' → ' + eok(sa.jbs || 0) + '</td><td class="r"><span data-won="' + (sa.hold || 0) + '" data-k="g2.holdT">' + eok(sb.hold || 0) + ' → ' + eok(sa.hold || 0) + '</span><div class="' + dCls(sb.hold || 0, sa.hold || 0) + '">' + dTxt(sb.hold || 0, sa.hold || 0) + '</div></td></tr></tbody></table></div>'; }
      t3 += '<div class="hint">올해 법령 · 사건 뒤 명의대로 사람마다 다시 셈(종부세 = 인별 합산, 1세대1주택 여부도 다시 봄)</div>';
      if (ws.length) BA.push({ lab: '해마다 보유세', a: sb.hold || 0, b: sa.hold || 0, k: 'g2.holdT', segA: [{ lab: '재산세', v: sb.prop || 0 }, { lab: '종부세', v: sb.jbs || 0 }], segB: [{ lab: '재산세', v: sa.prop || 0 }, { lab: '종부세', v: sa.jbs || 0 }] }); }
    BA.push({ lab: '상속재산(채무 뺀 값)', a: Math.max(0, eb - (B ? B.debts || 0 : 0)), b: Math.max(0, ea - (Z.debts || 0)), inv: true }, { lab: '상속세', a: ib, b: ia, k: 'g2.inh' }, { lab: '오늘 상속 시 세금 합', a: tb, b: ta, k: 'g2.total' });
    var row = function (lab, a, b2, k, sub) { return '<tr' + (sub ? ' class="sub"' : '') + '><td>' + lab + '</td><td class="r">' + eok(a) + '</td><td class="r" data-won="' + b2 + '" data-k="g2.' + k + '">' + eok(b2) + '</td><td class="r ' + dCls(a, b2) + '">' + dTxt(a, b2) + '</td></tr>'; };
    t3 += '<div class="gx-cap">사건 직후 오늘 상속하면 — 전 → 후</div><div class="tw"><table class="tt2"><thead><tr><th></th><th class="r">전(1관문)</th><th class="r">후</th><th class="r">차이</th></tr></thead><tbody>';
    t3 += row(esc(pn(decP())) + ' 몫 재산', db, da, 'dec') + (Z.flowN || (B && B.flowN) ? row('그중 현금 흐름(판 돈 +, 낸 세금 −)', B ? B.flowN || 0 : 0, Z.flowN || 0, 'flow', true) : '') + row('상속재산가액(현금 흐름 반영)', eb, ea, 'est') + row('상속세', ib, ia, 'inh') + row('상속 취득세', qb, qa, 'acqI', true);
    t3 += '<tr class="sum"><td>세금 합(그 순간 세금 + 상속 때)</td><td class="r">' + eok(tb) + '</td><td class="r" data-won="' + ta + '" data-k="g2.total">' + eok(ta) + '</td><td class="r ' + dCls(tb, ta) + '">' + dTxt(tb, ta) + '</td></tr></tbody></table></div>';
    t3 += '<div class="hint">상속개시일 = 기준일(사건 같은 날) · 상속인·공제·세율 = 1관문과 같은 엔진 · 사건 세금은 그 사람 현금에서 냄 · 사전증여는 상속인 10년, 그 밖 5년 안이라 상속재산에 더함(상증법 §13①)</div>';
    h += '<div class="gx-cap">사건 전 → 후</div>' + gxBA(BA, '전', '후') + gxMore('g2ba', '보유세 전후 표, 상속 전후 표 자세히', t3);
    var RK = (Z.risks || []).filter(function (x) { return x.lvl === '⚠'; });
    if (RK.length) h += gxMore('g2risk', '챙겨 볼 것 ' + RK.length + '개', '<ul class="ls">' + RK.map(function (x) { return '<li>' + esc(x.t) + (x.law ? ' <span class="hint">(' + esc(x.law) + ')</span>' : '') + '</li>'; }).join('') + '</ul>');
    return h + '</div></div>'; }

  
  var G3N = [5, 10, 20, 30];
  function g3Key(n) { var M = model(); M.years = n; return JSON.stringify(M); }
  function g3Get(n) { var k = g3Key(n); return G3[k] ? G3[k] : null; }
  function g3Calc(n) { var k = g3Key(n); if (G3[k]) return G3[k]; var M = JSON.parse(k), o;
    try { var Rn = window.ISV.calc({ story: M }), bp = Rn.plans.filter(function (p) { return p.key === Rn.best; })[0] || Rn.plans[0], b0 = Rn.plans[0];
      o = { n: n, dN: b0.dN, base: b0.total, best: bp.total, bestName: bp === b0 ? '현행 유지' : bp.name, isBase: bp === b0, how: (bp.sents || []).filter(function (x) { return x.auto || x.whenAuto || x.how === 'incorp'; }).map(function (x) { return sentLab(x) + ' : ' + methodTxt(x, Rn.MN || {}); }), inhB: g2Inh(b0), estB: b0.estate || 0, inhP: g2Inh(bp), add: (bp.inhIn && bp.inhIn.prior) || 0 }; }
    catch (e) { o = { n: n, err: String(e && e.message || e) }; }
    G3[k] = o; return o; }
  function g3Tick() { clearTimeout(G3Q); G3Q = setTimeout(function () { var n = G3N.filter(function (x) { return !g3Get(x); })[0]; if (n != null) g3Calc(n); var el = $('g3T'); if (el) el.innerHTML = g3Table(); var ng = $('nowG'); if (ng) ng.innerHTML = nowGraph(); var nb = $('nowB30'), g30 = g3Get(30); if (nb && g30 && !g30.err) nb.textContent = eok(g30.inhB); if (G3N.some(function (x) { return !g3Get(x); })) g3Tick(); }, 30); }
  
  
  function g3Table() { var mx = 1, N = G3N.length; G3N.forEach(function (n) { var o = g3Get(n); if (o && !o.err) mx = Math.max(mx, o.base, o.best); });
    var X = function (i) { return (i + 0.5) / N * 100; }, Y = function (v) { return 94 - v / mx * 74; };
    var line = function (key) { var segs = [], cur = []; G3N.forEach(function (n, i) { var o = g3Get(n); if (o && !o.err) cur.push(X(i).toFixed(2) + ',' + Y(o[key]).toFixed(2)); else { if (cur.length > 1) segs.push(cur); cur = []; } }); if (cur.length > 1) segs.push(cur);
      return segs.map(function (z) { return '<polyline class="' + (key === 'best' ? 'p' : 'a') + '" points="' + z.join(' ') + '" vector-effect="non-scaling-stroke"/>'; }).join(''); };
    var dots = G3N.map(function (n, i) { var o = g3Get(n); if (!o || o.err) return ''; var st = function (v) { return ' style="left:' + X(i).toFixed(2) + '%;top:' + Y(v).toFixed(2) + '%"'; };
      return '<i class="a"' + st(o.base) + '></i><span' + st(o.base) + '>' + eok(o.base) + '</span><i class="p"' + st(o.best) + '></i>'; }).join('');
    var g = '<div class="gx-ln" role="img" aria-label="상속 시점별 안 넘김과 추천 꺾은선"><div class="gx-ln-p"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + line('base') + line('best') + '</svg>' + dots + '</div><div class="gx-vb">' + G3N.map(function (n) { var o = g3Get(n);
      if (!o || o.err) return '<div class="gx-vb-c"><b class="hint">' + (o ? '멈춤' : '계산 중…') + '</b><small>' + n + '년 뒤</small></div>';
      return '<div class="gx-vb-c" title="' + esc(n + '년 뒤 안 넘김 ' + eok(o.base) + ' · 추천 ' + eok(o.best)) + '"><b data-won="' + o.best + '" data-k="g3.best.' + n + '~bar">' + eok(o.best) + '</b><em class="' + dCls(o.base, o.best) + '">' + dTxt(o.base, o.best) + '</em><small>' + n + '년 뒤</small></div>'; }).join('') + '</div></div><div class="gx-leg"><span><i style="background:#BCD0EC"></i>안 넘김</span><span><i style="background:#1F3A68"></i>추천(금액)</span></div>';
    return g + gxMore('g3t', '시점별 표와 추천 방법 자세히', g3Table0()); }
  function g3Table0() { var h = '<div class="tw"><table class="tt2"><thead><tr><th>상속개시</th><th class="r">안 넘김</th><th class="r">추천(차이)</th></tr></thead><tbody>';
    G3N.forEach(function (n) { var o = g3Get(n);
      if (!o) { h += '<tr><td>' + n + '년 뒤</td><td colspan="2" class="hint">계산 중…</td></tr>'; return; }
      if (o.err) { h += '<tr><td>' + n + '년 뒤</td><td colspan="2"><span class="tag w">계산 멈춤</span> ' + esc(o.err) + '</td></tr>'; return; }
      h += '<tr><td class="nw"><b>' + n + '년 뒤</b><div class="hint">' + esc(o.dN) + '</div></td><td class="r" data-won="' + o.base + '" data-k="g3.base.' + n + '">' + eok(o.base) + '</td><td class="r" data-won="' + o.best + '" data-k="g3.best.' + n + '">' + eok(o.best) + ' <span class="nw ' + dCls(o.base, o.best) + '">(' + dTxt(o.base, o.best) + ')</span><div class="hint">' + esc(o.isBase ? '현행 유지가 가장 적음' : o.bestName) + '</div></td></tr>';
      if (o.how.length && !o.isBase) h += '<tr class="sub"><td colspan="3"><ul class="ls">' + o.how.slice(0, 4).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + (o.how.length > 4 ? '<li>외 ' + (o.how.length - 4) + '건</li>' : '') + '</ul></td></tr>'; });
    return h + '</tbody></table></div>'; }
  function g3Card() { var d = decP(), dec = S.decedent, mine = S.assets.filter(function (a) { return aOk(a) && (a.owners || []).some(function (o) { return o.who === dec; }); }), off = (S.g3 && S.g3.off) || {};
    var h = '<div class="card g3" id="cG3"><h2>③ 상속세 절감 플랜<span class="tag">' + esc(pn(d)) + '(피상속인) 기준</span></h2>';
    if (S.goal === 'give') { h += '<div class="ezs">넘길 재산 <small>누르면 빠짐 · 빠진 재산은 그대로 두고 상속</small></div><div class="chips fl sm">' + mine.map(function (a) { return ch('g3A', a.id, !off[a.id], esc(aLab(a) + ' ' + eok(a.value))); }).join('') + '</div>';
      h += '<div class="hint">받는 사람 = ' + esc(giveLab()) + '</div>' + gxMore('g3m', '방법과 때 자세히', '<div class="hint">방법(증여, 부담부증여, 매매, 저가양도, 현물출자 후 섞기' + (S.assets.some(function (a) { return g2Ok('biz', a); }) ? ', 특례 증여' : '') + ')과 때는 다 돌려 세금 합이 가장 적은 것으로 추천</div>'); }
    else h += '<div class="hint">' + esc(S.goal === 'custom' ? '직접 정한 안 ' + S.plans.length + '개를 비교해요' : S.goal === 'sell' ? '제3자 양도와 비교해요' : '넘기지 않을 때 세금만 봐요') + ' · 넘길 재산을 고르려면 <button type="button" class="tk" data-act="goal2" data-v="give">자녀에게 넘기기로</button></div>';
    h += '<div class="sec"><h4>상속이 언제냐에 따라 — 안 넘김 vs 추천</h4><div id="g3T">' + g3Table() + '</div>' + gxMore('g3r', '읽는 법 자세히', '<div class="hint">시점마다 방법·때를 다시 고름 · 상속개시일 = 기준일 + N년 + 1일 → 지금 한 증여는 상속인 10년, 그 밖 5년 합산(상증법 §13①) 밖 · 특례 증여 주식은 기간 관계없이 더함(조특법 §30의5⑨)' + (R && R.gbrIn ? ' · 세금 합 = 건보료 포함' : '') + '</div>') + '</div>';
    var BP = R.plans.filter(function (p) { return p.key === R.best; })[0] || R.plans[SEL] || null; if (BP && BP !== R.plans[0]) h += incSec(BP, 'g3inc', R.plans[0], '추천 안의 소득·세금 · 자금출처(' + R.N + '년 뒤 상속)');   
    h += '<div class="hint" style="text-align:center">아래 = ' + R.N + '년 뒤 상속 기준 자세한 비교(상속개시 시점은 「자세히」에서 바꿈)</div>';
    if (G3N.some(function (x) { return !g3Get(x); })) g3Tick();
    return h + '</div>'; }
  
  var TAB = 1, P3C = {}, P3Q = null, CQ = null, P3N = [5, 10, 20, 30], P3N6 = [5, 10, 15, 20, 25, 30];   
  
  var P3_2ND_DEFAULT = true, P3TW = false, PT_OPEN = false;   
  function p3TwoPref() { var q = S.p3 || {}; return q.two == null ? P3_2ND_DEFAULT : !!q.two; }
  function p3Has2(aid, rows) { var seen = false, yes = false; P3N6.forEach(function (n) { rows.forEach(function (x) { var o = p3Get(x[0], aid, n); if (!o || !o.x0) return; seen = true; if ((o.x0.sec && o.x0.sec.tax2 > 0) || (o.x && o.x.sec && o.x.sec.tax2 > 0)) yes = true; }); }); return yes ? true : seen ? false : null; }   
  function p3V(o) { return P3TW && o.x && o.x.sec ? o.x.sec.all : o.total; }   
  
  function p3B(o) { return P3TW && o.x0 && o.x0.sec ? o.x0.sec.all : o.base; }   
  function p3KeepO(o) { return { keep: true, base: o.base, total: o.base, byTax: o.bByTax || {}, lines: o.bLines || [], dN: o.bdN || o.dN, inst: o.bInst || null, s: null, MN: o.MN, ents: o.bEnts || [], risks: 0, x: o.x0, x0: o.x0, refs: o.bRefs || 0, fr: null, funds: o.bFunds || null }; }   
  var P3M = [['gift', '증여 → 자녀'], ['burden', '부담부증여 → 자녀'], ['biz', '특례 증여 → 자녀(§30의6)'], ['incorp', '현물출자 → 자녀 (증여·양도 섞기)'], ['incorpC', '현물출자 → 자녀법인 (증여·양도 섞기)'], ['giftC', '증여 → 자녀법인']];
  function corp1() { return S.people.filter(function (p) { return p.rel === 'corp'; })[0] || null; }
  function p3Assets() { var dec = S.decedent; return S.assets.filter(function (a) { return aOk(a) && (a.owners || []).some(function (o) { return o.who === dec && +o.pct > 0; }); }); }
  function p3Ok(m, a) { if (!a) return '재산 없음'; var c = corp1();
    if (m === 'burden' && !(isRE(a.kind) && ((+a.debt || 0) + depOf(a)) > 0)) return '대출·보증금 없음';
    if (m === 'biz' && !g2Ok('biz', a)) return '증여특례 체크한 회사 주식만';
    if ((m === 'incorp' || m === 'incorpC') && !isRE(a.kind)) return '부동산만 현물출자';
    if ((m === 'incorpC' || m === 'giftC') && !c) return '가족법인 없음 — 가족에 「+ 가족법인」';
    if ((m === 'gift' || m === 'burden' || m === 'biz' || m === 'incorp') && !goalTargets().length) return '받을 사람 체크 없음';
    return ''; }
  
  var P3KIND = [['bldg', '상가'], ['stock', '비상장주식'], ['cash', '현금'], ['house', '주택']];
  function p3KindOf(a) { return a.kind === 'bldg' || (a.kind === 'officetel' && !a.homeUse) ? 'bldg' : a.kind === 'stock' ? 'stock' : a.kind === 'cash' ? 'cash' : isHs(a) ? 'house' : ''; }
  function p3DecV(a) { var o = (a.owners || []).filter(function (x) { return x.who === S.decedent; })[0]; return Math.round((+a.value || 0) * (o ? +o.pct || 0 : 0) / 100); }
  function p3OfKind(k) { return p3Assets().filter(function (a) { return p3KindOf(a) === k; }).sort(function (x, y) { return p3DecV(y) - p3DecV(x); })[0] || null; }
  
  function p3FrOn(m) { var q = S.p3 || {}; return (q.fb || 'each') !== 'pct' && (m === 'gift' || m === 'burden' || m === 'biz'); }
  function p3Pct() { var q = S.p3 || {}; return q.fb === 'pct' ? Math.max(1, Math.min(100, Math.round(+q.pct || 100))) : 100; }
  function p3Sent(m, a) { var dec = S.decedent, c = corp1(), T = recvShares().map(function (o) { return { who: o.who, pct: o.pct }; }), it = [{ asset: a.id, pct: p3Pct() }];
    if (m === 'incorp') return { verb: 'incorp', from: dec, items: it, to: T };
    if (m === 'incorpC') return { verb: 'incorp', from: dec, items: it, to: [{ who: c.id, pct: 100 }] };
    if (m === 'giftC') return { verb: 'give', how: 'gift', from: dec, items: it, to: [{ who: c.id, pct: 100 }] };
    var s = { verb: 'give', how: m, from: dec, items: it, to: T }; if (p3FrOn(m)) { s.when = 0; s.fr = { basis: S.p3.fb && S.p3.fb !== 'each' ? S.p3.fb : 'each' }; } return s; }
  function p3Key(m, aid, n) { var M = model(); M.years = n; M.plans = []; return JSON.stringify([M, m, aid, (S.p3 || {}).fb || 'each', p3Pct(), p3FrOn(m) && instOn() ? p3TwoPref() : 0]); }   
  
  function p3Sec2(P, n) { var sc = second(P, n); return sc && sc.ok && sc.cur ? sc.cur.tax2 + inst2(sc.cur.tax2, sc.d2) : 0; }
  function p3Get(m, aid, n) { return P3C[p3Key(m, aid, n)] || null; }
  function p3Calc(m, aid, n) { var k = p3Key(m, aid, n); if (P3C[k]) return P3C[k]; var a = astOf(aid), why = p3Ok(m, a), o;
    if (why) o = { no: why };
    else try { var M = model(); M.years = n; M.plans = [{ name: (P3M.filter(function (x) { return x[0] === m; })[0] || [m, m])[1], sents: [p3Sent(m, a)] }]; var IR = window.ISV.R, keep2 = IR.storyRound2; IR.storyRound2 = p3FrOn(m) && p3TwoPref() ? p3Sec2 : null; var Rn; try { Rn = window.ISV.calc({ story: M }); } finally { IR.storyRound2 = keep2; } var b0 = Rn.plans[0], p1 = Rn.plans[1];
      if (!p1 || !p1.sents.length) { o = p1 && p1.fundR && p1.fundR.ok ? { no: p1.fundR.rounds.some(function (d) { return d.net && d.net.cut === 'none'; }) ? '넘기면 더 내는 ' + (p1.fundR.rounds.some(function (d) { return d.net && d.net.burden; }) ? '증여세·취득세·양도세' : '증여세·취득세') + '가 줄어드는 상속세보다 커서 넘길 몫 0%' : '받는 사람 가진 돈으로 증여세·취득세를 낼 수 없어 넘길 몫 0%', fr: p1.fundR } : { no: '엔진이 문장을 뺌(지분·받는 사람 확인)' };
        
        if (b0) Object.assign(o, { base: b0.total, MN: Rn.MN, dN: b0.dN, x0: xOf(b0, n), bByTax: b0.byTax, bLines: (b0.lines || []).filter(function (l) { return !l.ref; }).map(function (l) { return { id: l.id, who: l.who, t: l.t, tax: l.tax, amt: l.amt }; }), bdN: b0.dN, bInst: b0.inst || null, bEnts: (b0.ents || []).map(function (z) { return { id: z.id, name: z.name }; }), bRefs: (b0.lines || []).filter(function (l) { return l.ref && l.id === 'loanInt'; }).reduce(function (s2, l) { return s2 + l.amt; }, 0), bFunds: b0.funds || null }); }
      else o = { base: b0.total, total: p1.total, byTax: p1.byTax, lines: p1.lines.filter(function (l) { return !l.ref; }).map(function (l) { return { id: l.id, who: l.who, t: l.t, tax: l.tax, amt: l.amt }; }), dN: p1.dN, inst: p1.inst || null, s: p1.sents[0], MN: Rn.MN, ents: (p1.ents || []).map(function (z) { return { id: z.id, name: z.name }; }), risks: p1.risks.length, x: xOf(p1, n), x0: xOf(b0, n), refs: p1.lines.filter(function (l) { return l.ref && l.id === 'loanInt'; }).reduce(function (s2, l) { return s2 + l.amt; }, 0), fr: p1.fundR || null, funds: p1.funds || null, bByTax: b0.byTax, bLines: (b0.lines || []).filter(function (l) { return !l.ref; }).map(function (l) { return { id: l.id, who: l.who, t: l.t, tax: l.tax, amt: l.amt }; }), bdN: b0.dN, bInst: b0.inst || null, bEnts: (b0.ents || []).map(function (z) { return { id: z.id, name: z.name }; }), bRefs: (b0.lines || []).filter(function (l) { return l.ref && l.id === 'loanInt'; }).reduce(function (s2, l) { return s2 + l.amt; }, 0), bFunds: b0.funds || null }; }    catch (er) { o = { err: String(er && er.message || er) }; }
    P3C[k] = o; return o; }
  function p3Sel() { S.p3 = S.p3 || {}; var q = S.p3, has = function (k) { return !!p3OfKind(k); };
    if (!q.kind || !has(q.kind)) { var f = P3KIND.filter(function (x) { return has(x[0]); })[0]; q.kind = f ? f[0] : ''; }
    var a = q.kind ? p3OfKind(q.kind) : null; q.asset = a ? a.id : ''; if (!q.n) q.n = 10; if (!q.how) q.how = ''; if (q.mode !== 'opt' && q.mode !== 'cust') q.mode = q.how ? 'cust' : 'opt'; if (q.tab !== 'opt' && q.tab !== 'cust') q.tab = '';
    if (!q.fb || (q.fb !== 'each' && q.fb !== 'pct' && !recvShares().some(function (o) { return o.who === q.fb; }))) q.fb = 'each'; if (!(+q.pct > 0)) q.pct = 100; return q; }
  function p3Rows(aid) { var a = astOf(aid); return P3M.filter(function (x) { return x[0] !== 'biz' || g2Ok('biz', a); }); }
  function p3Tick() { clearTimeout(P3Q); P3Q = setTimeout(function () { if (TAB !== 3 && TAB !== 2) return; var q = p3Sel(), todo = null;
      if (TAB === 3 && q.asset) { [q.n].concat(P3N6).some(function (n) { return p3Rows(q.asset).some(function (x) { if (!p3Get(x[0], q.asset, n)) { todo = [x[0], q.asset, n]; return true; } return false; }); }); }
      if (!todo && TAB === 2) todo = b2Todo();
      if (!todo) return; if (todo.b2) b2Calc(todo.b2, todo.n); else p3Calc(todo[0], todo[1], todo[2]);
      var el = $(TAB === 3 ? 'cP3' : 'cB2'); if (el) { var w = document.createElement('div'); w.innerHTML = TAB === 3 ? p3Card() : b2Card(); var nw = w.firstChild; if (nw) { el.parentNode.replaceChild(nw, el); fillAuto(); } }
      p3Tick(); }, 20); }
  function famOrder() { return ['상속세', '상속 취득세', '연부연납 가산금', '증여세', '법인세', '양도세', '취득세', '등록면허세', '보유세', '임대소득세', '이자소득세', '건강보험료']; }
  var P3COL = { '상속세': '#1F3A68', '상속 취득세': '#8E9DB6', '연부연납 가산금': '#5F7FAE', '증여세': '#3E68A6', '법인세': '#2A5C8A', '양도세': '#7FA3D6', '취득세': '#4D6280', '등록면허세': '#A9B8CF', '보유세': '#BCD0EC', '임대소득세': '#9CC3E4', '이자소득세': '#C7DCEF', '건강보험료': '#DCE4F0' };   
  function p3Fam(byTax) { var o = {}; Object.keys(byTax || {}).forEach(function (k) { var f = fam2(k); f = /^상속 취득세/.test(f) ? '상속 취득세' : /^상속/.test(f) ? '상속세' : /^증여/.test(f) ? '증여세' : /^법인/.test(f) ? '법인세' : /^양도/.test(f) ? '양도세' : /^취득/.test(f) ? '취득세' : /^등록/.test(f) ? '등록면허세' : /^보유/.test(f) ? '보유세' : /임대소득/.test(f) ? '임대소득세' : /^이자소득/.test(f) ? '이자소득세' : /^건강/.test(f) ? '건강보험료' : f; o[f] = (o[f] || 0) + (byTax[k] || 0); }); return o; }
  function p3Strip(byTax, tot, k) { var F = p3Fam(byTax), ks = famOrder().filter(function (f) { return F[f] > 0; }).concat(Object.keys(F).filter(function (f) { return F[f] > 0 && famOrder().indexOf(f) < 0; }));
    var h = '<div class="gx-strip" role="img" aria-label="세목별 구성">' + ks.map(function (f) { return '<i style="width:' + Math.max(0.6, F[f] / Math.max(1, tot) * 100).toFixed(2) + '%;background:' + (P3COL[f] || '#9AA9C2') + '" title="' + esc(f + ' ' + eok(F[f])) + '"></i>'; }).join('') + '</div>';
    return h + '<div class="gx-leg">' + ks.map(function (f) { return '<span><i style="background:' + (P3COL[f] || '#9AA9C2') + '"></i>' + esc(f) + ' <b data-won="' + F[f] + '" data-k="' + k + '.' + esc(f) + '">' + eok(F[f]) + '</b></span>'; }).join('') + '</div>'; }
  function p3Sched(o, n) { var P = p3Who(o, n), W = P.W, rows = P.rows.filter(function (w) { return w !== P.IN; }), IN = P.IN;   
    var W2 = {}; rows.forEach(function (w) { W2[w] = W[w]; }); (o.lines || []).forEach(function (l) { if (!(l.amt > 0) || l.t !== 'N') return; var cat = p3Cat(l.tax); if (cat !== '상속세' && cat !== '상속 취득세') return; var r = W2['@' + l.who] = W2['@' + l.who] || {}, z = r.N = r.N || { amt: 0, tx: {} }; z.amt += l.amt; z.tx[cat] = 1; });
    var ord = rows.concat(famSort(Object.keys(W2).filter(function (w) { return w.charAt(0) === '@'; }).map(function (w) { return w.slice(1); })).map(function (z) { return '@' + (z.x || z); }));
    var cols = {}; ord.forEach(function (w) { Object.keys(W2[w]).forEach(function (c) { cols[c] = 1; }); }); var C = Object.keys(cols).sort(function (a, b) { function v(x) { return x === 'N' ? 9999 : +x; } return v(a) - v(b); });
    var y0 = +S.date.slice(0, 4), mx = 1; ord.forEach(function (w) { C.forEach(function (c) { if (W2[w][c]) mx = Math.max(mx, W2[w][c].amt); }); });
    var h = '<div class="tw"><table class="gx-sch"><thead><tr><th>누가</th>' + C.map(function (c) { return '<th class="r">' + (c === 'N' ? '상속개시' : (y0 + +c) + '년' + (+c === 0 ? '(지금)' : '(' + c + '년 뒤)')) + '</th>'; }).join('') + '</tr></thead><tbody>';
    ord.forEach(function (w) { var id = w.charAt(0) === '@' ? w.slice(1) : w, nmW = (P.ent(id) || { name: nm(id) }).name + (w.charAt(0) === '@' ? ' · 상속' : ''); h += '<tr><td class="nw"><b>' + esc(nmW) + '</b></td>' + C.map(function (c) { var z = W2[w][c]; return '<td class="r">' + (z ? '<span class="gx-sb"><i style="width:' + Math.max(4, z.amt / mx * 100).toFixed(1) + '%"></i></span><b data-won="' + z.amt + '" data-k="p3.sch.' + esc(id) + '.' + c + '">' + eok(z.amt) + '</b><div class="hint">' + esc(Object.keys(z.tx).join('·')) + '</div>' : '') + '</td>'; }).join('') + '</tr>'; });
    return h + '</tbody></table></div>'; }
  
  function p3Ppl(o, n, kp) { kp = kp || 'p3.ppl.'; var W = {}; (o.lines || []).forEach(function (l) { if (!(l.amt > 0)) return; var w = W[l.who] = W[l.who] || {}; var key = l.t === 'y' ? 'y' : l.t === 'N' ? 'N' : +l.t; w[key] = (w[key] || 0) + l.amt; });
    var cols = {}; Object.keys(W).forEach(function (w) { Object.keys(W[w]).forEach(function (c) { cols[c] = 1; }); }); var C = Object.keys(cols).sort(function (a, b) { function v(x) { return x === 'y' ? 9998 : x === 'N' ? 9999 : +x; } return v(a) - v(b); });
    var y0 = +S.date.slice(0, 4), tot = {}, mx = 1, lab = function (c) { return c === 'y' ? '해마다(' + n + '년 합)' : c === 'N' ? '상속개시' : (y0 + +c) + '년' + (+c === 0 ? '(지금)' : ''); };
    Object.keys(W).forEach(function (w) { tot[w] = C.reduce(function (s2, c) { return s2 + (W[w][c] || 0); }, 0); mx = Math.max(mx, tot[w]); });
    var h = '<div class="gx-ppl" role="img" aria-label="사람별 낼 세금">' + famSort(Object.keys(W)).map(function (z) { return z.x || z; }).map(function (w) { return '<div class="gx-ppl-r"><span class="l"><b>' + esc(((o.ents || []).filter(function (z) { return z.id === w; })[0] || { name: nm(w) }).name) + '</b></span><span class="t">' + C.map(function (c, i) { var v = W[w][c] || 0; return v ? '<i style="width:' + Math.max(0.8, v / mx * 100).toFixed(2) + '%;background:' + GXC[i % GXC.length] + '" title="' + esc(lab(c) + ' ' + eok(v)) + '"></i>' : ''; }).join('') + '</span><b data-won="' + tot[w] + '" data-k="' + kp + esc(w) + '">' + eok(tot[w]) + '</b></div>'; }).join('') + '</div>';
    return h + '<div class="gx-leg">' + C.map(function (c, i) { return '<span><i style="background:' + GXC[i % GXC.length] + '"></i>' + esc(lab(c)) + '</span>'; }).join('') + '</div>'; }
  function p3Cmp(aid, rows, curM) { var base = {}, mins = {};
    P3N6.forEach(function (n) { var b = null; rows.forEach(function (x) { var o = p3Get(x[0], aid, n); if (o && !o.err && o.base != null) { if (b === null) base[n] = p3B(o); if (!o.no && (mins[n] == null || p3V(o) < mins[n])) mins[n] = p3V(o); b = 1; } }); });
    var mxD = 1; rows.forEach(function (x) { P3N6.forEach(function (n) { var o = p3Get(x[0], aid, n); if (o && o.total != null) mxD = Math.max(mxD, Math.abs(p3V(o) - p3B(o))); }); });
    var am = P3N6.map(function (n) { var b = null; rows.forEach(function (x) { var o = p3Get(x[0], aid, n); if (o && o.total != null && (!b || p3V(o) < p3V(b.o))) b = { m: x[0], o: o }; }); return b; }), one = am.every(function (b) { return b && b.m === am[0].m; }) ? am[0] : null;   
    var h = (one ? '<div class="gx-one2">상속개시 시점 무관 최소 세부담 방법 · <b>' + esc((P3M.filter(function (x) { return x[0] === one.m; })[0] || [0, one.m])[1]) + '</b></div>' : '') + '<div class="tw"><table class="gx-cmp"><thead><tr><th>방법 · 현상유지 대비</th>' + P3N6.map(function (n) { return '<th class="r' + (n === S.p3.n ? ' on' : '') + '">' + n + '년 뒤</th>'; }).join('') + '</tr></thead><tbody>';
    h += '<tr class="b0"><td>현상유지 ' + (P3TW ? '2차 포함 합' : '세액 합계') + '</td>' + P3N6.map(function (n) { return '<td class="r' + (n === S.p3.n ? ' on' : '') + '">' + (base[n] != null ? '<span data-won="' + base[n] + '" data-k="p3.base.' + n + '">' + eok(base[n]) + '</span>' : '<span class="hint">' + (rows.every(function (x) { return !!p3Get(x[0], aid, n); }) ? '—' : '계산 중…') + '</span>') + '</td>'; }).join('') + '</tr>';
    rows.forEach(function (x) { h += '<tr' + (x[0] === curM ? ' class="cur"' : '') + '><td>' + esc(x[1]) + '</td>' + P3N6.map(function (n) { var o = p3Get(x[0], aid, n), on = n === S.p3.n ? ' on' : '';
        if (!o) return '<td class="r' + on + '"><span class="hint">계산 중…</span></td>'; if (o.no) return '<td class="r' + on + '"><span class="hint">—</span></td>'; if (o.err) return '<td class="r' + on + '"><span class="tag w">멈춤</span></td>';
        var d = p3V(o) - p3B(o), best = mins[n] === p3V(o) && d < 0;
        return '<td class="r' + on + (best ? ' best' : '') + '"><span class="gx-mb"><i class="' + (d > 0 ? 'up' : 'dn') + '" style="width:' + Math.max(3, Math.abs(d) / mxD * 100).toFixed(1) + '%"></i></span><span class="' + (d > 0 ? 'up' : 'dn') + '" data-won="' + d + '" data-k="p3.d.' + x[0] + '.' + n + '">' + (d > 0 ? '+ ' : d < 0 ? '− ' : '') + eok(Math.abs(d)) + '</span></td>'; }).join('') + '</tr>'; });
    return h + '</tbody></table></div>' + gxMore('p3why', '근거와 읽는 법 자세히', '<ul class="ls"><li>기준 = ' + (P3TW ? '2차 포함 합(배우자 사망 때 2차 상속세까지)' : '세액 합계(이번 상속까지)') + ' — 맨 위 「2차 상속 포함」 단추</li><li>테두리 = 시점별 최소 · 빨강 = 현상유지보다 늘어남 · 「—」 = 이 재산에 못 씀(' + esc(rows.map(function (x) { var w = p3Ok(x[0], astOf(aid)); return w ? x[1] + ' : ' + w : ''; }).filter(Boolean).join(', ') || '없음') + ')</li><li>상속개시 ' + S.p3.n + '년 뒤 · 지금 증여 = 상속인 10년, 그 밖 5년 지나면 합산 제외(상증법 §13①)</li><li>때·비율 = 자동(5년 간격)</li></ul>'); }
  
  function p3Cat(tax) { var F = {}; F[tax] = 1; return Object.keys(p3Fam(F))[0]; }
  function p3Who(o, n) { var IN = '@inh', W = {}, dec = S.decedent, ent = function (w) { return (o.ents || []).filter(function (z) { return z.id === w; })[0]; };
    (o.lines || []).forEach(function (l) { if (!(l.amt > 0) || l.t === 'y' || l.id === 'inhInst' || l.id === 'giftInst') return; var cat = p3Cat(l.tax), inh = l.t === 'N' && (cat === '상속세' || cat === '상속 취득세'), w = inh ? IN : l.who, c = l.t === 'N' ? 'N' : +l.t;
      var r = W[w] = W[w] || {}, z = r[c] = r[c] || { amt: 0, tx: {} }; z.amt += l.amt; z.tx[cat] = 1; });
    var all = famSort(Object.keys(W).filter(function (w) { return w !== IN; })).map(function (z) { return z.x || z; }), isCo = function (w) { var p = personOf(w); return !!ent(w) || !!(p && p.rel === 'corp'); }, rows = (W[IN] ? [IN] : []).concat(all.filter(isCo), all.filter(function (w) { return w !== dec && !isCo(w); }), all.filter(function (w) { return w === dec; }));
    return { W: W, rows: rows, IN: IN, ent: ent }; }
  function p3Gantt(o, n) { var y0 = +S.date.slice(0, 4), yD = o.dN ? +String(o.dN).slice(0, 4) : y0 + n, fr = o.fr && o.fr.ok ? o.fr : null, P = p3Who(o, n), W = P.W, IN = P.IN, rows = P.rows, dec = S.decedent, FU = o.funds || {};
    if (!rows.length) return '<div class="p3-keep p3g-no">' + (o.keep ? '넘기지 않으면 상속 때 낼 상속세가 없어요' : '이 방법은 이전 때 낼 세금이 없어요') + '(해마다 내는 세금만 — 아래 세목별 구성)</div>';
    var yOf = function (c) { return c === 'N' ? yD : y0 + c; }, rdOf = {}, ev = {}, mp = 1; ev[y0] = 1; ev[yD] = 1;
    if (fr) fr.rounds.forEach(function (rd) { rdOf[y0 + rd.t] = rd; ev[y0 + rd.t] = 1; });
    var BY = {}; rows.forEach(function (w) { var b = BY[w] = {}; Object.keys(W[w]).forEach(function (c) { var cc = c === 'N' ? 'N' : +c, y = yOf(cc), z = W[w][c], e = b[y] = b[y] || { amt: 0, tx: {}, cs: [] }; e.amt += z.amt; Object.keys(z.tx).forEach(function (k) { e.tx[k] = 1; }); e.cs.push(cc); ev[y] = 1; }); });
    
    var IST = o.inst || {}, II = IST.inh, GST = 0, INS = false, YH = {}, nR = fr ? fr.rounds.filter(function (rd) { return rd.of > 0; }).length : 0;
    (IST.gift || []).forEach(function (g) { if (!BY[g.who]) return; var yg = y0 + g.t, e = BY[g.who][yg], yh = YH[g.who] = YH[g.who] || {}, rk = rdOf[yg] && nR > 1 ? rdOf[yg].k + '차 ' : '', pb = 0;
      (g.sch || []).forEach(function (z, i) { var yy = yg + z.o, bal = z.av - z.pay, nw = Math.max(0, Math.max(0, -bal) - Math.max(0, -pb)); pb = bal; yh[yy] = { have: Math.max(0, z.av), short: Math.round(nw), bad: nw > 0.5 }; });   
      if (!g.ins || !e) return; e.amt = e.amt - g.tx + g.up;
      Object.keys(g.ins).map(Number).sort(function (u, v) { return u - v; }).forEach(function (o2, i) { var yy = yg + o2, f = BY[g.who][yy] = BY[g.who][yy] || { amt: 0, tx: {}, cs: [] }; f.amt += g.ins[o2]; (f.il = f.il || []).push(rk + (i + 1) + '/' + g.nof); f.cs.push('i' + g.t + '_' + o2); ev[yy] = 1; INS = true; });
      if (g.st > 0.5) GST += g.st; });
    if (BY[IN] && (II || GST > 0.5)) { var eD = BY[IN][yD]; if (eD) { var yF = II ? +String(II.date).slice(0, 4) : yD, base0 = eD.amt; delete BY[IN][yD]; var eF = BY[IN][yF] = { amt: base0 - (II ? II.tax - II.first : 0) + GST, tx: eD.tx, cs: eD.cs.slice(), gst: GST, first: 1 }; ev[yF] = 1;
        if (II) { var byY = {}; II.rows.forEach(function (x) { var yy = +String(x.due).slice(0, 4); byY[yy] = (byY[yy] || 0) + x.pay; }); var ks = Object.keys(byY).map(Number).sort(function (u, v) { return u - v; });
          ks.forEach(function (yy, i) { var f = BY[IN][yy] = BY[IN][yy] || { amt: 0, tx: {}, cs: [] }; f.amt += byY[yy]; (f.il = f.il || []).push((i + 1) + '/' + ks.length); f.cs.push('ii' + (i + 1)); ev[yy] = 1; }); INS = true; } } }
    var mI = 1; rows.forEach(function (w) { Object.keys(BY[w]).forEach(function (y) { if (w === IN) mI = Math.max(mI, BY[w][y].amt); else mp = Math.max(mp, BY[w][y].amt); }); });
    
    var haveOf = function (w, y) { if (YH[w] && YH[w][y]) return YH[w][y]; var rd = rdOf[y]; if (rd) { var b = rd.by.filter(function (x) { return x.who === w; })[0]; if (b) return { have: b.have, short: b.short || 0 }; } var f = FU[w]; if (f && f.by) { var t = Math.max(0, Math.min(f.by.length - 1, y - y0)); return { have: f.by[t], short: 0 }; } return null; };
    var isRcv = function (w) { return w !== IN && w !== dec && !P.ent(w); };
    
    var GRY = {}, aw0 = 0; try { var rs0 = document.querySelector('.pt-w') || document.getElementById('cP3') || document.getElementById('res'); aw0 = rs0 && rs0.clientWidth ? rs0.clientWidth : 0; } catch (e1) {} if (!(aw0 > 200)) aw0 = Math.min(window.innerWidth || 400, 1200) - 40;
    if (aw0 < 700 && BY[IN]) { var iy = Object.keys(BY[IN]).map(Number).filter(function (y) { return BY[IN][y].il && !Object.keys(BY[IN][y].tx).length; }).sort(function (u, v) { return u - v; });
      iy.forEach(function (y) { if (!rows.some(function (w) { return w !== IN && BY[w][y]; }) && y !== yD && !rdOf[y]) GRY[y] = 1; }); }
    
    var GRN = Object.keys(GRY).length, GRB = GRN > 1 ? '<div class="pt-tg"><button type="button" class="gx-pc" data-act="ptOpen" aria-pressed="' + PT_OPEN + '">' + (PT_OPEN ? '상속세 분납 칸 묶기' : '상속세 분납 ' + GRN + '칸 펼치기') + '</button></div>' : '';
    if (GRN > 1 && PT_OPEN) GRY = {}; else Object.keys(GRY).forEach(function (y) { delete ev[y]; });
    var Y = Object.keys(ev).map(Number).sort(function (a, b) { return a - b; }), C = [];
    var YE = Math.max.apply(null, [Y[Y.length - 1]].concat(Object.keys(GRY).map(Number)));   
    for (var y = Y[0]; y <= YE; y++) { if (ev[y]) { C.push({ y: y }); continue; } var z2 = y; while (z2 <= YE && !ev[z2]) z2++; var gr = true; for (var k3 = y; k3 < z2; k3++) if (!GRY[k3]) gr = false; if (gr && z2 - y > 1) C.push({ gap: true, grp: true, a: y, b: z2 - 1 }); else if (z2 - y > 3) C.push({ gap: true, a: y, b: z2 - 1 }); else for (var k2 = y; k2 < z2; k2++) C.push({ y: k2 }); y = z2 - 1; }
    
    var fN = 15, fA = 14, fS = 12, tw = function (t, fs) { var w = 0; String(t).split('').forEach(function (ch) { w += /[가-힣]/.test(ch) ? 1 : /[0-9A-Za-z%/]/.test(ch) ? 0.6 : /[.,·\s()]/.test(ch) ? 0.32 : 0.72; }); return w * fs; };
    var nmOf = function (w) { return w === IN ? '상속세' : (P.ent(w) || { name: nm(w) }).name; };
    var subOf = function (w) { if (w === IN) { var t0 = 0; Object.keys(W[IN]).forEach(function (c) { t0 += W[IN][c].amt; }); return ['상속인 연대납부', eok(t0) + (II ? ' + 가산금' : '') + (GST > 0.5 ? ' + 남은 증여세' : '')]; } if (P.ent(w)) return ['자녀법인 납부분', '']; if (w === dec) return ['증여자', '양도인 · 양도세'];
      var f = FU[w], p = personOf(w), h0 = p && fundOf(p).fund != null ? fundOf(p).fund : f && f.by ? f.by[0] : null, fi = f && f.fi && f.fi.length ? f.fi.reduce(function (s0, x) { return s0 + (x.a || 0); }, 0) / f.fi.length : p ? fundOf(p).fundY : null;
      if (p && p.rel === 'corp') return ['자녀법인 납부분', '보유 ' + (h0 == null ? '모름' : eok(h0))]; return ['보유 ' + (h0 == null ? '모름' : eok(h0)), fi > 0 ? '연 축적 ' + eok(Math.round(fi)) : '']; };
    var labOf = function (w, y, e) { var rd = rdOf[y], cats = Object.keys(e.tx); if (e.il && !cats.length) return e.il.join(','); if (w === IN) return '신고' + (e.gst > 0.5 ? ' + 남은 증여세' : ''); var t = cats.length === 1 ? cats[0] : '신고'; return (rd && y !== yD ? rd.k + '차 ' : '') + t; };
    var LW = 0; rows.forEach(function (w) { var s = subOf(w); LW = Math.max(LW, tw(nmOf(w), fN), tw(s[0], fS), tw(s[1], fS)); }); LW = Math.round(Math.min(140, Math.max(80, LW + 8)));
    var cwN = 0; rows.forEach(function (w) { Object.keys(BY[w]).forEach(function (y) { var e = BY[w][y], hv = isRcv(w) ? haveOf(w, +y) : null; cwN = Math.max(cwN, tw(eok(e.amt), fA), tw(labOf(w, +y, e), fS), hv && hv.short > 0 ? tw(eok(hv.short) + ' 부족', fS) : 0); }); });
    cwN = Math.ceil(Math.max(cwN + 6, fS * 3.4)); var GW = 16, SM = {}, smW = 0;
    rows.forEach(function (w) { var t0 = 0; Object.keys(BY[w]).forEach(function (y) { t0 += BY[w][y].amt; }); SM[w] = t0; if (w !== IN) smW = Math.max(smW, tw('합계 ' + eok(t0), fA)); });
     var sumIn = !rows.some(function (w) { return w !== IN && BY[w][yD]; }), SW = sumIn ? 0 : Math.ceil(smW + 16), dW = sumIn ? Math.ceil(Math.max(cwN, smW + 8)) : cwN;
    var nC = C.filter(function (c) { return !c.gap || c.grp; }).length, nG = C.length - nC, need = LW + (nC - 1) * cwN + dW + nG * GW + SW, avW = 0; try { var rs = document.querySelector('.pt-w') || document.getElementById('cP3') || document.getElementById('res'), cs = rs ? getComputedStyle(rs) : null; avW = rs && rs.clientWidth ? rs.clientWidth - (rs.classList.contains('pt-w') ? 0 : (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0)) - 2 : 0; } catch (e0) {}    if (!(avW > 200)) avW = Math.min(window.innerWidth || 400, 1200) - 40;
    var TW = Math.round(Math.max(need, avW)), ex = TW - need, cw = cwN + (nC ? ex / nC : 0), dcw = dW + (nC ? ex / nC : 0), XS = [], x0 = LW; C.forEach(function (c) { XS.push(x0); x0 += c.gap ? (c.grp ? cw : GW) : c.y === yD ? dcw : cw; }); var ix = {}; C.forEach(function (c, i) { if (!c.gap) ix[c.y] = i; });
    var X = function (y) { return XS[ix[y]]; }, CWf = function (i) { return C[i].gap ? (C[i].grp ? cw : GW) : C[i].y === yD ? dcw : cw; }, CY = function (y) { return y === yD ? dcw : cw; }, PR = TW - SW;
    var BH = 34, LH = BH + fA + fS + 26, TOP = fS + 14, NR = rows.length, ybOf = function (i) { return TOP + i * LH + LH - 8; }, dom = mp * 1.6, h = '';
    var T = function (x, y, cls, fs, t, anc, extra) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + fs + '" class="' + cls + '"' + (anc ? ' text-anchor="' + anc + '"' : '') + (extra || '') + '>' + esc(t) + '</text>'; };
    var xDl = ix[yD] != null ? X(yD) : null, AVD = false;
    rows.forEach(function (w, i) { var yb = ybOf(i), s = subOf(w), rcv = isRcv(w);
      if (w === IN) h += '<rect x="0" y="' + (yb - LH + 10) + '" width="' + PR + '" height="' + (LH - 4) + '" class="pt-ihb"/>';
      h += T(6, yb - LH + 10 + fN + 6, 'pt-nm', fN, nmOf(w)) + T(6, yb - LH + 10 + fN + 6 + fS + 6, 'pt-sm', fS, s[0]) + (s[1] ? T(6, yb - LH + 10 + fN + 6 + 2 * (fS + 6), 'pt-sm' + (w === IN ? ' b' : ''), fS, s[1]) : '');
      h += '<line x1="' + LW + '" y1="' + yb + '" x2="' + PR + '" y2="' + yb + '" class="pt-ax"/>';
      Object.keys(BY[w]).map(Number).sort(function (a, b) { return a - b; }).forEach(function (y) { if (ix[y] == null) return; var e = BY[w][y], x = X(y), hv = rcv ? haveOf(w, y) : null, av = hv && hv.have != null ? Math.max(0, hv.have) : null, bad = hv && hv.short > 0.5;
        var c0 = CY(y), ph = w === IN ? Math.max(2, e.amt / (mI / 0.85) * BH) : Math.max(2, Math.min(e.amt, dom) / dom * BH), ah = av != null ? Math.min(av, dom) / dom * BH : 0, bw = Math.max(6, Math.min(cw * 0.56, 64)), bx = x + (c0 - bw) / 2, top = yb - Math.max(ph, ah), ck = e.cs.length === 1 ? e.cs[0] : e.cs.join('+');
        if (ah > 0.5) AVD = true; var tip = y + '년 · ' + (e.il ? '연부연납 ' + e.il.join(',') + '회 ' + (Object.keys(e.tx).length ? '+ ' : '') : '') + Object.keys(e.tx).join('·') + ' ' + eok(e.amt) + (e.gst > 0.5 ? ' · 상속개시 뒤 남은 증여세 연부연납 원금 ' + eok(e.gst) + ' 일괄 납부' : '') + (av != null ? ' · 가용 자금 ' + eok(av) : '') + (bad ? ' · ' + eok(hv.short) + ' 부족' : '');
        var ax = x + c0 / 2, anc = 'middle'; if (xDl != null && y === yD) { ax = Math.max(ax, xDl + 4); } if (ax + tw(eok(e.amt), fA) / 2 > PR - 2) { ax = PR - 3; anc = 'end'; }
        h += '<g><title>' + esc(tip) + '</title>' + (av != null ? '<rect x="' + (x + 2) + '" y="' + (yb - ah).toFixed(1) + '" width="' + Math.max(1, c0 - 4).toFixed(1) + '" height="' + ah.toFixed(1) + '" class="pt-av"/>' + (av > dom ? T(x + c0 - 8, yb - BH - 2, 'pt-up', fS, '▲', 'middle') : '') : '') +
          '<rect x="' + bx.toFixed(1) + '" y="' + (yb - ph).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + ph.toFixed(1) + '" class="' + (w === IN ? 'pt-ih' : bad ? 'pt-bad' : e.il && !Object.keys(e.tx).length ? 'pt-ins' : 'pt-up1') + '"/>' + (w === IN && e.gst > 0.5 ? (function () { var gh = Math.max(1, e.gst / (mI / 0.85) * BH); return '<rect x="' + bx.toFixed(1) + '" y="' + (yb - ph).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.min(ph, gh).toFixed(1) + '" class="pt-ins"/>'; })() : '') +
          T(ax, top - 5, 'pt-lb' + (bad ? ' r' : ''), fS, labOf(w, y, e), anc) + T(ax, top - 5 - fS - 4, 'pt-am' + (bad ? ' r' : ''), fA, eok(e.amt), anc, ' data-won="' + e.amt + '" data-k="p3.g.' + esc(w) + '.' + ck + '"') +
          (bad ? T(ax, yb + fS + 2, 'pt-lb r', fS, eok(hv.short) + ' 부족', anc) : '') + '</g>'; });
      if (w === IN) C.forEach(function (c, i) { if (!c.grp) return; var sm = 0, n0 = 0, l1 = '', l2 = '', tp = []; for (var yy = c.a; yy <= c.b; yy++) { var e2 = BY[IN][yy]; if (!e2) continue; sm += e2.amt; n0++; if (!l1) l1 = e2.il[0]; l2 = e2.il[e2.il.length - 1]; tp.push(yy + ' ' + e2.il.join(',') + ' ' + eok(e2.amt)); }
        if (!n0) return; var x = XS[i], c0 = CWf(i), ph = Math.max(2, sm / n0 / (mI / 0.85) * BH), bw = Math.max(6, Math.min(cw * 0.56, 64)), bx = x + (c0 - bw) / 2, lab = l1.split('/')[0] + '~' + l2, ax = x + c0 / 2;
        h += '<g class="pt-grp" data-act="ptOpen" role="button" aria-label="상속세 분납 칸 펼치기"><title>' + esc('상속세 연부연납 ' + lab + '회 합 ' + eok(sm) + ' · 누르면 해마다 칸으로 펼침 · ' + tp.join(' · ')) + '</title><rect x="' + bx.toFixed(1) + '" y="' + (yb - ph).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + ph.toFixed(1) + '" class="pt-ih"/>' + T(ax, yb - ph - 5, 'pt-lb', fS, lab, 'middle') + T(ax, yb - ph - 5 - fS - 4, 'pt-am', fA, eok(sm), 'middle', ' data-won="' + sm + '" data-k="p3.g.@inh.grp"') + '</g>'; });
      if (w !== IN) h += (sumIn && ix[yD] != null ? T(X(yD) + dcw / 2 + 4, yb - 8, 'pt-sum', fA, '', 'middle') : T(TW - 4, yb - 8, 'pt-sum', fA, '', 'end')).replace('></text>', '><tspan class="pt-sl" font-size="' + fS + '">합계 </tspan><tspan data-won="' + SM[w] + '" data-k="p3.g.' + esc(w) + '.sum">' + esc(eok(SM[w])) + '</tspan></text>'); });
    var yL = ybOf(NR - 1), yA = yL + fS + 10 + (rows.some(function (w) { return isRcv(w) && Object.keys(BY[w]).some(function (y) { var hv = haveOf(w, +y); return hv && hv.short > 0.5; }); }) ? fS + 4 : 0);
    C.forEach(function (c, i) { var cx = XS[i] + CWf(i) / 2; if (c.grp) { h += T(cx, yA, 'pt-yr', fS, "'" + String(c.a).slice(2) + '~' + String(c.b).slice(2), 'middle'); return; } if (c.gap) { h += T(cx, yL - 8, 'pt-gp', 14, '≈', 'middle') + T(cx, yA, 'pt-yr g', fS, "'" + String(c.a).slice(2) + '~', 'middle'); return; } h += T(cx, yA, 'pt-yr' + (c.y === yD ? ' d' : ''), fS, c.y === yD || cw >= fS * 3.2 ? String(c.y) : "'" + String(c.y).slice(2), 'middle'); });
    
    var yT = yA + fS + 8, used = [], line2 = function (x, t, cls) { var w2 = tw(t, fS), a = x - w2 / 2, anc = 'middle', xx = x; if (a < LW) { xx = LW; a = LW; anc = 'start'; } if (a + w2 > PR) { xx = PR; a = PR - w2; anc = 'end'; } var lv = 0; while (used.some(function (u) { return u.lv === lv && !(a + w2 + 6 < u.a || a > u.b + 6); })) lv++; used.push({ a: a, b: a + w2, lv: lv }); return T(xx, yT + lv * (fS + 6), cls, fS, t, anc); };
    Object.keys(rdOf).map(Number).sort(function (a, b) { return a - b; }).forEach(function (y) { if (ix[y] == null) return; var rd = rdOf[y]; h += line2(X(y) + CY(y) / 2, rd.k + '차 이전 ' + (Math.round(rd.of * 1000) / 10) + '%', 'pt-tr'); });
    var remP = fr ? Math.round((fr.rem + fr.keep) * 1000) / 10 : null; if (remP && ix[yD] != null) h += line2(X(yD) + dcw / 2, '미이전 ' + remP + '% 상속재산', 'pt-tr rm');
    var lvs = used.reduce(function (m, u) { return Math.max(m, u.lv + 1); }, 0), Hh = Math.round((lvs ? yT + (lvs - 1) * (fS + 6) : yA) + 8);
    if (xDl != null) { var xD = xDl, dl = '상속개시 ' + String(o.dN || yD).replace(/-/g, '.') + ' (' + n + '년 뒤)', rt = xD + 5 + tw(dl, fS) > TW - 2; h += '<line x1="' + xD.toFixed(1) + '" y1="' + (TOP - fS - 4) + '" x2="' + xD.toFixed(1) + '" y2="' + yL + '" class="pt-dth"/>' + T(rt ? xD - 5 : xD + 5, TOP - 8, 'pt-dtl', fS, dl, rt ? 'end' : 'start'); }
    var anyAv = AVD, anyBad = rows.some(function (w) { return isRcv(w) && Object.keys(BY[w]).some(function (y) { var hv = haveOf(w, +y); return hv && hv.short > 0.5; }); }), anyUp = rows.some(function (w) { return w !== IN; });
    return GRB + '<div class="tw pt-w"><svg class="pt" viewBox="0 0 ' + TW + ' ' + Hh + '" width="' + TW + '" height="' + Hh + '" style="width:' + TW + 'px;height:' + Hh + 'px" role="img" aria-label="수증자별 연도별 납부 일정">' + h + '</svg></div>' +
      '<div class="gx-leg pt-leg">' + (W[IN] ? '<span><i class="pt-ih"></i>상속세</span>' : '') + (anyUp ? '<span><i class="pt-up1"></i>이전 시 신고납부</span>' : '') + (anyAv ? '<span><i class="pt-av"></i>가용 자금(▲ = 범위 초과)</span>' : '') + (INS ? '<span><i class="pt-ins"></i>연부연납 회분</span>' : '') + (GST > 0.5 ? '<span><i class="pt-ins"></i>잔여 연부연납분 = 상속개시 시 일괄 납부</span>' : '') + (anyBad ? '<span><i class="pt-bad"></i>자금 부족</span>' : '') + (C.some(function (c) { return c.gap && !c.grp; }) ? '<span>≈ = 납부 없는 연도 생략</span>' : '') + '</div>'; }
  
  function p3Rounds(o) { var fr = o && o.fr; if (!fr) return ''; if (!fr.ok) return '<div class="hint">회차 없음 — ' + esc(fr.why || '') + '</div>';
    var y0 = +S.date.slice(0, 4), ids = []; fr.rounds.forEach(function (rd) { rd.by.forEach(function (b) { if (ids.indexOf(b.who) < 0) ids.push(b.who); }); });
    var h = '<div class="tw"><table class="tt2 gx-rd"><thead><tr><th>회차</th><th class="r">넘긴 몫</th>' + ids.map(function (w) { return '<th class="r">' + esc(nm(w)) + '<div class="hint">받은 몫 · 낼 세금 / 가진 돈</div></th>'; }).join('') + '</tr></thead><tbody>';
    fr.rounds.forEach(function (rd) { h += '<tr><td class="nw"><b>' + rd.k + '차</b><div class="hint">' + (y0 + rd.t) + '년' + (rd.t ? '(' + rd.t + '년 뒤)' : '(지금)') + '</div></td><td class="r"><b data-pct="' + (Math.round(rd.of * 1000) / 10) + '">' + (Math.round(rd.of * 1000) / 10) + '%</b><div class="hint">남은 몫 중 · 누적 ' + (Math.round(rd.cum * 1000) / 10) + '%</div>' + (rd.net ? '<div class="hint rd-net">' + (rd.net.cut === 'cut' ? '몫 줄임 · ' : rd.net.cut === 'none' ? '안 넘김 · ' : '') + '상속세 ▼<span data-won="' + rd.net.drop + '" data-k="p3.rd.' + rd.k + '.drop">' + eok(rd.net.drop) + '</span> / ' + (rd.net.burden ? '증여세·양도세 등' : '증여세 등') + ' ▲<span data-won="' + rd.net.add + '" data-k="p3.rd.' + rd.k + '.add">' + eok(rd.net.add) + '</span></div>' : '') + '</td>' +
      ids.map(function (w) { var b = rd.by.filter(function (x) { return x.who === w; })[0]; if (!b) return '<td class="r hint">—</td>'; return '<td class="r' + (b.short > 0 ? ' sh' : '') + '"><b>' + (Math.round(b.f * 1000) / 10) + '%</b><div class="hint"><span data-won="' + b.tx + '" data-k="p3.rd.' + rd.k + '.' + esc(w) + '">' + eok(b.tx) + '</span> / ' + (b.have == null ? '모름' : eok(b.have)) + (b.short > 0 ? ' · <span class="up">' + eok(b.short) + ' 부족</span>' : '') + (b.intr > 0 ? '</div><div class="hint">신고 때 ' + eok(b.up) + '</div><div class="hint">분납 ' + b.nof + '회 · 가산금 <span data-won="' + b.intr + '" data-k="p3.rd.' + rd.k + '.' + esc(w) + '.intr">' + eok(b.intr) + '</span>' : '') + '</div></td>'; }).join('') + '</tr>'; });
    var remP = Math.round((fr.rem + fr.keep) * 1000) / 10;
    h += '<tr class="b0"><td><b>미이전</b><div class="hint">상속 때</div></td><td class="r"><b>' + remP + '%</b><div class="hint">상속재산</div></td>' + ids.map(function () { return '<td></td>'; }).join('') + '</tr>';
    return h + '</tbody></table></div><div class="hint">받은 몫 = 피상속인 몫 전체 중 % · 낼 세금 = 그 해 증여세 + 증여 취득세 · 가진 돈 = 처음 가진 돈 + 쌓인 세후 소득 + 받은 현금 − 이미 낸 돈(그 해) · 다음 회차 = ' + fr.gap + '년 뒤(10년 합산 밖 · 상증법 §47②) · 상속 전 10년 안에는 회차 없음(상증법 §13①)' + (fr.rounds.some(function (d) { return d.net; }) ? ' · 회차 몫 = 넘길 수 있는 가장 큰 몫 중 줄어드는 상속세(' + (fr.rounds.some(function (d) { return d.net && d.net.sec; }) ? '2차 상속세 포함' : '이번 상속까지') + ' · 분납 가산금 포함)가 더 내는 증여세 + 증여 취득세 + 분납 가산금' + (fr.rounds.some(function (d) { return d.net && d.net.burden; }) ? ' + 부담부증여 채무 몫 양도세(지방소득세 포함)' : '') + '보다 큰 가장 큰 몫' : '') + '</div>'; }
  
  var P3XS = { gift: '증여', burden: '부담부 증여', biz: '특례 증여', incorp: '현물출자 자녀', incorpC: '현물출자 법인', giftC: '법인 증여' };   
  var P3SH = { gift: '증여', burden: '부담부증여', biz: '특례 증여', incorp: '현물출자(자녀)', incorpC: '현물출자(자녀법인)', giftC: '증여(자녀법인)' };
  function p3MName(m) { return (P3M.filter(function (x) { return x[0] === m; })[0] || [m, m])[1]; }
  function p3Pt(aid, rows, n) { var base = null, best = null, all = true, b0o = null;
    rows.forEach(function (x) { var o = p3Get(x[0], aid, n); if (!o) { all = false; return; } if (o.err) return; if (base == null && o.base != null) { base = p3B(o); b0o = o; } if (o.no) return; if (!best || p3V(o) < p3V(best.o)) best = { m: x[0], o: o }; });
    return { n: n, all: all, base: base, best: best, opt: best ? (p3V(best.o) - p3B(best.o) < 0 ? { m: best.m, v: p3V(best.o) } : { m: '', v: p3B(best.o) }) : b0o ? { m: '', v: base } : null }; }
  function p3E1(v) { return (Math.round(v / EOK * 10) / 10).toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '억'; }
  function p3Line(aid, rows, q) { var cm = q.mode === 'cust' ? q.how : '', P = P3N6.map(function (n) { var p = p3Pt(aid, rows, n), c = cm ? p3Get(cm, aid, n) : null; p.cu = c && c.total != null ? p3V(c) : null; p.cuNo = !!(c && (c.no || c.err)); return p; });
    var vs = []; P.forEach(function (p) { [p.base, p.opt && p.opt.v, p.cu].forEach(function (v) { if (v != null) vs.push(v); }); });
    var N = P.length, si = P3N6.indexOf(q.n), X = function (i) { return (i + 0.5) / N * 100; };
    var h = '<div class="p3l" role="img" aria-label="상속개시 시점별 ' + (P3TW ? '세금 합계(2차 포함)' : '세금 합계(이번 상속까지)') + ' 꺾은선">';
    if (vs.length) { var lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), pad = Math.max((hi - lo) * 0.14, hi * 0.03, 1); lo = Math.max(0, lo - pad); hi += pad; var Y = function (v) { return 92 - (v - lo) / (hi - lo) * 84; };
      var ser = [['b', function (p) { return p.base; }, '현상유지'], ['o', function (p) { return p.opt ? p.opt.v : null; }, '시점별 최적']]; if (cm) ser.splice(1, 0, ['c', function (p) { return p.cu; }, '고객 선택']);
      var line = function (f, cls) { var segs = [], cur = []; P.forEach(function (p, i) { var v = f(p); if (v != null) cur.push(X(i).toFixed(2) + ',' + Y(v).toFixed(2)); else { if (cur.length > 1) segs.push(cur); cur = []; } }); if (cur.length > 1) segs.push(cur); return segs.map(function (z) { return '<polyline class="' + cls + '" points="' + z.join(' ') + '" vector-effect="non-scaling-stroke"/>'; }).join(''); };
      var tk = [0.18, 0.5, 0.82].map(function (r) { return lo + (hi - lo) * r; });
      h += '<div class="p3l-p"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + tk.map(function (v) { return '<line class="g" x1="0" x2="100" y1="' + Y(v).toFixed(2) + '" y2="' + Y(v).toFixed(2) + '" vector-effect="non-scaling-stroke"/>'; }).join('') + (si >= 0 ? '<line class="s" x1="' + X(si).toFixed(2) + '" x2="' + X(si).toFixed(2) + '" y1="2" y2="98" vector-effect="non-scaling-stroke"/>' : '') + ser.map(function (z) { return line(z[1], z[0]); }).join('') + '</svg>' +
        tk.map(function (v) { return '<span class="p3l-y" style="top:' + Y(v).toFixed(2) + '%">' + p3E1(v) + '</span>'; }).join('') +
        P.map(function (p, i) { return ser.map(function (z) { var v = z[1](p); return v == null ? '' : '<i class="' + z[0] + (i === si ? ' on' : '') + '" style="left:' + X(i).toFixed(2) + '%;top:' + Y(v).toFixed(2) + '%" data-won="' + v + '" data-k="p3.ln.' + z[0] + '.' + p.n + '" title="' + esc(p.n + '년 뒤 ' + z[2] + ' ' + eok(v) + (z[0] === 'o' ? ' · ' + (p.opt.m ? p3MName(p.opt.m) : '넘기지 않음') : '')) + '"></i>'; }).join(''); }).join('') + '</div>'; }
    else h += '<div class="p3l-p p3l-w hint">시점별 세금 계산 중…</div>';
    h += '<div class="p3l-x">' + P.map(function (p) { return '<button type="button" data-act="p3N" data-v="' + p.n + '" aria-pressed="' + (p.n === q.n) + '">' + p.n + '년 뒤' + (p.opt && p.opt.m ? '<small>' + esc(P3XS[p.opt.m] || p.opt.m) + '</small>' : p.opt ? '<small>넘기지 않음</small>' : '<small>…</small>') + '</button>'; }).join('') + '</div></div>';
    h += '<div class="gx-leg p3l-leg"><span><i class="b"></i>현상유지(아무것도 안 할 때)</span>' + (cm ? '<span><i class="c"></i>고객 선택 · ' + esc(P3SH[cm] || cm) + '</span>' : '') + '<span><i class="o"></i>시점별 최적' + (cm ? '' : ' = 지금 선택') + '</span></div>';
    
    var p = si >= 0 ? P[si] : null, t = '';
    if (!p || !p.opt) t = '<b>' + q.n + '년 뒤</b> · ' + (p && p.all ? '이 재산에 쓸 수 있는 방법 없음' : '계산 중…');
    else { var on = p.opt.m ? p3MName(p.opt.m) : '넘기지 않음';
      t = '<b>' + p.n + '년 뒤</b> · 현상유지 <span data-won="' + p.base + '" data-k="p3.sel.base">' + eok(p.base) + '</span>';
      if (cm && p.cu != null) { var dB = p.base - p.cu, dO = p.cu - p.opt.v;
        t += ' · 지금 선택 <b class="c" data-won="' + p.cu + '" data-k="p3.sel.cust">' + eok(p.cu) + '</b> · 최적 <b class="o" data-won="' + p.opt.v + '" data-k="p3.sel.opt">' + eok(p.opt.v) + '</b>(' + esc(on) + ') — 현상유지보다 ' + (dB >= 0 ? eok(dB) + ' 줄고' : eok(-dB) + ' 늘고') + ', ' + (dO === 0 ? '최적과 같음' : '최적보다 ' + eok(Math.abs(dO)) + (dO > 0 ? ' 더' : ' 덜')); }
      else { var dB2 = p.base - p.opt.v;
        t += (cm ? ' · 지금 선택 ' + (p.cuNo ? '이 재산엔 못 씀' : '계산 중…') : q.mode === 'cust' ? ' · 지금 선택 = 위에서 방법을 고르면 보여요' : '') + ' · 최적 <b class="o" data-won="' + p.opt.v + '" data-k="p3.sel.opt">' + eok(p.opt.v) + '</b>(' + esc(on) + ')' + (q.mode === 'opt' ? ' = 지금 선택' : '') + ' — ' + (dB2 > 0 ? '현상유지보다 ' + eok(dB2) + ' 줄어요' : '넘기지 않는 편이 가장 적어요'); } }
    return h + '<div class="p3l-sum">' + t + '</div>'; }
  function p3Card() { var q = p3Sel(), a = astOf(q.asset), d = decP();
    var h = '<div class="card gx" id="cP3"><div class="gx-h"><span class="gx-dot"></span><b>③ 이전 플랜</b>' + (a ? ' — ' + esc(aLab(a)) : '') + '<span class="tag">이 재산 하나만 넘길 때</span></div>';
    
    var sp2m = !!(window.SP2_LOGIN && window.SP2_LOGIN.member());
    if (window.SP2_LOGIN) h += '<div class="sp2-pdfrow"><button type="button" class="sp2-pdf' + (sp2m ? '' : ' lock') + '" data-pdf="1" aria-label="' + (sp2m ? 'PDF 보고서 받기' : 'PDF 보고서(가입 뒤)') + '">' + (sp2m ? 'PDF 보고서 받기' : '🔒 PDF 보고서') + '</button><span class="hint">' + (sp2m ? '지금 고른 재산, 방법, 시점 그대로 A4' : '가입하면 PDF 보고서를 받을 수 있어요') + '</span></div>';
    
    var kindRow = '<div class="gx-row gx-kd p3-r"><span class="gx-l">넘길 재산</span><div class="gx-pk">' + P3KIND.map(function (x) { var z = p3OfKind(x[0]); return '<button type="button" class="gx-pc" data-act="p3Kind" data-v="' + x[0] + '" aria-pressed="' + (x[0] === q.kind) + '"' + (z ? '' : ' disabled title="' + esc(pn(d)) + ' 명의 ' + x[1] + ' 없음"') + '>' + esc(x[1]) + '</button>'; }).join('') + '</div>' + (a ? '<div class="hint">' + esc(aLab(a)) + ' · ' + esc(pn(d)) + ' 몫 ' + eok(p3DecV(a)) + (p3Assets().filter(function (z) { return p3KindOf(z) === q.kind; }).length > 1 ? ' · 같은 종류 중 가장 큰 것' : '') + '</div>' : '') + '</div>';
    if (!a) return h + kindRow + '<div class="hint must">' + esc(pn(d)) + '(피상속인) 명의 상가·비상장주식·현금·주택이 없어요' + (p3Assets().length ? ' — 토지·상장주식 등은 위 「넘길 재산 전부」에서' : '') + '</div></div>';
    var rows = p3Rows(a.id), n = q.n, RS = recvShares(), has2 = p3Has2(a.id, rows); P3TW = has2 !== false && p3TwoPref();
    h += '<div class="gx-row p3-r p3-two"><span class="gx-l">비교 기준</span><div class="gx-pk"><button type="button" class="gx-pc" data-act="p3Two" aria-pressed="' + P3TW + '"' + (has2 === false ? ' disabled' : '') + '>2차 상속 포함</button></div><div class="hint">' + (has2 === false ? '2차 상속 없음' : P3TW ? '배우자 사망 때 2차 상속세까지 더한 가족 전체 세금으로 비교' : '이번 상속까지 세금으로 비교(2차 상속세 뺌)') + '</div></div>';
    h += kindRow + '<div class="gx-row p3-r"><span class="gx-l">방법</span><div class="gx-pk"><button type="button" class="gx-pc" data-act="p3Mode" data-v="opt" aria-pressed="' + (q.mode === 'opt') + '">엔진 최적</button><button type="button" class="gx-pc" data-act="p3Mode" data-v="cust" aria-pressed="' + (q.mode === 'cust') + '">고객 선택</button></div></div>';
    if (q.mode === 'cust') h += '<div class="gx-row p3-r p3-r2"><span class="gx-l">고객 방법</span><div class="gx-pk">' + rows.map(function (x) { var why = p3Ok(x[0], a); return '<button type="button" class="gx-pc" data-act="p3How" data-v="' + x[0] + '" aria-pressed="' + (x[0] === q.how) + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + ' aria-label="' + esc(x[1]) + '">' + esc(P3SH[x[0]] || x[1]) + '</button>'; }).join('') + '</div></div>';
    h += '<div class="gx-row p3-r"><span class="gx-l">이전 지분</span><div class="gx-pk"><button type="button" class="gx-pc" data-act="p3Fb" data-v="each" aria-pressed="' + (q.fb === 'each') + '">사람별 자금출처</button>' + (RS.length > 1 ? RS.map(function (o) { return '<button type="button" class="gx-pc" data-act="p3Fb" data-v="' + esc(o.who) + '" aria-pressed="' + (q.fb === o.who) + '">' + esc(nm(o.who)) + ' 기준</button>'; }).join('') : '') + '<button type="button" class="gx-pc" data-act="p3Fb" data-v="pct" aria-pressed="' + (q.fb === 'pct') + '">% 직접</button></div></div>';
    if (q.fb === 'pct') h += '<div class="gx-row p3-r"><span class="gx-l">넘길 지분</span><div class="gx-pk">' + [100, 70, 50, 30].map(function (v) { return '<button type="button" class="gx-pc" data-act="p3Pct" data-v="' + v + '" aria-pressed="' + (p3Pct() === v) + '">' + v + '%</button>'; }).join('') + '<label class="gx-pi"><input type="number" inputmode="decimal" min="1" max="100" step="1" value="' + p3Pct() + '" data-act3="p3pct" aria-label="넘길 지분 %">%</label></div></div>';
    
    h += '<div class="gx-cap p3l-cap"><b>' + (P3TW ? '세금 합계(2차 포함)' : '세금 합계(이번 상속까지)') + '</b> 상속개시 5~30년 뒤 · 점이나 시점을 누르면 그 시점 기준</div>' + p3Line(a.id, rows, q);
    
    var os = rows.map(function (x) { return { m: x[0], o: p3Get(x[0], a.id, n) }; }), done = os.filter(function (z) { return z.o && z.o.total != null; });
    var best = done.slice().sort(function (x, y) { return p3V(x.o) - p3V(y.o); })[0] || null, tab = q.tab || q.mode, cz = q.how ? os.filter(function (z) { return z.m === q.how; })[0] : null;
    var b0o = done[0] ? done[0].o : (os.filter(function (z) { return z.o && !z.o.err && z.o.base != null; })[0] || {}).o || null, keep = tab === 'opt' && (best ? p3V(best.o) - p3B(best.o) >= 0 : !!b0o);      
    var pick = tab === 'cust' ? cz : best, po = keep ? p3KeepO(best ? best.o : b0o) : pick && pick.o, pm = keep ? '' : pick ? pick.m : '', same = !keep && !!(best && cz && best.m === cz.m);
    h += '<div class="p3t" role="tablist" aria-label="납부 일정 방법"><button type="button" role="tab" data-act="p3Tab" data-v="cust" aria-pressed="' + (tab === 'cust') + '" aria-selected="' + (tab === 'cust') + '">고객 선택</button><button type="button" role="tab" data-act="p3Tab" data-v="opt" aria-pressed="' + (tab === 'opt') + '" aria-selected="' + (tab === 'opt') + '">엔진 최적</button></div>';
    h += '<div class="gx-cap p3t-cap">' + n + '년 뒤 상속개시 · 방법 : ' + esc(keep ? '넘기지 않음(현상유지)' : pm ? p3MName(pm) : '—') + (same ? ' <span class="tag">최적과 같음</span>' : '') + (po && po.total != null && !(tab === 'cust' && !q.how) ? ' · ' + (P3TW ? '세금 합계(2차 포함)' : '세금 합계') + ' <b data-won="' + (keep ? p3B(best ? best.o : b0o) : p3V(po)) + '" data-k="p3.tab.v">' + eok(keep ? p3B(best ? best.o : b0o) : p3V(po)) + '</b>' : '') + '</div>';
    if (tab === 'cust' && !q.how) h += '<div class="hint p3t-no">위에서 방법을 고르면 보여요(방법 → 「고객 선택」)</div>';
    else if (!(po && po.total != null)) h += '<div class="hint p3t-no">' + (po && po.no ? esc(po.no) : po && po.err ? '계산 멈춤' : os.length && os.every(function (z) { return !!z.o; }) ? esc((os.filter(function (z) { return z.o.no; })[0] || { o: { no: '쓸 수 있는 방법 없음' } }).o.no) : '계산 중…') + '</div>';
    if (keep) h += '<div class="p3-keep" id="p3Keep">이 시점은 넘기지 않는 편이 세금이 적어요' + (best ? '' : '(2차 포함으로 비교할 수 있는 방법 없음)') + '</div>';
    if (po && po.total != null) h += p3Gantt(po, n) + gxMore('p3sch', '수증자별 연도별 납부 일정 표 자세히', p3Sched(po, n));
    
    if (po && po.total != null && !keep) {
      var recvT = pm === 'incorpC' || pm === 'giftC' ? (corp1() ? pn(corp1()) + ' (주주 ' + (corp1().holders || []).map(function (h2) { return nm(h2.who) + ' ' + Math.round(+h2.pct * 10) / 10 + '%'; }).join(', ') + ')' : '') : RS.map(function (o) { return nm(o.who) + ' ' + Math.round(o.pct * 10) / 10 + '%'; }).join(', ');
      h += '<div class="gx-steps"><div class="gx-st"><small>① 수증자</small><b>' + esc(pm === 'incorpC' || pm === 'giftC' ? (corp1() ? pn(corp1()) : '가족법인') : giveLab()) + '</b><div class="hint">' + esc(recvT) + '</div></div>';
      h += '<div class="gx-st"><small>② 이전 방법 · ' + (tab === 'cust' ? '고객 선택' : '엔진 최적') + '</small><b>' + esc(p3MName(pm)) + '</b><div class="hint">증여자 ' + esc(pn(d)) + '</div></div>';
      var sx = po.s, fr = po.fr && po.fr.ok ? po.fr : null, wt, wh;
      if (fr) { wt = fr.rounds.filter(function (rd) { return rd.of > 0; }).map(function (rd) { return rd.k + '차 ' + (rd.t ? rd.t + '년 뒤' : '지금') + ' ' + (Math.round(rd.of * 1000) / 10) + '%'; }).join(' → ') || '0%'; wh = '받는 사람 가진 돈으로 세금 낼 만큼' + (fr.rounds.some(function (rd) { return rd.net && rd.net.cut !== 'full'; }) ? '(상속세가 더 줄 만큼만)' : '') + ' · ' + fr.gap + '년마다 · 미이전 ' + (Math.round((fr.rem + fr.keep) * 1000) / 10) + '% = 상속'; }
      else { wt = sx ? (sx.how === 'incorp' ? '현물출자 ' + (sx.when ? sx.when + '년 뒤' : '지금') + ' → ' + mixTxt(sx.mix) : (sx.when ? sx.when + '년 뒤' : '지금') + ' · 가진 몫의 ' + p3Pct() + '%') : '—'; wh = q.fb === 'pct' ? '때 = 자동(5년 간격) · 지분 = 직접' : '때·비율 = 자동(5년 간격) · 자금출처 회차 = 증여·부담부증여·특례 증여만'; }
      h += '<div class="gx-st"><small>③ 이전 시기 · 지분</small><b>' + esc(wt) + '</b><div class="hint">' + esc(wh) + '</div></div>';
      h += '<div class="gx-st dk"><small>④ 상속개시</small><b>' + esc(po.dN ? po.dN.replace(/-/g, '.') : '') + '</b><div class="hint">' + n + '년 뒤</div></div></div>';
      if (q.fb !== 'pct') h += '<div class="hint">' + (q.fb === 'each' ? '이전 지분 = 받는 사람마다 자기 돈(가진 돈 + 그동안 쌓인 세후 소득)으로 증여세·취득세를 낼 수 있는 만큼만' : '이전 지분 = ' + esc(nm(q.fb)) + ' 기준 — 그 사람이 낼 수 있는 비율로 모두 같이(다른 사람은 모자랄 수 있음 · 빨강)') + ' · 남은 몫은 ' + (po.fr ? po.fr.gap : 11) + '년 뒤 다음 회차</div>';
      if (po.fr) h += '<div class="gx-cap">회차별 이전 내역</div>' + p3Rounds(po); }
    
    if (po && po.total != null) {
      h += '<div class="gx-cap">세액 합계 <span data-won="' + po.total + '" data-k="p3.total">' + eok(po.total) + '</span> · 세목별 구성</div>' + p3Strip(po.byTax, po.total, 'p3.f');
      if (instOn()) h += '<div class="hint" id="p3InstAsm">가정 : 상속세 10년 연부연납(가산금 포함) · 받는 사람 증여세 = 신고 때 가진 돈만큼, 남은 것 5년 분납(가산금 포함) — 모든 방법·현상유지 같은 조건</div>';
      if (po.refs) h += '<div class="hint">대출 이자(세금 아님 · 합계 밖) ' + eok(po.refs) + '</div>';
      if (po.x && po.x.sec) h += '<div class="gx-sec2" id="p3Sec">세금 합 ' + eok(po.total) + ' · <b>2차 포함 합 <span data-won="' + po.x.sec.all + '" data-k="p3.all2">' + eok(po.x.sec.all) + '</span></b><div class="hint">' + secTxt(po.x, 'p3') + (po.x0 && po.x0.sec ? ' · 현상유지 2차 포함 합 ' + eok(po.x0.sec.all) + ' (' + dTxt(po.x0.sec.all, po.x.sec.all) + ')' : '') + '</div></div>';
      h += xWarn(po.x, 'p3');
      var d2 = done.filter(function (z) { return z.o.x && z.o.x.sec; }); if (!P3TW && d2.length === done.length && done.length > 1 && best) { var b2x = d2.slice().sort(function (u, v) { return u.o.x.sec.all - v.o.x.sec.all; })[0]; if (b2x.m !== best.m) h += '<div class="ex" id="p3Flip">⚠ 2차 상속까지 보면 <b>' + esc(p3MName(b2x.m)) + '</b> 안이 가장 적음(2차 포함 합 ' + eok(b2x.o.x.sec.all) + ') · 순위는 세금 합 기준 그대로 — 맨 위 「2차 상속 포함」을 켜면 그 기준</div>'; } }
    if (best && best.o) h += '<details class="gx-rk p3-rk" data-open="p3rk"' + (OPEN.p3rk ? ' open' : '') + '><summary>' + n + '년 뒤 방법별 순위' + (P3TW ? '(2차 포함)' : '') + ' · 1위 ' + esc(P3SH[best.m] || best.m) + ' <span data-won="' + p3V(best.o) + '" data-k="p3.best">' + eok(p3V(best.o)) + '</span> ▼</summary>' + p3Rank(done, n) + '</details>';
    var g3 = g3Get(n); if (g3 && !g3.err) h += '<div class="hint">참고 · 추천(넘길 재산 전부 · ' + n + '년) = ' + eok(g3.best) + ' (' + dTxt(g3.base, g3.best) + ') ' + esc(g3.isBase ? '현행 유지' : g3.bestName) + '</div>';
    h += '<div class="gx-cap" style="margin-top:14px"><b>상속개시 시점별 비교 표</b> 5~30년 뒤 · 현상유지 대비</div>' + p3Cmp(a.id, rows, pm);
    h += p3Sliders(a);
    if (TAB === 3) p3Tick();
    return h + '</div>'; }
  function p3Rank(done, n) { var ks = []; done.forEach(function (z) { Object.keys(p3Fam(z.o.byTax)).forEach(function (f) { if (ks.indexOf(f) < 0 && p3Fam(z.o.byTax)[f]) ks.push(f); }); }); ks = famOrder().filter(function (f) { return ks.indexOf(f) >= 0; });
    var L = done.slice().sort(function (x, y) { return p3V(x.o) - p3V(y.o); }), mx = Math.max.apply(null, L.map(function (z) { return z.o.total; }).concat([1]));
    var bars = '<div class="gx-ppl gx-rkb" role="img" aria-label="방법별 세목 막대">' + L.map(function (z, i) { var F = p3Fam(z.o.byTax); return '<div class="gx-ppl-r"><span class="l">' + (i + 1) + '. ' + esc((P3M.filter(function (x) { return x[0] === z.m; })[0] || [0, z.m])[1]) + '</span><span class="t">' + ks.map(function (f) { return F[f] > 0 ? '<i style="width:' + Math.max(0.6, F[f] / mx * 100).toFixed(2) + '%;background:' + (P3COL[f] || '#9AA9C2') + '" title="' + esc(f + ' ' + eok(F[f])) + '"></i>' : ''; }).join('') + '</span><b data-won="' + z.o.total + '" data-k="p3.rk.' + z.m + '~bar">' + eok(z.o.total) + '</b></div>'; }).join('') + '</div><div class="gx-leg">' + ks.map(function (f) { return '<span><i style="background:' + (P3COL[f] || '#9AA9C2') + '"></i>' + esc(f) + '</span>'; }).join('') + '</div>';
    return bars + '<div class="tw"><table class="tt2"><thead><tr><th>순위 · 방법</th>' + ks.map(function (f) { return '<th class="r">' + esc(f) + '</th>'; }).join('') + '<th class="r">합계</th><th class="r">2차 포함 합</th></tr></thead><tbody>' + L.map(function (z, i) { var F = p3Fam(z.o.byTax);
      return '<tr><td>' + (i + 1) + '. ' + esc((P3M.filter(function (x) { return x[0] === z.m; })[0] || [0, z.m])[1]) + '</td>' + ks.map(function (f) { return '<td class="r">' + (F[f] ? eok(F[f]) : '') + '</td>'; }).join('') + '<td class="r"><b data-won="' + z.o.total + '" data-k="p3.rk.' + z.m + '">' + eok(z.o.total) + '</b></td><td class="r">' + (z.o.x && z.o.x.sec ? '<span data-won="' + z.o.x.sec.all + '" data-k="p3.rk2.' + z.m + '">' + eok(z.o.x.sec.all) + '</span>' : '—') + ((z.o.x && (z.o.x.pay || z.o.x.yu.length)) ? ' <span class="tag w">⚠</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>'; }
  
  function p3GrowK(a) { return a && a.kind === 'stock' ? 'gStk' : a && a.kind === 'cash' ? 'gCash' : 'gProp'; }
  function p3Sliders(a) { var gk = p3GrowK(a), g = rGet(gk), r = S.loanRate === '' || S.loanRate == null ? 4 : +S.loanRate, gl = gk === 'gStk' ? '비상장주식' : gk === 'gCash' ? '예금 이자' : '부동산';
    return '<div class="gx-sl"><div class="gx-slh"><b>시가 상승률 · ' + gl + '</b><span>연 ' + g + '%</span></div><input type="range" min="0" max="10" step="0.5" value="' + g + '" data-act3="grow" data-gk="' + gk + '" aria-label="시가 상승률"><div class="hint">0% ← 바꾸면 세액·순재산 다시 계산 → 10% · 위 「오름률 가정」과 같은 값</div></div>' +
      '<div class="gx-sl"><div class="gx-slh"><b>대출 이자율</b><span>연 ' + r + '%</span></div><input type="range" min="0" max="10" step="0.5" value="' + r + '" data-act3="loanRate" aria-label="대출 이자율"><div class="hint">살 돈이 모자란 몫 = 은행 대출(이자만 · 원금 = 상속 때 채무)</div></div>'; }
  
  var B2C = {};
  function b2Ev() { return S.g2 && S.g2.open && (S.g2.evs || []).filter(function (e) { return e.verb === 'buy' && +e.value > 0; })[0] || null; }
  function b2Who() { var L = [{ k: 'dec', who: S.decedent, lab: pn(decP()) + ' 개인 매입' }], c = corp1(); if (recvShares().length) L.push({ k: 'fam', who: 'fam', lab: '가족 공동 매입(지분율대로)' });
    if (c) L.push({ k: 'cL', who: c.id, lab: pn(c) + ' 매입(부모 대여)', lend: true }); return L; }   
  function b2Key(w, n) { var e = b2Ev(), M = model(); M.years = n; M.plans = []; return JSON.stringify([M, e, w.k, w.who === 'fam' ? recvShares() : 0]); }
  function b2Calc(w, n) { var k = b2Key(w, n); if (B2C[k]) return B2C[k]; var e = b2Ev(), o;
    try { var x = Object.assign({}, e, { who: w.who, lend: w.lend ? 'auto' : '' }), SNb = g2Sents(x); SNb.forEach(function (sn) { if (!w.lend && sn.buy) { delete sn.buy.lend; if (fundOn()) sn.buy.loanAuto = true; } }); var M = model(); M.years = n; M.plans = [{ name: w.lab, sents: SNb }];
      var Rn = window.ISV.calc({ story: M }), p1 = Rn.plans[1]; var p0 = Rn.plans[0]; o = { total: p1.total, base: p0.total, est0: p0.estate || 0, inh0: g2Inh(p0), keep0: Math.max(0, (p0.estate || 0) - (p0.debts || 0) - g2Inh(p0)), net0: Math.max(0, (p0.estate || 0) - (p0.debts || 0)), net: Math.max(0, (p1.estate || 0) - (p1.debts || 0)), est: p1.estate || 0, inh: g2Inh(p1), keep: Math.max(0, (p1.estate || 0) - (p1.debts || 0) - g2Inh(p1)), byTax: p1.byTax, fund: (p1.events || []).map(function (z) { return z.fund; }).filter(Boolean)[0] || null, noBuy: noBuyOf(p1.events) }; } catch (er) { o = { err: String(er && er.message || er) }; }
    B2C[k] = o; return o; }
  
  function b2Line(w0, nSel) { var L = P3N.map(function (n) { var o = B2C[b2Key(w0, n)]; return o && o.est != null ? { n: n, a: o.net0, b: o.net, ia: o.inh0, ib: o.inh } : { n: n, err: !!(o && o.err) }; }), N = L.length;
    if (!L.some(function (x) { return x.b != null; })) return '';
    var X = function (i) { return (i + 0.5) / N * 100; };
    var panel = function (ka, kb, cap, kk, tx, inv) { var mx = Math.max.apply(null, L.map(function (x) { return Math.max(x[ka] || 0, x[kb] || 0); }).concat([1])), Y = function (v) { return 90 - v / mx * 78; };
      var line = function (key, cls) { var segs = [], cur = []; L.forEach(function (x, i) { if (x[key] != null) cur.push(X(i).toFixed(2) + ',' + Y(x[key]).toFixed(2)); else { if (cur.length > 1) segs.push(cur); cur = []; } }); if (cur.length > 1) segs.push(cur);
        return segs.map(function (q) { return '<polyline class="' + cls + '" points="' + q.join(' ') + '" vector-effect="non-scaling-stroke"/>'; }).join(''); };
      var dots = L.map(function (x, i) { if (x[kb] == null) return ''; var st = function (v) { return ' style="left:' + X(i).toFixed(2) + '%;top:' + Y(v).toFixed(2) + '%"'; }; return '<i class="a"' + st(x[ka]) + ' title="' + esc('유지 ' + eok(x[ka])) + '"></i><i class="p"' + st(x[kb]) + ' title="' + esc('매입 ' + eok(x[kb])) + '"></i>'; }).join('');
      return '<div class="gx-cap" style="margin-top:14px">' + cap + '</div><div class="gx-ln' + (tx ? ' tx' : '') + '" role="img" aria-label="' + esc(cap) + ' 시점별 유지와 매입 꺾은선"><div class="gx-ln-p" style="height:' + (tx ? 120 : 100) + 'px"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + line(ka, 'a') + line(kb, 'p') + '</svg>' + dots + '</div><div class="gx-vb" style="grid-template-columns:repeat(' + N + ',minmax(0,1fr))">' + L.map(function (x) {
        if (x[kb] == null) return '<div class="gx-vb-c"><small>' + x.n + '년 뒤</small><b class="hint">' + (x.err ? '계산 멈춤' : '계산 중…') + '</b></div>';
        var d = x[kb] - x[ka]; return '<div class="gx-vb-c"><small' + (x.n === nSel ? ' style="font-weight:800;color:var(--ink)"' : '') + '>' + x.n + '년 뒤</small><b data-won="' + x[kb] + '" data-k="b2.ln.' + kk + '.' + x.n + '">' + eok(x[kb]) + '</b>' + (d ? '<em class="' + ((d > 0) !== !!inv ? 'up' : 'dn') + '">' + dTxt(x[ka], x[kb]) + '</em>' : '<em>같음</em>') + '<small>유지 ' + eok(x[ka]) + '</small></div>'; }).join('') + '</div></div>'; };
    return panel('a', 'b', '상속재산(채무 뺀 값) · 유지(안 삼) → 매입(' + esc(w0.lab) + ')', 'net', false, true) + panel('ia', 'ib', '상속세 · 유지(안 삼) → 매입(' + esc(w0.lab) + ')', 'inh', true, false) +
      '<div class="gx-leg"><span><i style="background:#BCD0EC"></i>유지(안 삼)</span><span><i style="background:#1F3A68"></i><b>매입</b>(굵은 숫자)</span></div><div class="hint">상속재산 = 상속재산가액 − 채무(대출, 임대보증금) · 산 돈, 취득세, 보유세, 이자 세금이 이미 빠진 값 · 가정 : ' + rTxt() + '</div>'; }
  function b2Todo() { var e = b2Ev(); if (!e) return null; var t = null; [S.p3 && S.p3.n || 10].concat(P3N).some(function (n) { return b2Who().some(function (w) { if (!B2C[b2Key(w, n)]) { t = { b2: w, n: n }; return true; } return false; }); }); return t; }
  
  function b2Card() { var e = b2Ev(); if (!e) return ''; var q = p3Sel(), n = q.n, W = b2Who(), d0 = B2C[b2Key(W[0], n)];
    var os = W.map(function (w) { return { w: w, o: B2C[b2Key(w, n)] }; }).filter(function (z) { return z.o && z.o.total != null; }), osB = os.filter(function (z) { return !z.o.noBuy; }), allNo = os.length === W.length && !osB.length, best = osB.slice().sort(function (a, b) { return a.o.total - b.o.total; })[0];   
    var h = '<div class="card gx" id="cB2"><div class="gx-h"><span class="gx-dot"></span><b>누가 사면 좋을까</b><span class="tag">신규 취득 · ' + n + '년 뒤 상속개시</span></div>';
    if (best) { var dd = best.o.total - (d0 && d0.total != null ? d0.total : best.o.total);
      h += '<div class="gx-band"><span>최선안 <b>' + esc(best.w.lab) + '</b></span><span class="gx-bb" data-won="' + best.o.total + '" data-k="b2.best">' + eok(best.o.total) + '</span><span>세액 합계 · ' + (d0 && d0.noBuy ? '유지(안 삼)' : esc(W[0].lab)) + ' 대비 ' + eok(Math.abs(dd)) + ' ' + (dd > 0 ? '증가' : '감소') + '</span></div>'; }
    else if (allNo) h += '<div class="ex" id="b2AllNo"><b>모두 못 삼</b> — 대출 한도 ' + ltvPct() + '%를 넘음 · ' + os.map(function (z) { return esc(z.w.lab) + ' ' + eok(z.o.noBuy.short) + ' 부족'; }).join(' / ') + '</div>';
    else h += '<div class="gx-big hint">계산 중…</div>';
    h += '<div class="gx-row"><span class="gx-l">상속개시 시점</span><span class="gx-chips">' + P3N.map(function (x) { return '<button type="button" class="gx-chip" data-act="p3N" data-v="' + x + '" aria-pressed="' + (x === n) + '">' + x + '년 뒤</button>'; }).join('') + '</span></div>';
    if (best) h += '<div class="gx-cap">' + esc(best.w.lab) + ' · 세목별 구성</div>' + p3Strip(best.o.byTax, best.o.total, 'b2.f');
    h += b2Line(W[0], n);   
    var mxD = 1; W.forEach(function (w) { P3N.forEach(function (x) { var o = B2C[b2Key(w, x)], o0 = B2C[b2Key(W[0], x)]; if (o && o0 && o.total != null && o0.total != null) mxD = Math.max(mxD, Math.abs(o.total - o0.total)); }); });
    h += '<div class="gx-cap" style="margin-top:14px">상속개시 시점별 비교 · ' + esc(W[0].lab) + ' 대비</div><div class="tw"><table class="gx-cmp"><thead><tr><th>누가 사나</th>' + P3N.map(function (x) { return '<th class="r' + (x === n ? ' on' : '') + '">' + x + '년 뒤</th>'; }).join('') + '</tr></thead><tbody>';
    var mins = {}; P3N.forEach(function (x) { W.forEach(function (w) { var o = B2C[b2Key(w, x)]; if (o && o.total != null && !o.noBuy && (mins[x] == null || o.total < mins[x])) mins[x] = o.total; }); });
    W.forEach(function (w, i) { h += '<tr' + (i === 0 ? ' class="b0"' : '') + '><td>' + esc(w.lab) + '</td>' + P3N.map(function (x) { var o = B2C[b2Key(w, x)], o0 = B2C[b2Key(W[0], x)], on = x === n ? ' on' : '';
      if (!o || !o0) return '<td class="r' + on + '"><span class="hint">계산 중…</span></td>'; if (o.err) return '<td class="r' + on + '"><span class="tag w">멈춤</span></td>';
      if (o.noBuy) return '<td class="r' + on + '" data-k="b2.no.' + w.k + '.' + x + '"><span class="tag w">못 삼</span><div class="hint" data-won="' + o.noBuy.short + '">' + eok(o.noBuy.short) + ' 부족</div></td>';
      if (i === 0) return '<td class="r' + on + (mins[x] === o.total ? ' best' : '') + '" data-won="' + o.total + '" data-k="b2.t.0.' + x + '">' + eok(o.total) + '</td>';
      var dv = o.total - o0.total; return '<td class="r' + on + (mins[x] === o.total ? ' best' : '') + '"><span class="gx-mb"><i class="' + (dv > 0 ? 'up' : 'dn') + '" style="width:' + Math.max(3, Math.abs(dv) / mxD * 100).toFixed(1) + '%"></i></span><span class="' + (dv > 0 ? 'up' : 'dn') + '" data-won="' + dv + '" data-k="b2.d.' + w.k + '.' + x + '">' + (dv > 0 ? '+ ' : dv < 0 ? '− ' : '') + eok(Math.abs(dv)) + '</span>' + (o.fund && o.fund.lend && x === n ? '<div class="hint">대여 ' + eok(o.fund.lend) + '</div>' : '') + '</td>'; }).join('') + '</tr>'; });
    h += '</tbody></table></div>';
    h += gxMore('b2n', '가정과 읽는 법 자세히', '<div class="gx-note">' + esc((G2K.filter(function (k) { return k[0] === e.kind; })[0] || G2K[2])[1] + ' 매입가 ' + eok(e.value) + (e.metro === false ? ' · 대도시 아님' : ' · 대도시(모름 = 대도시)') + ' · 넣은 대출 ' + eok(+e.debt || 0) + ' · 모자란 돈 = 은행 대출(연 ' + (S.loanRate === '' || S.loanRate == null ? 4 : +S.loanRate) + '%)' + (ltvPct() ? ' · 대출 한도 = 매입가의 ' + ltvPct() + '%(은행 대출 + 임대보증금) — 넘으면 못 삼' : '')) + '</div><div class="hint">테두리 = 시점별 최소 · 첫 줄 = 세액 합계, 아래 = 첫 줄 대비 · 사는 사람 돈 = 자금출처 카드 값 · 대여 한도 = 주주별 이익(대여금 × 4.6% × 지분) 1억 미만 최대(상증법 §45의5 · 상증령 §34의5)</div>');
    if (TAB === 2) p3Tick();
    return h + '</div>'; }
  function tabBar() { return '<div class="z-tab" id="zTab" role="tablist">' + [[1, '① 지금 모습'], [2, '② 사고팔기'], [3, '③ 절감 플랜']].map(function (t) { return '<button type="button" role="tab" data-act="tab" data-v="' + t[0] + '" aria-pressed="' + (TAB === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>'; }
  function tpOpen(n) { return '<div class="tp" data-tp="' + n + '"' + (TAB === n ? '' : ' style="display:none"') + '>'; }
  var SEC = {};
  function sexOf(p) { return p.sex === 'm' || /아버지|할아버지|남편/.test(p.name || '') ? '남' : '여'; }
  
  function growOf(P) { var w = 0, t = 0; (P.parts || []).forEach(function (z) { var k = z.kind, r = k === 'house' || k === 'officetel' || k === 'bldg' || k === 'land' ? rNum(S.gProp, 3) : k === 'cash' || k === 'ins' || k === 'ret' ? rCash() : k === 'listed' ? rInfl() : k === 'stock' || k === 'corp' ? rStk() : k === 'rcv' ? 0 : rNum(S.gOther, 3); w += z.v * r; t += z.v; });   
    return t > 0 ? Math.round(w / t * 100) / 100 : Math.max(rNum(S.gProp, 3), rCash(), rStk()); }
  function kids2Of(dec, sp) { if (!sp || (dec.rel !== 'me' && dec.rel !== 'spouse')) return null; var no = dec.rel === 'me' ? 'me' : 'spouse';   
    return S.people.filter(function (q) { return q.rel === 'child' && q.of !== no && (q.alive !== false || S.people.some(function (g) { return g.rel === 'grand' && g.of === q.id && g.alive !== false; })); }); }
  function dPlus(d0, t) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d0 || ''); if (!m) return ''; var d = new Date(Date.UTC(+m[1] + Math.max(0, Math.round(+t || 0)), +m[2] - 1, +m[3] + 1)), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getUTCFullYear() + '-' + z(d.getUTCMonth() + 1) + '-' + z(d.getUTCDate()); }   
  function growOwnOf(who) { var w = 0, t = 0; (R && R.assets || []).forEach(function (a) { var o = (a.owners || []).filter(function (x) { return x.who === who; })[0]; if (!o || !(a.value > 0)) return; var k = a.kind, v = a.value * (+o.pct || 0) / 100, r = k === 'house' || k === 'officetel' || k === 'bldg' || k === 'land' ? rNum(S.gProp, 3) : k === 'cash' ? rCash() : k === 'listed' ? rInfl() : k === 'stock' || k === 'corp' ? rStk() : rNum(S.gOther, 3); w += v * r; t += v; });
    return t > 0 ? Math.round(w / t * 100) / 100 : null; }
  function second(P, N) { N = N == null ? R.N : N; var H = P.heirs || {}, D = window.DEEP; if (!D || !D.second) return { ok: false, reason: '2차 상속 엔진(DEEP) 없음' };
    if (!P.inhIn) return { ok: false, reason: '1차 상속 입력 없음' };    if (!H.spouse) return { ok: false, reason: '피상속인 배우자 없음 — 2차 상속 없음' };
    var sp = personOf(H.spouse), pp = (P.people || []).filter(function (q) { return q.id === H.spouse; })[0], al = (P.alloc || {})[H.spouse] || 0, aSum = Object.keys(P.alloc || {}).reduce(function (t, k) { return t + P.alloc[k]; }, 0), dInh = Math.floor((P.debts || 0) * al / Math.max(1, aSum)), own = pp ? Math.max(0, pp.gross - al - Math.max(0, (pp.debt || 0) - dInh)) : 0;
    var kidsAges1 = (H.list || []).filter(function (x) { return !x.spouse; }).map(function (x) { var q = personOf(x.id); return q && q.age !== '' && q.age != null ? +q.age + N : 40; });
    var o = { in1: P.inhIn, date: P.dN, age: (+sp.age || 60) + N, sex: sexOf(sp), own: own, grow: growOf(P), kidsAges1: kidsAges1 };
    
    var dec = personOf(S.decedent) || {}, k2 = kids2Of(dec, sp); if (k2) { o.kids2 = k2.length; o.kidsAges1 = k2.map(function (q) { return q.age !== '' && q.age != null && q.alive !== false ? +q.age + N : 40; });
      if (!k2.length) return { ok: false, reason: '2차 상속인이 배우자 쪽 가족(부모·형제 등)이라 계산 안 함' };
      var kid = {}; k2.forEach(function (q) { kid[q.id] = 1; }); var p2 = (P.gifts || []).filter(function (g) { return g.from === H.spouse && kid[g.to] && g.amt > 0; }).map(function (g) { return { date: g.pd || dPlus(R.date, g.t), prior: Math.max(0, g.amt - (g.debt || 0)), priorBase: g.baseInc || 0, priorTax: g.calcInc || 0 }; }); if (p2.length) o.prior2 = p2; }
    else if (!(H.list || []).some(function (x) { return !x.spouse && (personOf(x.id) || {}).rel !== 'parent'; }) && +P.inhIn.kids === 0) return { ok: false, reason: '2차 상속인이 배우자 쪽 가족(부모·형제 등)이라 계산 안 함' };
    var gO = growOwnOf(H.spouse); if (gO != null) o.growOwn = gO; o.reGross = true;
    var k = JSON.stringify(o);
    if (!SEC[k]) { try { SEC[k] = D.second(o); SEC[k].own0 = own; SEC[k].growOwn = o.growOwn; SEC[k].kids2 = o.kids2; } catch (e) { SEC[k] = { ok: false, reason: String(e && e.message || e) }; } } return SEC[k]; }
  
  function payOf(P) { var D = window.DEEP, tax = g2Inh(P); if (!D || !D.pay || !P.inhIn || !(tax > 0)) return null;
    var sm = function (f) { return (P.parts || []).filter(f).reduce(function (a, z) { return a + z.v; }, 0); }, isR = function (z) { return z.kind === 'house' || z.kind === 'officetel' || z.kind === 'bldg' || z.kind === 'land'; };
    
    var PI = P.payIn || { fin: Math.max(0, +P.inhIn.financial || 0), finDebt: 0 }, fn = Math.max(0, +PI.fin || 0), lst = Math.min(fn, sm(function (z) { return z.kind === 'listed'; })), unl = sm(function (z) { return z.kind === 'stock' || z.kind === 'corp'; });
    var acqI = (P.lines || []).filter(function (l) { return l.id === 'acqI' && !l.ref; }).reduce(function (a, l) { return a + l.amt; }, 0), dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(P.dN || ''), due = dm ? new Date(Date.UTC(+dm[1], +dm[2] + 6, 0)).toISOString().slice(0, 10) : P.dN;
    var home = sm(function (z) { var a = R && R.assets ? R.assets.filter(function (x) { return x.id === z.id; })[0] : null; return z.kind === 'house' && a && a.live; });
    try { var r0 = D.pay({ tax: tax, estate: P.estate || 0, priorHeir: P.inhIn.priorHeir || 0, fin: fn - lst, finDebt: +PI.finDebt || 0, cashNoDebt: true, extra: acqI, listed: lst, re: sm(isR), sec: unl, unlisted: unl, home: home, in1: P.inhIn, date: due }), irX = +PI.irX || 0;
      if (r0 && PI.insRet > 0) { r0.cash = (r0.cash || 0) + irX; r0.short = Math.max(0, (r0.need != null ? r0.need : r0.tax) - r0.cash); r0.notes = (r0.notes || []).concat(['낼 수 있는 돈에 상속인이 받는 사망보험금·퇴직금 ' + eok(PI.insRet) + ' 포함(상속재산 몫은 예금과 같이 · 나머지 ' + eok(irX) + ' 더함)']); }   
      return r0; } catch (e) { return null; } }
  
  function keepSame(p, base) { return Math.abs(p.total - base.total) < 1 && (p.sents || []).some(function (x) { return x.auto && (x.how === 'keep' || x.how === 'inherit'); }) && (p.sents || []).every(function (x) { return !x.verb || x.verb === 'give' ? x.how === 'keep' || x.how === 'inherit' : false; }); }
  
  function xOf(P, N) { var o = { pay: null, yu: [], sec: null }; if (!P) return o;
    try { var py = payOf(P); if (py && py.short > 0) o.pay = { tax: py.tax, acq: py.extra || 0, need: py.need != null ? py.need : py.tax, cash: py.cash, short: py.short, notes: (py.notes || []).slice(), inst: py.inst ? (py.inst.ok ? '연부연납 : 최대 ' + py.inst.maxYears + '년 · 신고기한 때 ' + eok(py.inst.first) + ' · 가산금 합 ' + eok(py.inst.interest) : '연부연납 : ' + (py.inst.reason || '안 됨')) : '', instN: py.inst && py.inst.notes || [], mul: py.mul ? '물납 : ' + (py.mul.ok ? '요건 충족 · 한도 ' + eok(py.mul.limit) : '요건 안 됨') + ' — ' + py.mul.req.map(function (q) { return (q.ok ? '○ ' : '× ') + q.t + '(' + q.v + ')'; }).join(' / ') : '', law: py.law };
      (P.yuryu && P.yuryu.rows || []).forEach(function (r) { if (r.short > 0) o.yu.push({ who: r.id, short: r.short, yu: r.yu, got: r.got }); }); o.yuB = P.yuryu ? P.yuryu.base : 0; o.yuInc = !!(P.yuryu && P.yuryu.incorp);
      var sc = second(P, N); if (sc && sc.ok && sc.cur) { var i2 = inst2(sc.cur.tax2, sc.d2), i1 = P.inst && P.inst.inh ? P.inst.inh.interest : 0; o.sec = { tax2: sc.cur.tax2 + i2, int2: i2 || undefined, tax1: sc.cur.tax1, sum12: sc.cur.total + i2 + i1, all: P.total + sc.cur.tax2 + i2, years: sc.years, d2: sc.d2, who: P.heirs.spouse }; }    if (sc.best && sc.best.total < sc.cur.total - 0.5) { o.sec.bAmt = sc.best.amt; o.sec.bSave = sc.cur.total - sc.best.total; o.sec.bCur = sc.cur.amt; }    } catch (e) { if (window.console) console.warn(e); }
    return o; }
  
  function instOn() { return !!(window.ISV && window.ISV.R && window.ISV.R.storyInst); }
  function fdl6(d) { var m = /^(\d{4})-(\d{2})/.exec(d || ''); if (!m) return null; var y = +m[1], mo = +m[2] + 6; y += Math.floor((mo - 1) / 12); mo = (mo - 1) % 12 + 1; return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + new Date(Date.UTC(y, mo, 0)).getUTCDate()).slice(-2); }
  var INST2 = {};
  function inst2(tax, d2) { if (!instOn() || !(tax > 2e7) || !window.IGTC || !IGTC.installment) return 0; var dl = fdl6(d2); if (!dl) return 0; var k = tax + '|' + dl; if (INST2[k] == null) { try { var q = IGTC.installment({ tax: tax, kind: 'inh', date: dl }); INST2[k] = q && q.ok ? q.interest : 0; } catch (e) { INST2[k] = 0; } } return INST2[k]; }
  function secTxt(x, k) { return x && x.sec ? '2차 상속세(' + esc(nm(x.sec.who)) + ' 사망 때 · ' + x.sec.years + '년 뒤' + (x.sec.int2 ? ' · 연부연납 가산금 ' + eok(x.sec.int2) + ' 포함' : '') + ') <b data-won="' + x.sec.tax2 + '" data-k="' + k + '.tax2">' + eok(x.sec.tax2) + '</b>' + (x.sec.bSave > 0 ? ' · 1차·2차 합이 가장 적은 배우자 몫 <b data-won="' + x.sec.bAmt + '" data-k="' + k + '.spB">' + eok(x.sec.bAmt) + '</b>(지금 ' + eok(x.sec.bCur) + ') → 가족 전체 <b data-won="' + x.sec.bSave + '" data-k="' + k + '.spS">' + eok(x.sec.bSave) + '</b> 줄어듦' : '') : ''; }
  function xWarn(x, key) { if (!x) return ''; var h = '';
    if (x.pay) h += '<div class="ex xw" data-xw="pay"><b>상속세 낼 현금 부족</b> — 상속세 ' + eok(x.pay.tax) + (x.pay.acq > 0 ? ' + 상속 취득세 ' + eok(x.pay.acq) + ' = ' + eok(x.pay.need) : '') + ' 중 예금·상장주식으로 낼 수 있는 돈 ' + eok(x.pay.cash) + ' → <b data-won="' + x.pay.short + '" data-k="' + key + '.payShort">' + eok(x.pay.short) + '</b> 부족' +
      '<details class="gx-more" data-open="' + key + 'pay"' + (OPEN[key + 'pay'] ? ' open' : '') + '><summary>연부연납·물납 자세히</summary><div class="mb"><ul class="ls">' + [x.pay.inst].concat(x.pay.instN, [x.pay.mul], x.pay.notes).filter(Boolean).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul><div class="hint">' + esc(x.pay.law || '') + '</div></div></details></div>';
    if (x.yu.length) h += '<div class="ex xw" data-xw="yu"><b>유류분</b> <span class="tag g">추정 · 민법</span> — ' + x.yu.map(function (z) { return esc(nm(z.who)) + ' 유류분 <b data-won="' + z.short + '" data-k="' + key + '.yu.' + esc(z.who) + '">' + eok(z.short) + '</b> 부족(추정)'; }).join(' / ') + ' — 다툼이 생길 수 있음<div class="hint">유류분 = 법정상속분 × 1/2(직계존속 1/3) × 기초재산 ' + eok(x.yuB) + '(상속개시 때 재산 + 증여재산(상속개시 때 값) − 채무 · 민법 §1112, §1113, §1114, §1118) · 받는 몫 = 받은 증여 + 지정받은 몫 + 구체적 상속분 − 채무 분담(민법 §1008 · 대법원 2017다235791) · 세금 합과 순위에 안 넣음' + (x.yuInc ? ' · 증여한 주식은 넣음, 대가 받고 넘긴 몫은 안 넣음' : '') + '</div></div>';
    return h; }
  function secondBox(P, two) { var r = second(P), key = 'inh2', body;
    if (!r.ok) body = '<div class="hint">' + esc(r.reason) + '</div>';
    else { var c = r.cur, b = r.best, sp = personOf(P.heirs.spouse), same = Math.abs(c.tax1 - (!P.inh ? 0 : P.inh.payable10 != null ? P.inh.payable10 : P.inh.payableTax)) < 1;
      var tr = function (k, v, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + k + '</td><td class="r nw">' + v + '</td></tr>'; };
      body = '<table class="st2"><tbody>' + tr('2차 상속개시', r.years + '년 뒤(' + esc(r.d2) + ') · ' + esc(pn(sp)) + ' 사망 가정') + tr('1차 때 ' + esc(pn(sp)) + ' 실제 상속분', eok(c.amt)) + tr('1차 배우자상속공제', eok(c.spDed)) + tr('1차 상속세', eok(c.tax1)) +
        tr('2차 상속재산<div class="hint">(배우자 몫 − 1차 상속세 중 배우자 몫 + 배우자 본인 재산 ' + eok(r.own) + ') × 오름 ' + r.grow + '%/년</div>', eok(c.est2)) + (c.reCredit ? tr('단기재상속 세액공제(§30)', eok(c.reCredit)) : '') + tr('2차 상속세', eok(c.tax2)) + tr('1차 + 2차 합', eok(c.total), 'sum') +
        (b && b.total < c.total - 0.5 ? tr('배우자 실제 상속분 조정 : ' + eok(b.amt) + '일 때<div class="hint">' + (b.amt < 5e8 ? '배우자상속공제는 최소 5억(§19④) · ' : '') + '0 ~ 법정상속분을 훑은 최소 · 1차 ' + eok(b.tax1) + ' + 2차 ' + eok(b.tax2) + '</div>', eok(b.total) + ' <span class="dn">▼' + eok(c.total - b.total) + '</span>') : tr('배우자 몫 조정', '지금 나눔이 1차 + 2차 합 최소')) + '</tbody></table>' +
        (same ? '' : '<div class="ex">1차 상속세가 위 표와 다름 — 확인 필요(2차 엔진은 배우자 실제 상속분을 따로 훑음)</div>') +
        '<details><summary>2차 계산 가정</summary><ul class="ls">' + r.notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '<li>배우자 본인 재산 ' + eok(r.own0) + ' = 사람별 재산 − 1차 상속 몫 − 본인 대출·보증금(더하기·빼기만) · 오름률 = 1차에 받은 몫은 연 ' + r.grow + '%(1차 상속재산 구성으로 가중평균), 배우자 본인 재산은 연 ' + (r.growOwn != null ? r.growOwn : r.grow) + '%(본인 재산 구성으로 가중평균)</li>' + (r.kids2 != null ? '<li>2차 상속인 = ' + esc(pn(sp)) + '의 자녀 ' + r.kids2 + '명(민법 §1000①1호)</li>' : '') + '<li>단기재상속 세액공제의 재상속분 = 받은 재산가액(채무 빼기 전) − 낸 1차 상속세(상증법 §30②1호)</li><li>2차 때 세법 = 올해 세법 그대로 · 배우자가 그 사이 쓰는 돈, 번 돈, 다시 하는 증여는 안 봄</li></ul></details>'; }
    return '<details class="more" data-open="' + key + '"' + (OPEN[key] ? ' open' : '') + '><summary>2차 상속(' + esc(P.heirs && P.heirs.spouse ? pn(personOf(P.heirs.spouse)) : '배우자') + ' 사망 때) — 참고, 총부담 밖<small>' + esc(two ? P.name : '현행 유지') + ' 기준 · 1차 + 2차 합산, 단기재상속 세액공제, 배우자 몫 조정</small></summary><div class="mb">' + body + '</div></details>'; }
  function fillAuto() { if (!R) return;
    document.querySelectorAll('[data-auto]').forEach(function (el) { el.textContent = ''; });
    R.plans.slice(1).forEach(function (p, pi) { (p.sents || []).forEach(function (x, j) { var el = document.querySelector('[data-auto="' + pi + '.' + j + '"]');
      if (el && (x.auto || x.whenAuto || x.how === 'incorp')) el.textContent = '→ 자동 추천 : ' + methodTxt(x, R.MN); }); }); }

  function openLens(ix) {
    var P = R.plans[SEL], l = P.lines[ix]; if (!l) return; SHEET = null; SHEET_LAST = null;
    var st = Array.isArray(l.lens) ? l.lens : l.lens && typeof l.lens === 'object' ? Object.keys(l.lens).filter(function (k) { return /^\d+$/.test(k); }).map(function (k) { return l.lens[k]; }) : [];
    var h = '<h3>' + esc(l.tax) + ' — ' + esc(nm(l.who)) + '</h3><div class="hint">' + esc(lineWhen(l, P)) + (l.note ? ' · ' + esc(l.note) : '') + '</div>';
    h += '<div class="st"><span>엔진 값</span><span class="vv">' + won(l.amt) + '</span>' + (l.law ? '<span class="lw">' + esc(l.law) + '</span>' : '') + '</div>';
    st.forEach(function (x) { var v = x.v; h += '<div class="st"><span>' + esc(x.n || x.k || '') + '</span><span class="vv">' + esc(typeof v === 'number' ? won(v) : v) + '</span>' + (x.law || x.s ? '<span class="lw">' + esc([x.law, x.s].filter(Boolean).join(' · ')) + '</span>' : '') + '</div>'; });
    if (!st.length) h += '<div class="hint" style="margin-top:8px">단계 없음 — 해마다 낸 보유세를 더한 엔진 합계(재산세 + 종부세, 사람별·해별로 합산 · 종부세법 §7)</div>';
    h += '<div class="row" style="margin-top:10px"><button class="btn acc" id="lensX">닫기</button></div>';
    $('lens').innerHTML = h; $('lensBg').classList.add('on'); $('lensX').onclick = closeLens; }
  function closeLens() { SHEET = null; SHEET_LAST = null; $('lensBg').classList.remove('on'); }

  
  function setPath(path, val) { var ks = path.split('.'), o = S; for (var i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = {}; o = o[ks[i]]; } o[ks[ks.length - 1]] = val; }
  function readVal(el) { var t = el.getAttribute('data-t');
    if (t === 'bool') return el.checked;
    if (t === 'tri') return el.value === 'y' ? true : el.value === 'n' ? false : '';
    if (t === 'when') return el.value === '' ? '' : el.value === 'inherit' ? 'inherit' : +el.value;
    if (t === 'eok') { if (String(el.value).trim() === '') return ''; var v = parseFloat(String(el.value).replace(/,/g, '')); return isFinite(v) ? Math.round(v * EOK) : ''; }
    if (t === 'num') return el.value === '' ? '' : +el.value;
    if (t === 'ymd') return ymd(el.value);
    if (el.type === 'number') return el.value === '' ? '' : +el.value;
    return el.value; }
  
  function onEdit(e) { var el = e.target, p = el.getAttribute && el.getAttribute('data-p');
    var sv = el.getAttribute && el.getAttribute('data-slv'); if (sv) { var sa = astOf(sv); if (!sa) return; var ve = sl2v(el.value); if (ve >= 100 && +sa.value / EOK > 100 && e.type === 'input') return; sa.value = ve > 0 ? Math.round(ve * EOK) : ''; var tx = el.parentNode.querySelector('[data-slt]'); if (tx) tx.value = eokIn(sa.value);
      if (e.type === 'change') { var kp = SHEET; renderInp(); SHEET = kp; } soon(); return; }
    var shk = el.getAttribute && el.getAttribute('data-share'); if (shk) { if (e.type !== 'change') return; var key = el.getAttribute('data-k'), arr = shk === 'hold' ? (personOf(key) || {}).holders : (astOf(key) || {}).owners; if (arr) setShare(arr, el.getAttribute('data-who'), el.value, shk + key); if (shk === 'hold' && Array.isArray(S.recv)) { S.recvLink = true; S.recvPct = null; } renderInp(); recalc(); return; }
    if (el.getAttribute && el.getAttribute('data-slt') && e.type === 'input') { var rg = el.closest('.slv'); rg = rg && rg.querySelector('[data-slv]'); if (rg) rg.value = v2sl(parseFloat(String(el.value).replace(/,/g, '')) || 0); }
    if (el.name === 'dec') { if (e.type === 'change') { S.decedent = el.getAttribute('data-dec'); renderInp(); recalc(); } return; }
    if (!p) return; if (/^plans\./.test(p)) S.goal = 'custom'; setPath(p, readVal(el));
    var mSv = /^assets\.(\d+)\.(sv\.|shares$|acqPer$|acq$|value$)/.exec(p); if (mSv && S.assets[+mSv[1]]) svLive(S.assets[+mSv[1]]);
    if (e.type === 'change') { fixAfter(p); var keepSheet = SHEET; if (!(el.getAttribute('data-re') || el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio')) SHEET = null; renderInp(); SHEET = keepSheet; }
    soon(); }
  
  function svLive(a) { if (a.kind !== 'stock') return; svSync(a); var id = a.id, q = function (s) { return document.querySelector('#lens [' + s + '="' + id + '"]'); };
    var o = q('data-svout'); if (o) o.innerHTML = svOut(a); var t = q('data-svacq'); if (t) t.innerHTML = svAcqTxt(a);
    var on = !!(a.sv && a.sv.on), rg = q('data-slv'), tx = q('data-slt'), top = q('data-svtop');
    if (rg) { rg.disabled = on; rg.value = v2sl(+a.value / EOK || 0); var w = rg.closest('.slv'); if (w) w.classList.toggle('off', on); }
    if (tx) { tx.disabled = on; if (document.activeElement !== tx) tx.value = eokIn(a.value); }
    var bh = on ? '<b>주식 평가액 반영 : ' + eok(a.value) + ' · 위 시가 대신</b><small>적어 둔 시가 ' + (+a.sv.mkt > 0 ? eok(a.sv.mkt) : '없음') + ' · 「추가 기입」 평가 칸을 비우면 다시 그 값</small>' : '';
    if (on && !top && rg) { var d = document.createElement('div'); d.className = 'svr'; d.setAttribute('data-svtop', id); d.innerHTML = bh; rg.closest('.slv').parentNode.insertBefore(d, rg.closest('.slv')); }
    else if (on && top) top.innerHTML = bh; else if (!on && top) top.remove(); }
  function newSent(verb, pi) { var fr = S.decedent, a0 = S.assets[0] ? S.assets[0].id : '';
    var x = { verb: verb, from: fr, items: a0 ? [{ asset: a0 }] : [], to: [], when: verb === 'give' || verb === 'incorp' ? '' : 0 };
    if (verb === 'give' || verb === 'incorp') x.to.push({ who: firstTo(fr) });
    if (verb === 'buy') { x.items = []; x.buy = { id: uid('B'), kind: 'bldg', name: '산 상가', value: 10 * EOK }; }
    if (verb === 'hold') x.years = 5;
    if (verb === 'rent') x.rent = 0.5 * EOK;
    return x; }
  function fixAfter(p) { var m = /^people\.(\d+)\.rel$/.exec(p); if (m) { var q = S.people[+m[1]]; if (q.rel === 'child') q.of = q.of || 'both'; if ((q.rel === 'grand' || q.rel === 'inlaw')) { var k = S.people.filter(function (x) { return x.rel === 'child'; })[0]; q.of = k ? k.id : null; }
      if (q.rel === 'corp') { q.age = ''; q.holders = q.holders || []; } if (!q.name || RN[q.name] || /^(자녀|손주|부모|배우자|법인|형제자매|그 밖|사위·며느리)/.test(q.name)) q.name = RN[q.rel]; }
    var v = /^plans\.(\d+)\.sents\.(\d+)\.verb$/.exec(p); if (v) { var pl = S.plans[+v[1]], old = pl.sents[+v[2]], nx = newSent(old.verb, +v[1]); nx.from = old.from; if (old.items && old.items.length && old.verb !== 'buy') nx.items = old.items; pl.sents[+v[2]] = nx; } }
  function onClick(e) { var b = e.target.closest ? e.target.closest('[data-act],[data-sel],[data-lens]') : null; if (!b) { if (e.target === $('lensBg')) closeLens(); return; }
    if (b.hasAttribute('data-sel')) { SEL = +b.getAttribute('data-sel'); SELUSER = true; renderRes(); return; }
    if (b.hasAttribute('data-lens')) { openLens(+b.getAttribute('data-lens')); return; }
    var a = b.getAttribute('data-act'), i = +b.getAttribute('data-i'), j = +b.getAttribute('data-j'), k = +b.getAttribute('data-k');
    var v = b.getAttribute('data-v'), aid = b.getAttribute('data-a'), as = aid ? astOf(aid) : null;
    if (a === 'person') { openSheet('person:' + b.getAttribute('data-pid')); return; }
    if (a === 'sh') { openSheet(v); return; }
    if (a === 'shX') { closeSheet(); return; }
    if (a === 'dec2') { S.decedent = v; SELUSER = false; }
    
    if (a === 'tab' || (a === 'gate')) { TAB = +v || 1; if (TAB === 2) { S.g2 = S.g2 || { open: false, evs: [] }; S.g2.open = true; if (!S.g2.evs.length) S.g2.evs.push(g2ExFit(Object.assign(g2New('buy'), { ex: true }))); recalc(); } else renderRes(); var rs = $('res'); if (rs && rs.getBoundingClientRect().top < 0) rs.scrollIntoView({ block: 'start' }); return; }
    if (a === 'p3N') { S.p3 = S.p3 || {}; S.p3.n = +v; renderRes(); return; }
    if (a === 'p3How') { S.p3 = S.p3 || {}; S.p3.how = v || ''; S.p3.mode = 'cust'; S.p3.tab = ''; renderRes(); return; }
    if (a === 'ptOpen') { PT_OPEN = !PT_OPEN; renderRes(); return; }   
    if (a === 'p3Two') { S.p3 = S.p3 || {}; S.p3.two = !p3TwoPref(); renderRes(); save(); return; }   
    if (a === 'p3Mode') { S.p3 = S.p3 || {}; S.p3.mode = v === 'cust' ? 'cust' : 'opt'; S.p3.tab = ''; renderRes(); return; }   
    if (a === 'p3Tab') { S.p3 = S.p3 || {}; S.p3.tab = v === 'cust' ? 'cust' : 'opt'; renderRes(); return; }   
    if (a === 'p3Kind') { S.p3 = S.p3 || {}; S.p3.kind = v; S.p3.how = ''; renderRes(); return; }   
    if (a === 'p3Fb') { S.p3 = S.p3 || {}; S.p3.fb = v || 'each'; renderRes(); return; }   
    if (a === 'p3Pct') { S.p3 = S.p3 || {}; S.p3.pct = +v || 100; renderRes(); return; }
    if (a === 'gateOld') { if (v === '3') { var g3 = $('cG3'); if (g3) g3.scrollIntoView({ behavior: 'smooth' }); return; } S.g2 = S.g2 || { open: false, evs: [] }; S.g2.open = !S.g2.open; if (S.g2.open && !S.g2.evs.length) S.g2.evs.push(g2ExFit(Object.assign(g2New('buy'), { ex: true }))); recalc(); if (S.g2.open) { var g2 = $('cG2'); if (g2) g2.scrollIntoView({ behavior: 'smooth' }); } return; }
    if (a === 'g2Add') { S.g2 = S.g2 || { open: true, evs: [] }; S.g2.evs.push(g2New(v)); recalc(); return; }
    if (a === 'g2Rm' && S.g2) { S.g2.evs.splice(+b.getAttribute('data-ev'), 1); recalc(); return; }   
    if (a === 'g2Verb' && S.g2 && S.g2.evs[k]) { S.g2.evs[k].verb = v; g2Fix(S.g2.evs[k]); recalc(); return; }
    if (a === 'g3A') { S.g3 = S.g3 || { off: {} }; S.g3.off = S.g3.off || {}; S.g3.off[v] = !S.g3.off[v]; SELUSER = false; recalc(); return; }
    if (a === 'pick') { closeSheet(); undoKeep('예시 가족으로 바꿨어요 · 방금 입력은'); pick(v); undoShow(); scrollTo(0, 0); return; }
    if (a === 'blank2') { closeSheet(); undoKeep('입력을 모두 지웠어요'); toBlank(); undoShow(); return; }
    if (a === 'addSp') addPerson('spouse');
    if (a === 'kidsN') { var n = +v; while (kidsL().length < n) addPerson('child');
      while (kidsL().length > n) { var c = kidsL()[kidsL().length - 1]; grandsOf(c.id).forEach(function (g) { rmPerson(g.id); }); rmPerson(c.id); } closeSheet(); }
    if (a === 'grandN') { var of = b.getAttribute('data-of'), m = +v; while (grandsOf(of).length < m) addPerson('grand', of); while (grandsOf(of).length > m) { var G = grandsOf(of); rmPerson(G[G.length - 1].id); } if (/^grand:/.test(SHEET || '')) closeSheet(); }
    if (a === 'addP2') { var q = addPerson(v); SHEET = 'person:' + q.id; }
    if (a === 'rmP2') { var rp = personOf(v); if (rp) { undoKeep(pn(rp) + ' 뺐어요', true); setTimeout(undoShow, 0); if (rp.rel === 'child') grandsOf(rp.id).forEach(function (g) { rmPerson(g.id); }); rmPerson(rp.id); } closeSheet(); }
    if (a === 'addA2') { var na = { id: uid('a'), kind: 'house', name: KN.house, value: '', owners: [{ who: S.decedent || 'me', pct: 100 }] }; S.assets.push(na); SHEET = 'asset:' + na.id; }
    if (a === 'kindG2') { var gk = KG.filter(function (z) { return z[0] === b.getAttribute('data-g'); })[0]; if (gk && gk[2].indexOf(as.kind) < 0) { var auto = !as.name || as.name === KN[as.kind] || /^(주택|오피스텔|상가·건물|토지|현금·예금|상장주식|비상장 회사 주식|법인 지분|사망보험금|퇴직금\(사망 때\))( \d+)?$/.test(as.name); var num = (/ (\d+)$/.exec(as.name || '') || [])[1], wasIR = isIR(as); as.kind = gk[2][0]; if (auto) as.name = KN[as.kind] + (num ? ' ' + num : '');
      if (isIR(as) && !wasIR) as.owners = (as.owners || []).filter(function (o) { return o.who !== S.decedent; }); else if (!isIR(as) && wasIR && !(as.owners || []).length) as.owners = [{ who: S.decedent || 'me', pct: 100 }]; } }   
    if (a === 'own2') { var sp = spouseP(); as.owners = v === 'half' ? [{ who: 'me', pct: 50 }, { who: sp.id, pct: 50 }] : [{ who: v, pct: 100 }]; SPLIT[as.id] = false; }
    if (a === 'split') { SPLIT[v] = !SPLIT[v]; var sa = astOf(v); if (SPLIT[v] && sa && (sa.owners || []).length < 2) { var other = (spouseP() || S.people.filter(function (x) { return x.id !== 'me' && x.rel !== 'corp'; })[0]); if (other) sa.owners = [{ who: (sa.owners[0] || { who: 'me' }).who, pct: 50 }, { who: other.id === (sa.owners[0] || {}).who ? 'me' : other.id, pct: 50 }]; } }
    if (a === 'val') { as.value = +v * EOK; closeSheet(); }
    if (a === 'own3' && as) { as.owners = toggleOw(as.owners, v); if (!as.owners.length && !isIR(as)) as.owners = [{ who: v, pct: 100 }]; }
    if (a === 'hold3') { var hc = personOf(b.getAttribute('data-c')); if (hc) { if (Array.isArray(S.recv)) { var T = goalTargets().slice(); setRecv(T.indexOf(v) >= 0 ? T.filter(function (x) { return x !== v; }) : T.concat([v])); } else hc.holders = toggleOw(hc.holders, v, true); } }
    if (a === 'rmA2') { undoKeep(((as && as.name) || '재산') + ' 뺐어요', true); rmAsset(aid); closeSheet(); setTimeout(undoShow, 0); }
    
    if (a === 'rgM' && as) as.metro = v === 'y' ? true : v === 'n' ? false : '';   
    if (a === 'rgA' && as) as.adj = v === 'y';
    if (a === 'svRe' && as) { as.sv = as.sv || {}; as.sv.re = v; svSync(as); }
    if (a === 'bizK' && as) { var bk = as.bizInh = as.bizInh || {}, yOn = +bk.years > 0, inhOn = yOn && bk.inh !== false;
      if (v === 'inh') { if (inhOn) { bk.inh = false; if (!bk.gift) bk.years = ''; } else { bk.inh = true; if (!yOn) bk.years = 10; } }
      if (v === 'gift') { if (bk.gift) { bk.gift = false; if (bk.inh === false) bk.years = ''; } else { bk.gift = true; if (!yOn) { bk.years = 10; bk.inh = false; } } } }
    
    var pid = b.getAttribute('data-pid'), pz = pid ? (S.past || []).filter(function (z) { return z.id === pid; })[0] : null;
    if (a === 'addPast') { if (!S.past) S.past = []; var K0 = S.people.filter(function (q) { return q.rel === 'child'; })[0] || S.people.filter(function (q) { return q.rel !== 'corp' && q.id !== S.decedent; })[0]; var np = { id: uid('g'), from: S.decedent, to: K0 ? K0.id : '', date: agoDate(3), amount: '' }; S.past.push(np); SHEET = 'past:' + np.id; }
    if (a === 'pTo' && pz) pz.to = v;
    if (a === 'pAmt' && pz) pz.amount = Math.round(+v * EOK);
    if (a === 'pAgo' && pz) pz.date = agoDate(+v);
    if (a === 'rmPast' && pz) { S.past.splice(S.past.indexOf(pz), 1); closeSheet(); }
    if (a === 'goal2') { S.goal = v === 'giveG' ? 'give' : v; if (v === 'give') S.gTo = false; if (v === 'giveG') S.gTo = true; SELUSER = false; closeSheet(); }
    if (/^(addPl|rmPl|addS|rmS|addI|rmI|addT|rmT)$/.test(a)) S.goal = 'custom';
    if (a === 'goal') { S.goal = b.getAttribute('data-g'); SELUSER = false; }
    if (a === 'kindG') { var gk = KG.filter(function (z) { return z[0] === b.getAttribute('data-g'); })[0], as = S.assets[i]; if (gk && gk[2].indexOf(as.kind) < 0) { var auto = !as.name || as.name === KN[as.kind]; as.kind = gk[2][0]; if (auto) as.name = KN[as.kind]; } }
    
    if (a === 'own') { var wv = b.getAttribute('data-who'), cur = (S.assets[i].owners || []).map(function (o) { return o.who; });
      cur = cur.indexOf(wv) >= 0 ? cur.filter(function (x) { return x !== wv; }) : cur.concat([wv]); if (!cur.length) cur = [wv];
      var n = cur.length, base = Math.floor(1000 / n) / 10; S.assets[i].owners = cur.map(function (w, k) { return { who: w, pct: k === n - 1 ? Math.round((100 - base * (n - 1)) * 10) / 10 : base }; }); }
    if (a === 'addP') addPerson(b.getAttribute('data-rel'), b.getAttribute('data-of'));
    if (a === 'rmP') rmPerson(S.people[i].id);
    if (a === 'gTo') S.gTo = !S.gTo;
    if (a === 'addH') S.people[i].holders.push({ who: firstTo('me'), pct: 50 });
    if (a === 'rmH') S.people[i].holders.splice(j, 1);
    if (a === 'addA') { var kd = b.getAttribute('data-kind'); S.assets.push({ id: uid('a'), kind: kd, name: KN[kd], value: 5 * EOK, owners: [{ who: S.decedent || 'me', pct: 100 }] }); }
    if (a === 'rmA') { var aid = S.assets[i].id; S.assets.splice(i, 1); S.plans.forEach(function (pl) { pl.sents.forEach(function (x) { x.items = x.items.filter(function (t) { return t.asset !== aid; }); }); pl.sents = pl.sents.filter(function (x) { return x.items.length || x.verb === 'buy'; }); }); }
    if (a === 'addO') S.assets[i].owners.push({ who: (S.people[1] || S.people[0]).id, pct: 50 });
    if (a === 'rmO') S.assets[i].owners.splice(j, 1);
    if (a === 'addPl') S.plans.push({ name: '안 ' + (S.plans.length + 1), sents: [] });
    if (a === 'rmPl') S.plans.splice(i, 1);
    if (a === 'addS') { var vb = b.getAttribute('data-verb') || 'give'; if (vb !== 'buy' && !S.assets.length) { alert('재산을 먼저 넣어 주세요'); return; } S.plans[i].sents.push(newSent(vb, i)); }
    if (a === 'rmS') S.plans[i].sents.splice(j, 1);
    if (a === 'addI') S.plans[i].sents[j].items.push({ asset: S.assets[0] ? S.assets[0].id : '' });
    if (a === 'rmI') S.plans[i].sents[j].items.splice(k, 1);
    if (a === 'addT') S.plans[i].sents[j].to.push({ who: firstTo(S.plans[i].sents[j].from) });
    if (a === 'rmT') S.plans[i].sents[j].to.splice(k, 1);
    renderInp(); recalc(); }
  
  function addPerson(rel, of) { var q = { id: uid('p'), rel: rel, name: RN[rel], age: rel === 'corp' ? '' : rel === 'child' ? 35 : rel === 'grand' ? 10 : rel === 'parent' ? 85 : rel === 'spouse' ? 62 : 45 };
    if (rel === 'child') q.of = 'both'; if (rel === 'grand' || rel === 'inlaw') { var kk = S.people.filter(function (x) { return x.rel === 'child'; })[0]; q.of = of || (kk ? kk.id : null); }
    if (rel === 'corp') q.holders = S.people.filter(function (x) { return x.rel === 'child'; }).map(function (x, _, L) { return { who: x.id, pct: Math.round(1000 / L.length) / 10 }; });
    if (rel === 'spouse' && S.people.some(function (x) { return x.rel === 'spouse'; })) { q.rel = 'other'; q.name = '전 배우자'; }
    else if (rel === 'spouse') { var mq = S.people.filter(function (x) { return x.rel === 'me'; })[0]; if (mq && mq.name === '아버지') { q.name = '어머니'; q.sex = 'f'; } else if (mq && mq.name === '어머니') { q.name = '아버지'; q.sex = 'm'; } }
    else { var same = S.people.filter(function (x) { return x.rel === rel; }).length, ORD = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째'];
      if (rel === 'child') q.name = ORD[same] || '자녀' + (same + 1); else if (same) q.name = RN[rel] + (same + 1); }
    S.people.push(q); return q; }
  function rmPerson(id) { var i = S.people.map(function (p) { return p.id; }).indexOf(id); if (i < 0) return; S.people.splice(i, 1); if (S.decedent === id) S.decedent = 'me';
    S.assets.forEach(function (x) { x.owners = (x.owners || []).filter(function (o) { return o.who !== id; }); });
    S.people.forEach(function (x) { if (x.holders) x.holders = x.holders.filter(function (o) { return o.who !== id; }); });
    if (Array.isArray(S.recv)) S.recv = S.recv.filter(function (w) { return w !== id; }); if (S.recvPct) S.recvPct = S.recvPct.filter(function (o) { return o.who !== id; });
    if (S.past) S.past = S.past.filter(function (z) { return z.to !== id && z.from !== id; });
    S.plans.forEach(function (pl) { pl.sents = pl.sents.filter(function (x) { return x.from !== id; }); pl.sents.forEach(function (x) { x.to = x.to.filter(function (t) { return t.who !== id; }); if (!x.to.length && (x.verb === 'give' || x.verb === 'incorp')) x.to.push({ who: firstTo(x.from) }); }); }); }
  function firstTo(from) { var c = S.people.filter(function (p) { return p.id !== from && p.rel === 'child'; })[0] || S.people.filter(function (p) { return p.id !== from && p.rel !== 'corp'; })[0] || S.people[0]; return c.id; }

  function pick(id) { SAMPLE_ID = id; var f = SAMPLES.filter(function (x) { return x.id === id; })[0]; S = f ? fromSample(f) : blank(); SEL = 0; SELUSER = false; R = null; renderInp(); recalc(); }
  function toBlank() { SAMPLE_ID = ''; S = blank(); SEL = 0; SELUSER = false; R = null; SPLIT = {}; renderInp(); recalc(); scrollTo(0, 0); }
  
  var UNDO = null, UNDO_T = null;
  function undoKeep(label, always) { UNDO = null; if (!S || (!always && !S.assets.length)) return; try { UNDO = { S: clone(S), id: SAMPLE_ID, label: label }; } catch (e) { UNDO = null; } }
  function undoHide() { clearTimeout(UNDO_T); var el = $('undoBar'); if (el) el.classList.remove('on'); }
  function undoShow() { if (!UNDO) return; var el = $('undoBar'); if (!el) { el = document.createElement('div'); el.id = 'undoBar'; el.setAttribute('role', 'status'); document.body.appendChild(el);
      el.addEventListener('click', function (e) { if (e.target.closest('[data-undo]')) undoDo(); else if (e.target.closest('[data-undox]')) { UNDO = null; undoHide(); } }); }
    el.innerHTML = '<span>' + esc(UNDO.label) + '</span><button type="button" data-undo="1">되돌리기</button><button type="button" data-undox="1" aria-label="닫기">×</button>'; el.classList.add('on'); clearTimeout(UNDO_T); UNDO_T = setTimeout(function () { UNDO = null; undoHide(); }, 12000); }
  function undoDo() { if (!UNDO) return; S = UNDO.S; SAMPLE_ID = UNDO.id; UNDO = null; undoHide(); SEL = 0; SELUSER = false; R = null; renderInp(); recalc(); }

  function init() {
    if (!load()) { SAMPLE_ID = ''; S = blank(); }
    renderInp(); recalc();
    $('goRes').onclick = function () { $('res').scrollIntoView({ behavior: 'smooth' }); };
    var gr = function () { var t = $('res').getBoundingClientRect().top; $('goRes').style.visibility = t < innerHeight * 0.9 ? 'hidden' : 'visible'; }; addEventListener('scroll', gr, { passive: true }); addEventListener('resize', gr); setTimeout(gr, 50);
    $('blank').onclick = function () { closeSheet(); undoKeep('입력을 모두 지웠어요'); toBlank(); undoShow(); };
    document.addEventListener('toggle', function (e) { var k = e.target && e.target.getAttribute && e.target.getAttribute('data-open'); if (k) OPEN[k] = e.target.open; }, true);
    document.addEventListener('input', function (e) { var rk = e.target.getAttribute && e.target.type === 'range' && e.target.getAttribute('data-rt'); if (rk) { var bx = e.target.closest('.rt'), put = function (el) { var em = el.parentNode.querySelector('.rt-h em'); if (em) em.textContent = '연 ' + el.value + '%'; }; put(e.target); if (rk === 'all' && bx) [].forEach.call(bx.querySelectorAll('input[data-rt]'), function (x) { x.value = e.target.value; put(x); }); return; }
      if (e.target.getAttribute && e.target.getAttribute('data-act3') && e.target.type === 'range') { var lb = e.target.parentNode.querySelector('.gx-slh span'); if (lb) lb.textContent = '연 ' + e.target.value + '%'; return; } if (e.target.id === 'yrs') { $('yrsV').textContent = e.target.value + '년 뒤'; return; } if (e.target.closest && e.target.closest('#inp,#lens')) onEdit(e); });
    document.addEventListener('change', function (e) { var rk = e.target.getAttribute && e.target.getAttribute('data-rt'); if (rk) { rSet(rk, e.target.value); renderInp(); recalc(); return; }
      if (e.target.id === 'yrs') { S.years = +e.target.value; renderInp(); recalc(); return; }
      var a3 = e.target.getAttribute && e.target.getAttribute('data-act3'); if (a3) { if (e.type !== 'change') { if (e.target.type === 'range') { var lb = e.target.parentNode.querySelector('.gx-slh span'); if (lb) lb.textContent = '연 ' + e.target.value + '%'; } return; }
        S.p3 = S.p3 || {}; if (a3 === 'how' || a3 === 'asset') { S.p3[a3] = e.target.value; renderRes(); return; } if (a3 === 'gProp') { S.gProp = +e.target.value; renderInp(); recalc(); return; } if (a3 === 'loanRate') { S.loanRate = +e.target.value; recalc(); return; } if (a3 === 'grow') { rSet(e.target.getAttribute('data-gk') || 'gProp', e.target.value); renderInp(); recalc(); return; } if (a3 === 'p3pct') { S.p3.pct = Math.max(1, Math.min(100, Math.round(+e.target.value || 100))); renderRes(); return; } return; }
      var g2p = e.target.getAttribute && e.target.getAttribute('data-g2'); if (g2p && S.g2) { var gk = g2p.split('.'), ge = S.g2.evs[+gk[0]]; if (ge && (gk[1] === 'aAdj' || gk[1] === 'aMetro')) { var gA = astOf(ge.asset); if (gA) gA[gk[1] === 'aAdj' ? 'adj' : 'metro'] = readVal(e.target); recalc(); return; } if (ge && gk[1] === 'cash') { g2CashSet(personOf(ge.who), readVal(e.target)); renderInp(); recalc(); return; } if (ge) { ge[gk[1]] = readVal(e.target); ge.ex = false; if (gk[1] === 'who') ge.asset = ''; g2Fix(ge); recalc(); } return; } if (e.target.closest && e.target.closest('#inp,#lens')) onEdit(e); });
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLens(); });
    
    (function () { var depth = 0, self = false, on = function (id) { var el = $(id); return !!el && el.classList.contains('on'); }, any = function () { return on('lensBg') || on('sBg'); };
      if (!window.MutationObserver || !history.pushState) return;
      var mo = new MutationObserver(function () { var o = any();
        if (o && !depth) { depth = 1; try { history.pushState({ s2ov: 1 }, ''); } catch (e) { depth = 0; } }
        else if (!o && depth) { depth = 0; if (history.state && history.state.s2ov) { self = true; history.back(); } } });
      ['lensBg', 'sBg'].forEach(function (id) { var el = $(id); if (el) mo.observe(el, { attributes: true, attributeFilter: ['class'] }); });
      addEventListener('popstate', function () { if (self) { self = false; return; } if (!any()) return; depth = 0; if (on('lensBg')) { closeSheet(); closeLens(); } if (on('sBg')) $('sBg').click(); }); })();
  }
  
  window.ISV2_UI = { date: function (d) { FIXD = /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : ''; renderInp(); recalc(); return S.date; }, asm: asmX, x: { of: xOf, second: second, pay: payOf, grow: growOf }, undo: { keep: undoKeep, show: undoShow, back: undoDo }, house: { live: liveOf, set: liveSet, txt: liveTxt, on: HRon, is: isHs }, fund: { live: liveP, salG: salGP, kidInc: kidIncDef, of: fundOf, on: fundOn, hh: hhOf, cash: fundCash, sal: SAL_DEF, rent: rentDef }, tab: function (n) { TAB = n; if (n === 2) { S.g2 = S.g2 || { open: false, evs: [] }; S.g2.open = true; if (!S.g2.evs.length) S.g2.evs.push(g2ExFit(Object.assign(g2New('buy'), { ex: true }))); recalc(); } else renderRes(); }, p3: { calc: p3Calc, get: p3Get, sel: p3Sel, rows: p3Rows, b2: b2Calc, b2who: b2Who, sent: p3Sent, ok: p3Ok, N6: P3N6 }, now: function () { return NOW; }, g2: { set: function (L) { S.g2 = { open: true, evs: L.map(function (x) { return g2Fix(Object.assign(g2New(x.verb), x)); }) }; recalc(); return G2R; }, run: function () { return G2R; }, close: function () { if (S.g2) S.g2.open = false; recalc(); } }, g3: { calc: function (n) { return g3Calc(n); }, get: function (n) { return g3Get(n); }, all: function () { return G3N.map(g3Calc); }, off: function (id, v) { S.g3 = S.g3 || { off: {} }; S.g3.off = S.g3.off || {}; S.g3.off[id] = v !== false; recalc(); } }, recv: { sync: syncHold, targets: goalTargets, shares: recvShares, set: function (L) { setRecv(L); }, pct: setRecvPct, link: function () { S.recvLink = true; S.recvPct = null; }, ok: recvOk }, pick: function (id) { pick(id); return R; }, state: function () { return S; }, result: function () { return R; }, model: model, sel: function (i) { SEL = i; SELUSER = true; renderRes(); }, years: function (n) { S.years = n; renderInp(); recalc(); return R; }, lens: openLens, closeLens: closeLens, sheet: function () { return SHEET; }, share: { even: evenOw, corpEven: corpEven, toggle: toggleOw, set: setShare, ymd: ymd, stdDef: stdDef, stdRateLab: stdRateLab, CORP_SH: CORP_SH, CORP_PAR: CORP_PAR } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

(function () { if (typeof document === 'undefined') return; var me = document.currentScript && document.currentScript.src; return; var s = document.createElement('script'); s.src = me.replace(/[^/]*$/, '') + 'login.js'; document.body ? document.body.appendChild(s) : document.head.appendChild(s); })();
