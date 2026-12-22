/* DAVAS OS · Portal do cliente (0.49.1) — mesmo visual dos portais novos da DAVAS: Posts, Stories e Calendário,
   prévia do Instagram, aprovar (um ou todos) e pedir ajuste por slide.
   Sem dependências. Com data-preview="1" (miniatura dentro do DAVAS OS) é só leitura e se atualiza sozinho. */
(function () {
  'use strict';
  var root = document.getElementById('portal');
  if (!root) return;
  var API = root.getAttribute('data-api');
  var PREVIEW = root.getAttribute('data-preview') === '1';
  var TIMEOUT = 25000;
  var MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DIA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var FMT = { CARROSSEL: 'Carrossel', REELS: 'Reels', STATIC: 'Post', STORY: 'Story', VIDEO_ADS: 'Vídeo', INSTITUTIONAL: 'Vídeo' };
  var PLURAL = { Carrossel: 'carrosséis', Reels: 'reels', Post: 'posts', 'Vídeo': 'vídeos' };
  var TABS = [['posts', 'Post’s'], ['stories', 'Stories'], ['cal', 'Calendário']];
  var SVG = {
    ig: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.5" cy="6.5" r="1.1" fill="#fff" stroke="none"/></svg>',
    clock: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    left: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    right: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    down: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    play: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    multi: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="7" y="7" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/></svg>',
    heart: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z"/></svg>',
    talk: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/></svg>',
    send: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 3 11 14M22 3l-7 19-4-8-8-4z"/></svg>',
    save: '<svg aria-hidden="true" class="sv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1z"/></svg>'
  };
  // tab/fmt/st = aba e filtros; adj = formulários de ajuste abertos, por peça; bulk = "Aprovar tudo" (ids, salvando, erro)
  var S = { data: null, tab: 'posts', fmt: '*', st: '*', adj: {}, busy: false, month: null, story: '', shape: '', state: '', bulk: { ids: null, saving: false, done: 0, err: '' } };
  var nameKey = 'davas_portal_name';

  /* ---------- utilidades ---------- */
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function savedName() { try { return localStorage.getItem(nameKey) || ''; } catch (e) { return ''; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return ('0' + n).slice(-2); }
  function pd(s) { var p = String(s || '').slice(0, 10).split('-'); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dOnly(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function ddmm(d) { return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); }
  function fdate(p) { if (!p.publishDate) return 'Sem data'; var d = pd(p.publishDate); return DIA[d.getDay()] + ', ' + d.getDate() + ' de ' + MES[d.getMonth()]; }
  function when(p) { return fdate(p) + (p.publishTime ? ' · ' + p.publishTime : ''); }
  function isMobile() { return window.matchMedia('(max-width:640px)').matches; }
  function initials(n) { return esc(String(n || 'C').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase()); }
  function client() { return (S.data && S.data.client) || {}; }
  function handle() { return String(client().handle || client().name || '').split('?')[0].replace(/\/+$/, '').split('/').pop().replace(/^@/, ''); }
  function avatar(cls) { var c = client(); return c.logo ? '<img class="' + cls + '" src="' + esc(c.logo) + '" alt="">' : '<span class="' + cls + '">' + initials(c.name) + '</span>'; }
  function toast(msg, isErr) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.toggle('err', !!isErr); t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, isErr ? 6000 : 2600);
  }

  /* ---------- dados ---------- */
  function byDate(a, b) { return ((a.publishDate || '9') + (a.publishTime || '')).localeCompare((b.publishDate || '9') + (b.publishTime || '')); }
  function all() { return (S.data && S.data.posts) || []; }
  function posts() { return all().filter(function (p) { return p.format !== 'STORY'; }).sort(byDate); }
  function stories() { return all().filter(function (p) { return p.format === 'STORY'; }).sort(byDate); }
  function find(id) { return all().filter(function (p) { return p.id === id; })[0]; }
  function fmtOf(p) { return FMT[p.format] || 'Post'; }
  function stOf(p) { return p.status === 'APPROVED' || p.status === 'PUBLISHED' ? 'ok' : p.status === 'CHANGES_REQUESTED' ? 'aj' : 'wa'; }
  function stLabel(p) { var st = stOf(p); return st === 'ok' ? (p.status === 'PUBLISHED' ? 'Publicado' : 'Aprovado') : st === 'aj' ? 'Ajuste pedido' : 'Aguardando aprovação'; }
  function lastAsk(p) { var c = (p.comments || []).filter(function (x) { return x.fromClient; }).slice(-1)[0]; return c ? c.comment : ''; }
  function deadline(p) { if (!p.publishDate) return null; var n = +client().leadDays, d = pd(p.publishDate); d.setDate(d.getDate() - (isNaN(n) ? 3 : n)); return dOnly(d); }
  function daysLeft(p) { var d = deadline(p); return d ? Math.round((d - dOnly(new Date())) / 864e5) : null; }
  // o que desenha a página (shape) e o que só muda a situação das peças (state)
  function shapeOf(j) { return JSON.stringify([j.client, (j.posts || []).map(function (p) { return [p.id, p.format, p.title, p.caption, p.publishDate, p.publishTime, p.media]; })]); }
  function stateOf(j) { return JSON.stringify((j.posts || []).map(function (p) { return [p.id, p.status, p.comments]; })); }
  // guarda no formulário aberto o que já foi escrito, para sobreviver a um redesenho
  function keepText(id) { var ta = $('.dec[data-id="' + cssId(id) + '"] textarea'); if (S.adj[id] && ta) S.adj[id].text = ta.value; }
  function hasDraft(id) { var a = S.adj[id]; if (!a) return false; var ta = $('.dec[data-id="' + cssId(id) + '"] textarea'); return a.notes.length > 0 || !!(ta && ta.value.trim()); }
  function cssId(id) { return window.CSS && CSS.escape ? CSS.escape(id) : String(id).replace(/"/g, '\\"'); }

  function request(url, opts) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, TIMEOUT);
    opts = opts || {}; opts.credentials = 'omit'; if (ctl) opts.signal = ctl.signal;
    return fetch(url, opts).then(function (r) { return r.json().then(function (j) { clearTimeout(timer); return { ok: r.ok, status: r.status, j: j }; }); })
      .catch(function (e) { clearTimeout(timer); throw e; });
  }
  function accept(j) {
    var shape = shapeOf(j), state = stateOf(j);
    if (shape !== S.shape) { S.data = j; S.shape = shape; S.state = state; applyBrand(); build(); return; }
    S.data = j;
    if (state !== S.state) { S.state = state; refresh(); }
  }
  // não atualiza sozinho por cima de quem está respondendo ou vendo uma peça
  function inUse() { return S.busy || S.bulk.ids || Object.keys(S.adj).length || $('#mod.on') || $('#lb.on'); }
  function load(quiet) {
    if (quiet && inUse()) return;
    request(API).then(function (r) {
      if (quiet && inUse()) return; // pode ter começado enquanto a resposta vinha
      if (!r.j || !r.j.ok) { if (!quiet) message('Este link não está disponível.', 'Peça à DAVAS um novo link do portal.'); return; }
      accept(r.j);
    }).catch(function () { if (!quiet) message('Não foi possível carregar.', 'Verifique sua conexão e tente de novo.'); });
  }
  function message(a, b) { root.innerHTML = '<main class="pt-empty"><b>' + a + '</b><span>' + b + '</span></main>'; }
  function applyBrand() {
    var b = client().brand || {}, st = document.documentElement.style;
    [['--primary', b.primary], ['--accent', b.accent], ['--hi', b.highlight]].forEach(function (x) { if (x[1]) st.setProperty(x[0], x[1]); else st.removeProperty(x[0]); });
    document.title = 'Portal do cliente · ' + (client().name || 'DAVAS');
  }
  // devolve uma promessa com { ok, message }; só há sucesso quando o DAVAS OS confirma que gravou
  function send(p, action, comment) {
    var input = $('.dec[data-id="' + cssId(p.id) + '"] .pt-name'), nm = (input && input.value.trim()) || savedName();
    try { if (nm) localStorage.setItem(nameKey, nm); } catch (e) { }
    return request(API + '/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contentId: p.id, action: action, comment: comment || '', name: nm }) })
      .then(function (r) {
        if (r.ok && r.j && r.j.ok) return { ok: true, message: r.j.message, data: r.j };
        return { ok: false, status: r.status, message: (r.j && r.j.message) || '' };
      }).catch(function () { return { ok: false, status: 0, message: '' }; });
  }
  function readOnly() { if (PREVIEW) toast('Aqui é só a visualização. Quem responde é o cliente, pelo link dele.'); return PREVIEW; }
  function answer(id, action, comment, okMsg) {
    var p = find(id); if (!p || S.busy || readOnly()) return;
    S.busy = true; lock(id, true);
    send(p, action, comment).then(function (r) {
      S.busy = false; lock(id, false);
      if (!r.ok) { toast(r.message || 'Não foi possível salvar. Confira a internet e tente de novo, ou avise a DAVAS.', true); return; }
      delete S.adj[id]; accept(r.data); drawDec(id); toast(okMsg);
      if (p.format !== 'STORY') showNext(id);
    });
  }
  function lock(id, v) { $$('.dec[data-id="' + cssId(id) + '"] button').forEach(function (b) { b.disabled = v; }); }

  /* ---------- mídias ---------- */
  function driveLink(m) { return m.link && /^https:\/\/drive\.google\.com\//.test(m.link) ? m.link : ''; }
  function mediaHtml(m, k) {
    // 0.48.1 · Reels guardado no Drive: a capa abre o vídeo em outra aba
    if (driveLink(m)) return '<a class="vid" data-k="' + k + '" href="' + esc(m.link) + '" target="_blank" rel="noopener"><img src="' + esc(m.url) + '" alt="" loading="lazy"><span class="vplay">▶ Assistir o vídeo</span></a>';
    return m.type === 'video' ? '<video class="auto" data-k="' + k + '" src="' + esc(m.url) + '#t=0.1" muted loop playsinline preload="metadata"></video>' : '<img data-k="' + k + '" src="' + esc(m.url) + '" loading="lazy" alt="">';
  }
  function thumbHtml(m, title) {
    if (!m) return '<span class="ph">' + esc(title || '') + '</span>';
    return m.type === 'video' && !driveLink(m) ? '<video src="' + esc(m.url) + '#t=0.1" muted playsinline preload="metadata"></video>' : '<img src="' + esc(m.url) + '" loading="lazy" alt="">';
  }
  // vídeos do feed tocam sem som só enquanto aparecem na tela
  var still = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  var playIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (x) { var v = x.target; if (x.isIntersecting && !still) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () { }); } else v.pause(); });
  }, { threshold: 0.35 }) : null;
  var showIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); showIO.unobserve(x.target); } });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  function reveal() { $$('#feed article:not(.off)').forEach(function (a) { if (showIO && !a.classList.contains('in')) showIO.observe(a); else a.classList.add('in'); }); }

  /* ---------- montar a página ---------- */
  function period(P) {
    var D = P.filter(function (p) { return p.publishDate; }); if (!D.length) return '';
    var a = pd(D[0].publishDate), b = pd(D[D.length - 1].publishDate);
    if (a.getFullYear() !== b.getFullYear()) return MES[a.getMonth()] + ' de ' + a.getFullYear() + ' a ' + MES[b.getMonth()] + ' de ' + b.getFullYear();
    return (a.getMonth() === b.getMonth() ? '' : MES[a.getMonth()] + ' a ') + MES[b.getMonth()] + ' de ' + b.getFullYear();
  }
  function segHtml(n) {
    return '<span class="ind"></span>' + TABS.map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '">' + t[1] + (t[0] === 'stories' && n ? ' <i>' + n + '</i>' : '') + '</button>'; }).join('');
  }
  function cardHtml(p, i) {
    var M = p.media || [], n = M.length, id = esc(p.id);
    return '<article data-id="' + id + '" data-f="' + esc(fmtOf(p)) + '"><header><span class="n">' + pad(i + 1) + '</span><div class="meta"><small>' + esc(fmtOf(p)) + (n ? ' · ' + n + (n > 1 ? ' mídias' : ' mídia') : '') + '</small><h2>' + esc(p.title) + '</h2></div>' +
      '<div class="date"><b>' + esc(fdate(p)) + '</b>' + esc(p.publishTime || '') + '<br><span class="chip stc"></span></div></header>' +
      '<div class="body' + (n === 1 ? ' one' : '') + '">' + (n ? '<div class="sw' + (n === 1 ? ' sw1' : '') + '"><div class="strip">' + M.map(function (m, k) { return mediaHtml(m, k + 1); }).join('') + '</div><span class="igh" aria-hidden="true">' + SVG.ig + '</span>' +
        (n > 1 ? '<span class="scnt">1/' + n + '</span><div class="sdots">' + M.map(function (_, k) { return '<i class="' + (k ? '' : 'on') + '"></i>'; }).join('') + '</div>' : '') + '</div>' : '') +
      '<div class="cap">' + (p.caption ? '<pre>' + esc(p.caption) + '</pre>' : '') + '<div class="dec" data-id="' + id + '"></div></div></div></article>';
  }
  function none(a, b) { return '<div class="empty"><b>' + a + '</b><span>' + b + '</span></div>'; }
  function build() {
    var P = posts(), St = stories(), c = client(), y = window.scrollY, again = !!$('#feed'), cnt = {};
    P.forEach(function (p) { var f = fmtOf(p); cnt[f] = (cnt[f] || 0) + 1; });
    if (S.fmt !== '*' && !cnt[S.fmt]) S.fmt = '*';
    Object.keys(S.adj).forEach(keepText);
    story.stop(); if (playIO) playIO.disconnect(); if (showIO) showIO.disconnect();
    var per = period(P);
    root.innerHTML = '<div class="bar"><span>PORTAL <b>DAVAS</b></span></div><div class="top"><div class="w">' + avatar('av') + '<div class="nm"><h1>' + esc(c.name) + '</h1><p>Conteúdos' + (per ? ' · ' + esc(per) : '') + '</p></div></div></div>' +
      '<main class="' + (PREVIEW ? 'preview' : '') + '"><div class="panel" id="panel"><nav class="seg" role="tablist" aria-label="Seções do portal">' + segHtml(St.length) + '</nav>' +
      (P.length ? '<div class="sum" id="sum"><button type="button" data-fmt="*"><b>' + P.length + '</b> ' + (P.length > 1 ? 'posts' : 'post') + '</button>' + Object.keys(cnt).map(function (k) { return '<button type="button" data-fmt="' + esc(k) + '"><b>' + cnt[k] + '</b> ' + esc(cnt[k] > 1 ? PLURAL[k] : k.toLowerCase()) + '</button>'; }).join('') + (St.length ? '<button type="button" data-tab="stories"><b>' + St.length + '</b> stories</button>' : '') + '</div>' : '') + '</div>' +
      '<section class="view" id="v-posts">' + (P.length ? '<div class="prog" id="prog">' + progHtml() + '</div><div id="feed">' + P.map(cardHtml).join('') + '</div><div class="empty" id="nofit" hidden><span>Nenhum post nesta situação.</span></div>' : none('Nenhum conteúdo por aqui ainda', 'Assim que a DAVAS enviar os posts para aprovação, eles aparecem nesta página.')) + '</section>' +
      '<section class="view" id="v-stories">' + (St.length ? storyShell(St) : none('Nenhum story por aqui ainda', 'Os stories do período aparecem aqui quando forem enviados.')) + '</section>' +
      '<section class="view" id="v-cal"></section><footer>Portal do cliente · DAVAS · davas.com.br</footer></main>' +
      '<div class="float" id="float" aria-hidden="true"><div class="seg">' + segHtml(St.length) + '</div></div>' +
      '<button type="button" class="nxp" id="nxp" data-next="1" aria-label="Ir para o próximo post pendente">Próximo pendente <b></b>' + SVG.down + '</button>' +
      '<div class="toast" id="toast" role="status"></div><div class="mod" id="mod" role="dialog" aria-modal="true" aria-label="Prévia do Instagram"><button type="button" class="close" data-close="1" aria-label="Fechar">×</button><div class="ig" id="ig"></div></div><div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Mídia ampliada"></div>';
    $$('#float button').forEach(function (b) { b.tabIndex = -1; });
    P.forEach(function (p) { drawDec(p.id); });
    $$('#feed .strip').forEach(watchStrip);
    if (playIO) $$('#feed video.auto').forEach(function (v) { playIO.observe(v); });
    if (again) $$('#feed article').forEach(function (a) { a.classList.add('in'); }); // atualização sozinha não repete a entrada
    if (St.length) { if (!find(S.story)) S.story = (St.filter(function (p) { return stOf(p) === 'wa'; })[0] || St[0]).id; story.open(S.story); }
    drawCal(); drawProg(); applyFilters(); setTab(S.tab); onScroll();
    if (again) window.scrollTo(0, y);
  }
  // só a situação das peças mudou: atualiza os cartões sem redesenhar a página
  function refresh() {
    posts().forEach(function (p) { if (!S.adj[p.id]) drawDec(p.id); });
    if (S.story && !S.adj[S.story]) drawDec(S.story);
    drawThumbs(); drawCal(); drawProg(); applyFilters();
  }
  function setTab(t) {
    S.tab = t; var k = TABS.map(function (x) { return x[0]; }).indexOf(t);
    $$('.seg').forEach(function (s) { $('.ind', s).style.transform = 'translateX(' + k * 100 + '%)'; $$('button', s).forEach(function (b, j) { b.classList.toggle('on', j === k); b.setAttribute('aria-selected', j === k); }); });
    $('#panel').classList.toggle('nofilters', t !== 'posts');
    $$('.view').forEach(function (v) { v.classList.toggle('on', v.id === 'v-' + t); });
    if (t === 'posts') reveal(); else hideNext();
    if (t === 'stories') story.play(); else story.stop();
  }
  function watchStrip(st) {
    var sw = st.parentNode, c = $('.scnt', sw), ds = $$('.sdots i', sw), last = 0; if (!c) return;
    st.addEventListener('scroll', function () {
      var f = st.firstElementChild; if (!f) return; var step = f.offsetWidth + (parseFloat(getComputedStyle(st).columnGap) || 10);
      var k = Math.max(0, Math.min(ds.length - 1, Math.round(st.scrollLeft / step))); if (k === last) return; last = k;
      c.textContent = (k + 1) + '/' + ds.length; ds.forEach(function (d, j) { d.classList.toggle('on', j === k); });
    }, { passive: true });
  }

  /* ---------- aprovação ---------- */
  function deadlineHtml(p) {
    var n = daysLeft(p); if (n == null) return ''; var d = ddmm(deadline(p));
    if (n < 0) return '<div class="dl late">' + SVG.clock + 'Prazo de aprovação encerrado em ' + d + '. Fale com a DAVAS para manter a data do post.</div>';
    if (n === 0) return '<div class="dl soon">' + SVG.clock + 'O prazo para aprovar termina hoje</div>';
    if (n === 1) return '<div class="dl soon">' + SVG.clock + 'O prazo para aprovar termina amanhã (' + d + ')</div>';
    return '<div class="dl">' + SVG.clock + 'Aprove até ' + d + ' para manter a data de publicação</div>';
  }
  function partLabel(s) { return s ? 'Slide ' + s : 'Geral'; }
  function adjHtml(p) {
    var M = p.media || [], multi = M.length > 1, a = S.adj[p.id];
    return '<div class="ajf on">' + (multi ? '<div class="sp-l">Sobre qual parte é o comentário?</div><div class="sp"><button type="button" class="spb g" data-slide="0">Post todo</button>' + M.map(function (m, k) { return '<button type="button" class="spb" data-slide="' + (k + 1) + '" aria-label="Slide ' + (k + 1) + '">' + thumbHtml(m) + (k + 1) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="nl">' + a.notes.map(function (x, i) { return '<div><b>' + partLabel(x.s) + '</b><span>' + esc(x.t) + '</span><button type="button" data-rm="' + i + '" aria-label="Remover comentário">×</button></div>'; }).join('') + '</div>' +
      '<textarea aria-label="O que você gostaria de ajustar?" maxlength="4000"></textarea>' + (savedName() ? '' : '<input class="pt-name" placeholder="Seu nome (opcional)" aria-label="Seu nome (opcional)" maxlength="60">') +
      '<div class="r">' + (multi ? '<button type="button" class="btn ghost add" data-act="add">+ Outro comentário</button>' : '') + '<button type="button" class="btn ghost" data-act="cancel">Cancelar</button><button type="button" class="btn ok" data-act="send">Enviar ajuste</button></div></div>';
  }
  // os pedidos chegam gravados como "Slide 2: …" por linha; aqui voltam a ser uma lista
  function askHtml(text) {
    var rows = [];
    String(text || '').split('\n').forEach(function (l) { var m = /^(Geral|Slide \d+): (.*)$/.exec(l); if (m) rows.push([m[1], m[2]]); else if (rows.length) rows[rows.length - 1][1] += '\n' + l; else if (l.trim()) rows.push(['', l]); });
    if (!rows.length) return '';
    if (rows.length === 1 && (!rows[0][0] || rows[0][0] === 'Geral')) return '<small>“' + esc(rows[0][1]) + '”</small>';
    return '<div class="notes">' + rows.map(function (r) { return '<div>' + (r[0] ? '<b>' + esc(r[0]) + '</b>' : '') + '<span>' + esc(r[1]) + '</span></div>'; }).join('') + '</div>';
  }
  function drawDec(id) {
    var p = find(id), box = $('.dec[data-id="' + cssId(id) + '"]'); if (!p || !box) return;
    var st = stOf(p), isStory = p.format === 'STORY', art = box.closest('article'), chip = art ? $('.stc', art) : $('#stChip');
    if (chip) { chip.className = 'chip stc ' + st; chip.textContent = stLabel(p); }
    var ig = !isStory && (p.media || []).length ? '<button type="button" class="btn igb" data-ig="' + esc(id) + '" title="Ver como no Instagram" aria-label="Ver como no Instagram">' + SVG.ig + '</button>' : '';
    if (st === 'wa' && S.adj[id]) { box.innerHTML = adjHtml(p); $('textarea', box).value = S.adj[id].text || ''; pick(id, S.adj[id].slide, true); return; }
    if (art) mark(art, 0);
    if (st === 'wa') box.innerHTML = deadlineHtml(p) + '<div class="acts"><button type="button" class="btn ok" data-act="approve">Aprovar</button><button type="button" class="btn aj" data-act="adjust">Pedir ajuste</button>' + ig + '</div>';
    else box.innerHTML = '<div class="acts"><div class="decided ' + st + '"><div>' + (st === 'ok' ? 'Aprovado' + (p.status === 'PUBLISHED' ? ' e publicado' : '') : 'Ajuste solicitado · a DAVAS está revisando' + askHtml(lastAsk(p))) + '</div></div>' + ig + '</div>';
  }
  function mark(art, k) { $$('.strip [data-k]', art).forEach(function (m) { m.classList.toggle('pick', k > 0 && +m.dataset.k === k); }); }
  function pick(id, k, quiet) {
    var a = S.adj[id], box = $('.dec[data-id="' + cssId(id) + '"]'); if (!a || !box) return; a.slide = k;
    $$('.spb', box).forEach(function (b) { b.classList.toggle('on', +b.dataset.slide === k); b.setAttribute('aria-pressed', +b.dataset.slide === k); });
    var multi = !!$('.spb', box), ta = $('textarea', box);
    ta.placeholder = k ? 'O que ajustar no slide ' + k + '?' : multi ? 'O que você gostaria de ajustar no post? Para falar de um slide, escolha o número acima.' : 'O que você gostaria de ajustar? Ex.: trocar a foto, mudar uma palavra da legenda…';
    var art = box.closest('article'); if (art) { mark(art, k); var m = k && $('.strip [data-k="' + k + '"]', art); if (m) { var st = m.parentNode; st.scrollTo({ left: m.offsetLeft - st.offsetLeft - 16, behavior: 'smooth' }); } }
    if (!quiet) ta.focus({ preventScroll: true });
  }
  function redrawAdj(id, text) { S.adj[id].text = text || ''; drawDec(id); var ta = $('.dec[data-id="' + cssId(id) + '"] textarea'); if (ta) ta.focus({ preventScroll: true }); }
  function onDec(id, t) {
    var act = t.dataset.act, a = S.adj[id], box = t.closest('.dec'), ta = $('textarea', box);
    if (t.dataset.slide !== undefined) { pick(id, +t.dataset.slide); return; }
    if (t.dataset.rm !== undefined) { a.notes.splice(+t.dataset.rm, 1); redrawAdj(id, ta.value); return; }
    if (act === 'approve') answer(id, 'approve', '', find(id).format === 'STORY' ? 'Story aprovado ✓' : 'Post aprovado ✓');
    else if (act === 'adjust') { if (S.busy || readOnly()) return; story.pause(true); S.adj[id] = { slide: 0, notes: [] }; redrawAdj(id); }
    else if (act === 'cancel') { delete S.adj[id]; drawDec(id); load(true); }
    else if (act === 'add') { var v = ta.value.trim(); if (!v) { toast('Escreva o comentário antes.'); ta.focus(); return; } a.notes.push({ s: a.slide, t: v }); a.slide = 0; redrawAdj(id); }
    else if (act === 'send') {
      var last = ta.value.trim(), notes = a.notes.slice(); if (last) notes.push({ s: a.slide, t: last });
      if (!notes.length) { toast('Escreva o que precisa ajustar.'); ta.focus(); return; }
      answer(id, 'changes', notes.map(function (x) { return partLabel(x.s) + ': ' + x.t; }).join('\n'), 'Pedido de ajuste enviado para a DAVAS');
    }
  }

  /* ---------- progresso, filtros e "Aprovar tudo" ---------- */
  function progHtml() {
    var b = function (k, cls, label) { return '<button type="button" data-st="' + k + '"><span class="d ' + cls + '"></span>' + label + ' <b></b></button>'; };
    return '<div class="row"><span><b class="big"></b></span><span class="pct"></span></div><div class="track"><i class="k-ok"></i><i class="k-aj"></i></div>' +
      '<div class="legend2">' + b('*', 'k-all', 'Todos') + b('ok', 'k-ok', 'Aprovados') + b('wa', 'k-wa', 'Aguardando aprovação') + b('aj', 'k-aj', 'Ajustes pedidos') + '</div><div class="bk"></div>';
  }
  function drawProg() {
    var pr = $('#prog'); if (!pr) return; var P = posts(), n = P.length, c = { '*': n, ok: 0, aj: 0, wa: 0 };
    P.forEach(function (p) { c[stOf(p)]++; });
    $('.big', pr).textContent = c.ok + ' de ' + n + (n > 1 ? ' posts aprovados' : ' post aprovado'); $('.pct', pr).textContent = Math.round(c.ok / n * 100) + '%';
    $('.track .k-ok', pr).style.width = c.ok / n * 100 + '%'; $('.track .k-aj', pr).style.width = c.aj / n * 100 + '%';
    $$('[data-st]', pr).forEach(function (b) { $('b', b).textContent = c[b.dataset.st]; });
    drawBulk();
  }
  function applyFilters() {
    var feed = $('#feed'); if (!feed) return; var n = 0;
    $$('article', feed).forEach(function (a) { var p = find(a.dataset.id), off = (S.fmt !== '*' && a.dataset.f !== S.fmt) || (S.st !== '*' && stOf(p) !== S.st && !S.adj[p.id]); a.classList.toggle('off', off); if (!off) n++; });
    $$('#sum [data-fmt]').forEach(function (b) { b.classList.toggle('on', b.dataset.fmt === S.fmt); b.setAttribute('aria-pressed', b.dataset.fmt === S.fmt); });
    $$('#prog [data-st]').forEach(function (b) { b.classList.toggle('on', b.dataset.st === S.st); b.setAttribute('aria-pressed', b.dataset.st === S.st); });
    $('#nofit').hidden = n > 0; drawBulk(); if (S.tab === 'posts') reveal();
  }
  function pending() { return $$('#feed article:not(.off)').filter(function (a) { return stOf(find(a.dataset.id)) === 'wa'; }); }
  function drawBulk() {
    var bk = $('#prog .bk'); if (!bk) return; var B = S.bulk, n;
    if (B.ids) {
      n = B.ids.length; bk.style.display = '';
      bk.innerHTML = '<span class="q">' + (B.saving ? 'Salvando as aprovações… ' + B.done + ' de ' + n : n > 1 ? 'Aprovar ' + n + ' posts de uma vez?' : 'Aprovar 1 post?') + '</span><button type="button" class="btn ghost" data-bulk="no"' + (B.saving ? ' disabled' : '') + '>Cancelar</button><button type="button" class="btn ok" data-bulk="yes"' + (B.saving ? ' disabled' : '') + '>Sim, aprovar</button>';
      return;
    }
    var W = posts().filter(function (p) { return stOf(p) === 'wa'; }), w = pending().length;
    var late = W.filter(function (p) { var d = daysLeft(p); return d != null && d < 0; }).length, soon = W.filter(function (p) { var d = daysLeft(p); return d != null && d >= 0 && d <= 3; }).length;
    var info = late ? '<b>' + late + (late > 1 ? ' posts estão' : ' post está') + ' com prazo de aprovação encerrado.</b>' : soon ? '<b>' + soon + (soon > 1 ? ' posts vencem' : ' post vence') + ' nos próximos 3 dias.</b> Aprove para manter as datas de publicação.' : '';
    if (!info && !B.err && w < 2) { bk.style.display = 'none'; return; }
    bk.style.display = '';
    bk.innerHTML = '<span class="info">' + (B.err ? '<span class="err" role="alert">' + esc(B.err) + '</span>' : info || w + ' posts aguardando sua aprovação') + '</span>' + (w > 1 && !PREVIEW ? '<button type="button" class="btn ok" data-bulk="ask">' + (w === W.length ? 'Aprovar tudo' : 'Aprovar estes') + ' (' + w + ')</button>' : '');
  }
  function onBulk(what) {
    var B = S.bulk; if (B.saving || S.busy) return;
    if (what === 'ask') { B.err = ''; B.ids = pending().map(function (a) { return a.dataset.id; }).filter(function (id) { return !hasDraft(id); }); if (!B.ids.length) B.ids = null; drawBulk(); return; }
    if (what === 'no') { B.ids = null; drawBulk(); return; }
    // uma de cada vez: o DAVAS OS grava a lista inteira a cada resposta, e respostas simultâneas se atropelariam
    var ids = B.ids.slice(), fail = 0, last = null, why = ''; B.saving = true; B.done = 0; S.busy = true; hideNext(); drawBulk();
    var step = function (i) {
      if (i >= ids.length) return finish();
      send(find(ids[i]), 'approve', '').then(function (r) {
        if (r.ok) { last = r.data; B.done++; drawBulk(); step(i + 1); return; }
        fail++; if (r.message) why = r.message;
        if (r.status === 429 || r.status === 0) { fail = ids.length - B.done; finish(); return; } // limite do servidor ou sem internet: insistir não adianta
        step(i + 1);
      });
    };
    var finish = function () {
      var ok = ids.length - fail; B.saving = false; B.ids = null; S.busy = false;
      B.err = !fail ? '' : ok ? ok + ' de ' + ids.length + ' posts foram aprovados. ' + (fail > 1 ? 'Os outros ' + fail + ' não foram salvos.' : '1 não foi salvo.') + ' ' + (why || 'Tente de novo.') : 'Não foi possível salvar as aprovações. ' + (why || 'Tente de novo ou fale com a DAVAS.');
      if (last) accept(last);
      drawProg(); if (fail) load(true); else toast(ok + (ok > 1 ? ' posts aprovados ✓' : ' post aprovado ✓'));
    };
    step(0);
  }
  var nextFrom = '';
  function showNext(id) { var L = pending(), b = $('#nxp'); nextFrom = id; if (!L.length || S.tab !== 'posts') { hideNext(); return; } $('b', b).textContent = L.length; b.classList.add('on'); document.body.classList.add('nx'); }
  function hideNext() { var b = $('#nxp'); if (b) b.classList.remove('on'); document.body.classList.remove('nx'); }
  function goNext() {
    var L = pending(), A = $$('#feed article'), from = A.map(function (a) { return a.dataset.id; }).indexOf(nextFrom); hideNext(); if (!L.length) return;
    scrollToCard(L.filter(function (a) { return A.indexOf(a) > from; })[0] || L[0]);
  }
  function scrollToCard(a) { a.classList.add('in'); window.scrollTo({ top: a.getBoundingClientRect().top + window.scrollY - $('#float').offsetHeight - 24, behavior: 'smooth' }); }
  function goTo(id) {
    var p = find(id); if (!p) return; closeAll(); $$('.focus').forEach(function (x) { x.classList.remove('focus'); });
    if (p.format === 'STORY') { setTab('stories'); story.open(id); story.play(); $('#phone').classList.add('focus'); return; }
    S.fmt = S.st = '*'; applyFilters(); setTab('posts');
    var a = $('#feed article[data-id="' + cssId(id) + '"]'); if (a) { a.classList.add('focus'); requestAnimationFrame(function () { scrollToCard(a); }); }
  }

  /* ---------- prévia do Instagram e mídia ampliada ---------- */
  var lastFocus = null;
  function openPost(p, start, siblings) {
    var M = p.media || [], n = M.length, k = 0, cut = p.caption && p.caption.length > 140 ? p.caption.indexOf(' ', 120) : -1, short = p.caption && p.caption.length > 140 ? p.caption.slice(0, cut > 0 ? cut : 140) : '';
    if (!$('#mod').classList.contains('on')) lastFocus = document.activeElement;
    $('#ig').innerHTML = (siblings && siblings.length > 1 ? '<div class="sib">' + siblings.map(function (x, i) { return '<button type="button" data-sib="' + i + '" class="' + (x === p ? 'on' : '') + '">' + (x.format === 'STORY' ? 'Story ' : '') + esc(x.publishTime || (x.format === 'STORY' ? '' : 'Post ' + (i + 1))) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="ih">' + avatar('iav') + '<div><b>' + esc(handle()) + '</b><small>' + esc(when(p)) + '</small></div><span class="chip ' + stOf(p) + '">' + stLabel(p) + '</span></div>' +
      (n ? '<div class="car"><div class="tr">' + M.map(function (m) { return driveLink(m) ? mediaHtml(m, 0) : m.type === 'video' ? '<video src="' + esc(m.url) + '" muted loop playsinline controls preload="metadata"></video>' : '<img src="' + esc(m.url) + '" alt="">'; }).join('') + '</div>' + (n > 1 ? '<button type="button" class="ar p" aria-label="Anterior">‹</button><button type="button" class="ar nx" aria-label="Próxima">›</button><span class="cnt"></span>' : '') + '</div>' : '') +
      (n > 1 ? '<div class="idots">' + M.map(function () { return '<i></i>'; }).join('') + '</div>' : '') + '<div class="act">' + SVG.heart + SVG.talk + SVG.send + SVG.save + '</div>' +
      '<div class="tx"><b>' + esc(handle()) + '</b> <span class="c">' + esc(short || p.caption) + '</span>' + (short ? '<button type="button" class="more">... mais</button>' : '') + '</div><div class="when">' + esc(when(p)) + ' · ' + esc(fmtOf(p)) + '</div>' +
      (siblings ? '<div class="go"><button type="button" class="btn ok" data-goto="' + esc(p.id) + '">' + (stOf(p) === 'wa' ? 'Ir para o post e responder' : 'Ir para o post') + '</button></div>' : '');
    var tr = $('#ig .tr'), go = function (i) {
      k = Math.max(0, Math.min(n - 1, i)); tr.style.transform = 'translateX(-' + k * 100 + '%)';
      $$('#ig .tr>*').forEach(function (v, j) { if (v.tagName !== 'VIDEO') return; if (j === k) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () { }); } else v.pause(); });
      if (n < 2) return; $('#ig .cnt').textContent = (k + 1) + '/' + n; $$('#ig .idots i').forEach(function (d, j) { d.classList.toggle('on', j === k); });
      $('#ig .ar.p').style.visibility = k ? 'visible' : 'hidden'; $('#ig .ar.nx').style.visibility = k < n - 1 ? 'visible' : 'hidden';
    };
    if (n) go(start || 0);
    if (n > 1) {
      $('#ig .ar.p').onclick = function () { go(k - 1); }; $('#ig .ar.nx').onclick = function () { go(k + 1); };
      var x0 = null, car = $('#ig .car');
      car.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      car.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(k + (dx < 0 ? 1 : -1)); x0 = null; });
    }
    var more = $('#ig .more'); if (more) more.onclick = function () { $('#ig .c').textContent = p.caption; more.remove(); };
    $$('#ig [data-sib]').forEach(function (b) { b.onclick = function () { var x = siblings[+b.dataset.sib]; if (x.format === 'STORY') goTo(x.id); else openPost(x, 0, siblings); }; });
    $('#mod').classList.add('on'); $('#mod .close').focus({ preventScroll: true });
  }
  function zoom(el) {
    lastFocus = document.activeElement; var src = esc(el.getAttribute('src').replace(/#t=.*$/, ''));
    $('#lb').innerHTML = '<button type="button" class="close" data-close="1" aria-label="Fechar">×</button>' + (el.tagName === 'IMG' ? '<img src="' + src + '" alt="">' : '<video src="' + src + '" autoplay muted loop playsinline controls></video>');
    $('#lb').classList.add('on'); $('#lb .close').focus({ preventScroll: true });
  }
  function closeAll() {
    var open = $('#mod.on') || $('#lb.on'); if (!open) return;
    $('#mod').classList.remove('on'); $('#ig').innerHTML = ''; $('#lb').classList.remove('on'); $('#lb').innerHTML = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ---------- stories ---------- */
  function storyShell(St) {
    return '<div class="stw"><div class="phone" id="phone"><div class="bars" id="bars"></div><div class="sh">' + avatar('sav') + '<b>' + esc(handle()) + '</b><span id="sWhen"></span><div class="x"><button type="button" id="sPause" aria-label="Pausar"></button></div></div><div id="sMedia"></div>' +
      '<button type="button" class="tz l" data-sgo="-1" aria-label="Story anterior"></button><button type="button" class="tz r" data-sgo="1" aria-label="Próximo story"></button>' +
      '<div class="sfoot" aria-hidden="true"><div class="in">Enviar mensagem</div>' + SVG.heart + SVG.send + '</div></div>' +
      '<div class="side"><small id="stNum"></small><h3 id="stTitle"></h3><span class="chip stc" id="stChip"></span><p id="stCap"></p><div class="dec" id="stDec"></div>' +
      '<p class="hint">Toque nas laterais para passar. No computador, use as setas do teclado.</p><div class="thumbs" id="thumbs">' + St.map(function (p) { return '<button type="button" data-story="' + esc(p.id) + '" aria-label="' + esc(p.title) + '">' + thumbHtml((p.media || [])[0], p.title) + '<i></i></button>'; }).join('') + '</div></div></div>';
  }
  function drawThumbs() { $$('#thumbs button').forEach(function (b) { var p = find(b.dataset.story); b.className = 'st-' + stOf(p) + (p.id === S.story ? ' on' : ''); }); }
  // cada story tem a sua aprovação: ao terminar, o visor para nele em vez de trocar sozinho com a pessoa prestes a responder
  var story = (function () {
    var i = 0, el = 0, t0 = 0, raf = 0, paused = false, running = false, DUR = 5000;
    function media() { var p = find(S.story); return (p && p.media) || []; }
    function draw() {
      var p = find(S.story), m = media()[i], box = $('#sMedia'); if (!p || !box) return; el = 0; t0 = performance.now();
      box.innerHTML = !m ? '<span class="ph">' + esc(p.title) + '</span>' : driveLink(m) ? '<img class="sc" src="' + esc(m.url) + '" alt=""><a class="vplay" href="' + esc(m.link) + '" target="_blank" rel="noopener">▶ Assistir o vídeo</a>' : m.type === 'video' ? '<video class="sc" src="' + esc(m.url) + '" muted playsinline preload="metadata"></video>' : '<img class="sc" src="' + esc(m.url) + '" alt="">';
      $$('#bars b').forEach(function (b, j) { b.style.width = j < i ? '100%' : '0%'; }); video();
    }
    function video() { var v = $('#sMedia video'); if (!v) return; if (running && !paused) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () { }); } else v.pause(); }
    function tick(now) {
      if (!running) return; var v = $('#sMedia video'), bar = $$('#bars b')[i];
      if (!paused) el += now - t0; t0 = now;
      var q = v && v.duration ? v.currentTime / v.duration : v ? 0 : Math.min(1, el / DUR); if (bar) bar.style.width = q * 100 + '%';
      if (q >= 0.995 && i < media().length - 1) { i++; draw(); }
      raf = requestAnimationFrame(tick);
    }
    function icon() { var b = $('#sPause'); if (b) { b.innerHTML = paused ? SVG.play : SVG.pause; b.setAttribute('aria-label', paused ? 'Continuar' : 'Pausar'); } }
    function open(id, atEnd) {
      var St = stories(), p = find(id), dec = $('#stDec'); if (!p || !dec) return;
      if (dec.dataset.id) keepText(dec.dataset.id);
      S.story = id; paused = false; i = atEnd ? Math.max(0, media().length - 1) : 0;
      $('#bars').innerHTML = (media().length ? media() : [0]).map(function () { return '<i><b></b></i>'; }).join('');
      $('#stNum').textContent = 'Story ' + (St.indexOf(p) + 1) + ' de ' + St.length + ' · ' + when(p); $('#stTitle').textContent = p.title; $('#stCap').textContent = p.caption || ''; $('#sWhen').textContent = p.publishDate ? ddmm(pd(p.publishDate)) : '';
      dec.dataset.id = id; drawDec(id); if (S.adj[id]) paused = true;
      drawThumbs(); icon(); draw();
    }
    return {
      open: open, stop: function () { running = false; cancelAnimationFrame(raf); video(); },
      play: function () { if (running || !$('#phone')) return; running = true; t0 = performance.now(); raf = requestAnimationFrame(tick); video(); },
      pause: function (v) { if (!$('#phone')) return; paused = v; icon(); video(); }, toggle: function () { this.pause(!paused); },
      go: function (d) {
        if (S.busy) return; if (media()[i + d]) { i += d; draw(); return; }
        var St = stories(), k = St.indexOf(find(S.story)) + d; if (St[k]) open(St[k].id, d < 0);
      }
    };
  })();

  /* ---------- calendário ---------- */
  function drawCal() {
    var box = $('#v-cal'); if (!box) return; var P = posts().concat(stories()).filter(function (p) { return p.publishDate; }), by = {}, now = new Date(), tk = dayKey(now);
    P.forEach(function (p) { var k = p.publishDate.slice(0, 10); (by[k] = by[k] || []).push(p); });
    if (!S.month) { var here = P.some(function (p) { return p.publishDate.slice(0, 7) === tk.slice(0, 7); }), f = here || !P.length ? now : pd(P.slice().sort(byDate)[0].publishDate); S.month = [f.getFullYear(), f.getMonth()]; }
    var y = S.month[0], m = S.month[1], first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    var h = '<div class="calh"><button type="button" data-month="-1" aria-label="Mês anterior">' + SVG.left + '</button><h3>' + MES[m] + ' ' + y + '</h3><button type="button" data-month="1" aria-label="Próximo mês">' + SVG.right + '</button></div><div class="grid">' + DIA.map(function (d) { return '<div class="dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < first; i++) h += '<div class="day out"></div>';
    for (var d = 1; d <= days; d++) {
      var key = y + '-' + pad(m + 1) + '-' + pad(d), ps = by[key], t = key === tk ? ' today' : '', p = ps && ps[0], M = (p && p.media) || [];
      h += p ? '<button type="button" class="day has' + t + '" data-day="' + key + '" aria-label="' + d + ' de ' + MES[m] + ': ' + esc(p.title) + ', ' + stLabel(p).toLowerCase() + (ps.length > 1 ? ' e mais ' + (ps.length - 1) : '') + '">' + thumbHtml(M[0], p.title) + '<span class="d">' + d + '</span><span class="k">' + (ps.length > 1 ? '+' + (ps.length - 1) : M.some(function (x) { return x.type === 'video' || driveLink(x); }) ? SVG.play : M.length > 1 ? SVG.multi : '') + '</span><span class="h"><i class="k-' + stOf(p) + '"></i>' + esc(p.publishTime || '') + '</span></button>' : '<div class="day' + t + '"><span class="d">' + d + '</span></div>';
    }
    box.innerHTML = h + '</div><div class="legend">Toque em um dia com prévia para ver o post como ele vai aparecer no Instagram. <span><i class="k-ok"></i>Aprovado</span> <span><i class="k-wa"></i>Aguardando</span> <span><i class="k-aj"></i>Ajuste pedido</span></div>';
  }
  function openDay(key) {
    var L = all().filter(function (p) { return (p.publishDate || '').slice(0, 10) === key; }).sort(byDate), P = L.filter(function (p) { return p.format !== 'STORY'; });
    if (P.length) openPost(P[0], 0, P.concat(L.filter(function (p) { return p.format === 'STORY'; }))); else if (L.length) goTo(L[0].id);
  }

  /* ---------- eventos ---------- */
  function onScroll() { var fl = $('#float'), seg = $('#panel .seg'); if (!fl || !seg) return; var sh = seg.getBoundingClientRect().bottom < 0; fl.classList.toggle('show', sh); fl.setAttribute('aria-hidden', !sh); $$('button', fl).forEach(function (b) { b.tabIndex = sh ? 0 : -1; }); }
  function bulkOpen() { if (S.bulk.saving) return true; S.bulk.ids = null; return false; }
  root.addEventListener('click', function (e) {
    if (e.target.id === 'mod' || e.target.id === 'lb') { closeAll(); return; }
    var media = e.target.closest('#feed .strip [data-k]');
    if (media) {
      var art = media.closest('article'), id = art.dataset.id, a = S.adj[id];
      if (a && $('.spb', art)) { e.preventDefault(); pick(id, +media.dataset.k); }
      else if (media.tagName === 'A') return; // vídeo no Drive: segue o link
      else if (isMobile()) openPost(find(id), +media.dataset.k - 1); else zoom(media);
      return;
    }
    var t = e.target.closest('button'); if (!t) return; var d = t.dataset, dec = t.closest('.dec');
    if (d.close) closeAll();
    else if (d.ig) openPost(find(d.ig));
    else if (dec) onDec(dec.dataset.id, t);
    else if (d.bulk) onBulk(d.bulk);
    else if (d.next) goNext();
    else if (d.tab) { if (bulkOpen()) return; setTab(d.tab); drawBulk(); if (t.closest('#float')) window.scrollTo({ top: $('#panel').getBoundingClientRect().top + window.scrollY - 10, behavior: 'smooth' }); }
    else if (d.fmt || d.st) { if (bulkOpen()) return; if (d.fmt) S.fmt = d.fmt; else S.st = d.st; S.bulk.err = ''; hideNext(); applyFilters(); }
    else if (d.day) openDay(d.day);
    else if (d.month) { var n = new Date(S.month[0], S.month[1] + +d.month, 1); S.month = [n.getFullYear(), n.getMonth()]; drawCal(); }
    else if (d.goto) goTo(d.goto);
    else if (d.story) { if (!S.busy) story.open(d.story); }
    else if (d.sgo) story.go(+d.sgo);
    else if (t.id === 'sPause') story.toggle();
  });
  root.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.sum button,.btn'); if (!b || still) return; var r = b.getBoundingClientRect(), z = Math.max(r.width, r.height), s = document.createElement('span');
    s.className = 'rip'; s.style.cssText = 'width:' + z + 'px;height:' + z + 'px;left:' + (e.clientX - r.left - z / 2) + 'px;top:' + (e.clientY - r.top - z / 2) + 'px'; b.appendChild(s); setTimeout(function () { s.remove(); }, 650);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (S.data) closeAll(); return; }
    var dlg = $('#mod.on') || $('#lb.on');
    if (dlg && e.key === 'Tab') { // o foco fica dentro da janela aberta
      var F = $$('button,a[href],video[controls]', dlg).filter(function (x) { return x.offsetParent && getComputedStyle(x).visibility !== 'hidden'; }), k = F.indexOf(document.activeElement);
      if (e.shiftKey ? k <= 0 : k === F.length - 1) { e.preventDefault(); F[e.shiftKey ? F.length - 1 : 0].focus(); } return;
    }
    if (dlg || S.tab !== 'stories' || /^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') story.go(1); else if (e.key === 'ArrowLeft') story.go(-1);
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  // dentro do DAVAS OS: a gestão diz qual peça destacar e quando recarregar
  window.addEventListener('message', function (e) { if (e.origin !== location.origin || !e.data || e.data.davasPortal !== 1) return; if (e.data.reload) load(true); if (e.data.focus && S.data) goTo(String(e.data.focus)); });
  load(false);
  setInterval(function () { if (!document.hidden) load(true); }, PREVIEW ? 8000 : 30000);
})();
