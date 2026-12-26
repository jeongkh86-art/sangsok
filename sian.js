
(function () {
  var NAMES = ['지금', '차분한 은행', '프라이빗뱅크 명세서', '타일 격자', '한 문장 답', '전문가 표'];
  var KEY = 'sian5v', KEYN = 'sian5n';
  var ONLY = 2;   
  var html = document.documentElement, link = document.getElementById('sianV');
  var bar = document.createElement('div');
  bar.id = 'sianBar';
  bar.innerHTML = '<span class="sb-l">시안</span>' + NAMES.map(function (n, i) {
    return '<button type="button" data-sv="' + i + '" title="' + n + '">' + (i ? i : '지금') + '</button>';
  }).join('') + '<b class="sb-n"></b><button type="button" class="sb-t" aria-pressed="false">설명</button>';
  document.body.insertBefore(bar, document.body.firstChild);
  if (ONLY) [].forEach.call(bar.querySelectorAll('[data-sv], .sb-l'), function (x) { x.style.display = 'none'; });
  if (ONLY) { bar.style.display = 'none'; html.classList.add('sb-off'); }   

  function anchor() {   
    var y = 110, x = Math.min(innerWidth - 20, Math.max(20, innerWidth / 2));
    var e = document.elementFromPoint(x, y);
    if (!e || e === bar || bar.contains(e)) return null;
    return { e: e, t: e.getBoundingClientRect().top };
  }
  function keep(a) { if (a && a.e.isConnected) { var d = a.e.getBoundingClientRect().top - a.t; if (Math.abs(d) > 1) scrollBy(0, d); } }

  function setV(v, first) {
    v = Math.max(0, Math.min(5, v | 0));
    var a = first ? null : anchor();
    for (var i = 1; i <= 5; i++) html.classList.toggle('v' + i, i === v);
    html.classList.toggle('sv', v > 0);
    [].forEach.call(bar.querySelectorAll('[data-sv]'), function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-sv') === v)); });
    bar.querySelector('.sb-n').textContent = v ? NAMES[v] : '지금 화면';
    var href = v ? 'v' + v + '.css' : 'data:text/css,';
    if (link.getAttribute('href') !== href) {
      link.onload = function () { keep(a); requestAnimationFrame(function () { keep(a); }); };
      link.setAttribute('href', href);
    } else keep(a);
    try { localStorage.setItem(KEY, String(v)); } catch (e) {}
    if (history.replaceState) { var u = new URL(location.href); u.searchParams.set('v', String(v)); history.replaceState(null, '', u); }
  }
  function setN(on) {
    html.classList.toggle('nt-all', !!on);
    bar.querySelector('.sb-t').setAttribute('aria-pressed', String(!!on));
    try { localStorage.setItem(KEYN, on ? '1' : '0'); } catch (e) {}
  }
  bar.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-sv')) setV(+b.getAttribute('data-sv'));
    else if (b.classList.contains('sb-t')) { var a = anchor(); setN(!html.classList.contains('nt-all')); keep(a); }
  });

  
  document.addEventListener('click', function (ev) {
    if (!html.classList.contains('sv')) return;
    var td = ev.target.closest('td'); if (td && td.querySelector(':scope>.hint') && !ev.target.closest('button, input, select, a')) { td.classList.toggle('nt-open'); return; }
    var h = ev.target.closest('.s-h, .sec>h4, .card>h2, .a-lab');
    if (!h || ev.target.closest('button, input, select, a, label')) return;
    var box = h.closest('.a-gen') || h.closest('.sec') || h.closest('.s-card') || h.closest('.card');
    if (box) box.classList.toggle('nt-open');
  });
  
  var opened = new Set();
  function idOf(box) { return box.id || ((box.querySelector('h4,h2,.s-h,.a-lab') || {}).textContent || '').slice(0, 24); }
  document.addEventListener('click', function () {
    setTimeout(function () { opened.clear(); [].forEach.call(document.querySelectorAll('.nt-open'), function (b) { opened.add(idOf(b)); }); }, 0);
  });
  new MutationObserver(function () {
    if (!opened.size) return;
    [].forEach.call(document.querySelectorAll('.a-gen, .sec, .s-card, .card'), function (b) { if (!b.classList.contains('nt-open') && opened.has(idOf(b))) b.classList.add('nt-open'); });
  }).observe(document.getElementById('sian').parentNode, { childList: true, subtree: true });

  var q = new URL(location.href).searchParams.get('v'), saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  try { setN(localStorage.getItem(KEYN) === '1'); } catch (e) {}
  setV(ONLY || (q != null && q !== '' ? +q : (saved != null ? +saved : 1)), true);
  window.SIAN5 = { set: setV, names: NAMES, notes: setN };
})();
