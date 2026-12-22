/* DAVAS OS · Portal do cliente (0.48.0) — Posts, Stories e Calendário; aprovar ou pedir ajuste por slide; prazo de aprovação.
   Sem dependências. Com data-preview="1" (miniatura dentro do DAVAS OS) é só leitura e se atualiza sozinho. */
(function () {
  'use strict';
  var root = document.getElementById('portal');
  if (!root) return;
  var API = root.getAttribute('data-api');
  var PREVIEW = root.getAttribute('data-preview') === '1';
  var MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DIA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var FMT = { CARROSSEL: 'Carrossel', REELS: 'Reels', STATIC: 'Post', STORY: 'Story', VIDEO_ADS: 'Vídeo', INSTITUTIONAL: 'Vídeo' };
  var S = { data: null, tab: 'posts', filter: '*', adj: null, notes: [], slide: 0, busy: false, month: null, focus: '', sig: '' };
  var nameKey = 'davas_portal_name';
  function savedName() { try { return localStorage.getItem(nameKey) || ''; } catch (e) { return ''; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pd(s) { var p = String(s || '').slice(0, 10).split('-'); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
  function dOnly(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function ddmm(d) { return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function fdate(p) { if (!p.publishDate) return 'Sem data'; var d = pd(p.publishDate); return DIA[d.getDay()] + ', ' + d.getDate() + ' de ' + MES[d.getMonth()]; }
  function toast(msg) { var el = document.createElement('div'); el.className = 'pt-toast'; el.setAttribute('role', 'status'); el.textContent = msg; document.body.appendChild(el); setTimeout(function () { el.remove(); }, 2800); }
  function initials(n) { return esc(String(n || 'C').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase()); }

  function posts() { return ((S.data && S.data.posts) || []).filter(function (p) { return p.format !== 'STORY'; }).sort(function (a, b) { return (a.publishDate + a.publishTime).localeCompare(b.publishDate + b.publishTime); }); }
  function stories() { return ((S.data && S.data.posts) || []).filter(function (p) { return p.format === 'STORY'; }).sort(function (a, b) { return (a.publishDate + a.publishTime).localeCompare(b.publishDate + b.publishTime); }); }
  function stOf(p) { return p.status === 'APPROVED' || p.status === 'PUBLISHED' ? 'ok' : p.status === 'CHANGES_REQUESTED' ? 'aj' : 'wa'; }
  function lead() { var n = S.data && S.data.client ? +S.data.client.leadDays : 3; return isNaN(n) ? 3 : n; }
  function dlOf(p) { if (!p.publishDate) return null; var d = pd(p.publishDate); d.setDate(d.getDate() - lead()); return dOnly(d); }
  function dlHtml(p) {
    var d = dlOf(p); if (!d) return ''; var n = Math.round((d - dOnly(new Date())) / 864e5); var clk = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    if (n < 0) return '<div class="pt-dl late">' + clk + 'Prazo de aprovação encerrado em ' + ddmm(d) + '. Fale com a DAVAS para manter a data do post.</div>';
    if (n === 0) return '<div class="pt-dl soon">' + clk + 'O prazo para aprovar termina hoje</div>';
    if (n === 1) return '<div class="pt-dl soon">' + clk + 'O prazo para aprovar termina amanhã (' + ddmm(d) + ')</div>';
    return '<div class="pt-dl">' + clk + 'Aprove até ' + ddmm(d) + ' para manter a data de publicação</div>';
  }
  function mediaHtml(m, k) {
    // 0.48.1 · Reels guardado no Drive: a capa abre o vídeo em outra aba
    if (m.link && /^https:\/\/drive\.google\.com\//.test(m.link)) return '<a class="pt-vid" data-k="' + k + '" href="' + esc(m.link) + '" target="_blank" rel="noopener"><img src="' + esc(m.url) + '" alt="" loading="lazy"><span class="pt-play">▶ Assistir o vídeo</span></a>';
    return m.type === 'video' ? '<video data-k="' + k + '" src="' + esc(m.url) + '#t=0.5" muted playsinline loop preload="metadata" controls></video>' : '<img data-k="' + k + '" src="' + esc(m.url) + '" alt="" loading="lazy">';
  }
  function coverHtml(p) {
    var m = p.media && p.media[0]; if (!m) return '<span class="pt-ph">' + esc(p.title) + '</span>';
    return m.type === 'video' ? '<video src="' + esc(m.url) + '#t=0.5" muted playsinline preload="metadata"></video>' : '<img src="' + esc(m.url) + '" alt="" loading="lazy">';
  }

  /* ---------- carregar ---------- */
  function sigOf(j) { return JSON.stringify((j.posts || []).map(function (p) { return [p.id, p.status, p.title, p.caption, p.publishDate, p.publishTime, (p.media || []).length, (p.comments || []).length]; })) + JSON.stringify(j.client || {}); }
  function load(quiet) {
    fetch(API, { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) { if (!quiet) root.innerHTML = '<main class="pt-empty"><b>Este link não está disponível.</b><span>Peça à DAVAS um novo link do portal.</span></main>'; return; }
      var sig = sigOf(j); if (quiet && (sig === S.sig || S.adj || S.busy)) return;
      S.sig = sig; S.data = j; applyBrand(); render();
    }).catch(function () { if (!quiet) root.innerHTML = '<main class="pt-empty"><b>Não foi possível carregar.</b><span>Verifique sua conexão e tente de novo.</span></main>'; });
  }
  function applyBrand() {
    var b = (S.data.client && S.data.client.brand) || {}; var st = document.documentElement.style;
    if (b.primary) st.setProperty('--primary', b.primary); if (b.accent) st.setProperty('--accent', b.accent); if (b.highlight) st.setProperty('--hi', b.highlight);
    document.title = 'Portal do cliente · ' + ((S.data.client && S.data.client.name) || 'DAVAS');
  }
  function send(p, action, comment, done) {
    if (PREVIEW) { toast('Aqui é só a visualização. Quem responde é o cliente, pelo link dele.'); return; }
    if (S.busy) return; S.busy = true;
    var nm = (document.getElementById('pt-name') || {}).value || savedName();
    try { if (nm) localStorage.setItem(nameKey, nm); } catch (e) { }
    fetch(API + '/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', body: JSON.stringify({ contentId: p.id, action: action, comment: comment || '', name: nm }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) { S.busy = false; if (!res.ok) { toast((res.j && res.j.message) || 'Não foi possível enviar.'); render(); return; } S.data = res.j; S.sig = sigOf(res.j); if (done) done(res.j); else { toast(res.j.message || 'Enviado.'); render(); } })
      .catch(function () { S.busy = false; toast('Sem conexão. Tente de novo.'); render(); });
  }

  /* ---------- telas ---------- */
  function head() {
    var c = S.data.client || {}; var P = posts(), St = stories();
    var first = P[0] && P[0].publishDate ? pd(P[0].publishDate) : null, last = P.length && P[P.length - 1].publishDate ? pd(P[P.length - 1].publishDate) : null;
    var period = first ? (first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear() ? MES[first.getMonth()] + ' de ' + first.getFullYear() : MES[first.getMonth()] + ' de ' + first.getFullYear() + ' a ' + MES[last.getMonth()] + ' de ' + last.getFullYear()) : '';
    return '<div class="pt-top"><div class="pt-bar">PORTAL <b>DAVAS</b></div><div class="pt-id">' +
      (c.logo ? '<img class="pt-av" src="' + esc(c.logo) + '" alt="">' : '<span class="pt-av">' + initials(c.name) + '</span>') +
      '<div><h1>' + esc(c.name) + '</h1><p>Conteúdos' + (period ? ' · ' + esc(period) : '') + '</p></div></div></div>' +
      '<div class="pt-panel"><nav class="pt-seg" role="tablist"><div class="pt-tabs">' +
      [['posts', 'Post’s'], ['stories', 'Stories'], ['cal', 'Calendário']].map(function (t) { return '<button role="tab" aria-selected="' + (S.tab === t[0]) + '" class="' + (S.tab === t[0] ? 'on' : '') + '" data-tab="' + t[0] + '">' + t[1] + (t[0] === 'stories' && St.length ? ' <i>' + St.length + '</i>' : '') + '</button>'; }).join('') + '</div></nav></div>';
  }
  function progress(P) {
    var c = { ok: 0, aj: 0, wa: 0 }; P.forEach(function (p) { c[stOf(p)]++; }); var n = P.length || 1;
    var chip = function (k, dot, label) { return '<button class="' + (S.filter === k ? 'on' : '') + '" data-filter="' + k + '" aria-pressed="' + (S.filter === k) + '">' + (dot ? '<i class="d ' + dot + '"></i>' : '') + label + ' <b>' + (k === '*' ? P.length : c[k]) + '</b></button>'; };
    return '<div class="pt-prog"><div class="pt-progrow"><b>' + c.ok + ' de ' + P.length + ' posts aprovados</b><span>' + Math.round(c.ok / n * 100) + '%</span></div>' +
      '<div class="pt-track"><i class="k-ok" style="width:' + (c.ok / n * 100) + '%"></i><i class="k-aj" style="width:' + (c.aj / n * 100) + '%"></i></div>' +
      '<div class="pt-chips">' + chip('*', '', 'Todos') + chip('ok', 'k-ok', 'Aprovados') + chip('wa', 'k-wa', 'Aguardando aprovação') + chip('aj', 'k-aj', 'Ajustes pedidos') + '</div>' +
      (c.wa > 1 && !PREVIEW ? '<div class="pt-bulk"><span>' + c.wa + ' posts esperam a sua aprovação.</span><button class="pt-btn ghost" data-bulk="1">Aprovar todos de uma vez</button></div>' : '') + '</div>';
  }
  function adjForm(p) {
    var multi = (p.media || []).length > 1;
    return '<div class="pt-ajf">' + (multi ? '<div class="pt-lbl">Sobre qual parte é o comentário?</div><div class="pt-sp"><button class="' + (S.slide === 0 ? 'on' : '') + '" data-slide="0">Post todo</button>' + p.media.map(function (m, k) { return '<button class="' + (S.slide === k + 1 ? 'on' : '') + '" data-slide="' + (k + 1) + '" aria-label="Slide ' + (k + 1) + '">' + (k + 1) + '</button>'; }).join('') + '</div>' : '') +
      (S.notes.length ? '<div class="pt-nl">' + S.notes.map(function (x, i) { return '<div><b>' + (x.s ? 'Slide ' + x.s : 'Geral') + '</b><span>' + esc(x.t) + '</span><button data-rmnote="' + i + '" aria-label="Remover comentário">×</button></div>'; }).join('') + '</div>' : '') +
      '<textarea id="pt-adj" placeholder="' + (multi ? 'O que você gostaria de ajustar? Para falar de um slide, escolha o número acima.' : 'O que você gostaria de ajustar? Ex.: trocar a foto, mudar uma palavra da legenda…') + '"></textarea>' +
      (savedName() ? '' : '<input id="pt-name" class="pt-name" placeholder="Seu nome (opcional)" maxlength="60">') +
      '<div class="pt-ajr">' + (multi ? '<button class="pt-btn ghost" data-addnote="1">+ Outro comentário</button>' : '') + '<span></span><button class="pt-btn ghost" data-cancel="1">Cancelar</button><button class="pt-btn ok" data-sendadj="1">Enviar ajuste</button></div></div>';
  }
  function card(p, i) {
    var st = stOf(p), n = (p.media || []).length; var last = (p.comments || []).filter(function (x) { return x.fromClient; }).slice(-1)[0];
    var chipTxt = st === 'ok' ? (p.status === 'PUBLISHED' ? 'Publicado' : 'Aprovado') : st === 'aj' ? 'Ajuste pedido' : 'Aguardando aprovação';
    var body;
    if (S.adj === p.id) body = adjForm(p);
    else if (st === 'wa') body = dlHtml(p) + '<div class="pt-acts"><button class="pt-btn ok" data-approve="' + esc(p.id) + '">Aprovar</button><button class="pt-btn aj" data-adjust="' + esc(p.id) + '">Pedir ajuste</button></div>';
    else body = '<div class="pt-decided ' + st + '"><div>' + (st === 'ok' ? 'Aprovado' + (p.status === 'PUBLISHED' ? ' e publicado' : '') : 'Ajuste solicitado · a DAVAS está revisando') + (st === 'aj' && last ? '<small>' + esc(last.comment) + '</small>' : '') + '</div></div>';
    return '<article class="pt-post' + (S.focus === p.id ? ' focus' : '') + '" data-id="' + esc(p.id) + '"><header><span class="pt-n">' + ('0' + (i + 1)).slice(-2) + '</span><div class="pt-meta"><small>' + esc(FMT[p.format] || 'Post') + (n ? ' · ' + n + (n > 1 ? ' mídias' : ' mídia') : '') + '</small><h2>' + esc(p.title) + '</h2></div>' +
      '<div class="pt-date"><b>' + esc(fdate(p)) + '</b>' + esc(p.publishTime || '') + '<span class="pt-chip ' + st + '">' + chipTxt + '</span></div></header>' +
      '<div class="pt-body' + (n === 1 ? ' one' : '') + '">' + (n ? '<div class="pt-strip">' + p.media.map(function (m, k) { return mediaHtml(m, k + 1); }).join('') + '</div>' : '') +
      '<div class="pt-cap">' + (p.caption ? '<pre>' + esc(p.caption) + '</pre>' : '') + body + '</div></div></article>';
  }
  function viewPosts() {
    var P = posts(); if (!P.length) return '<div class="pt-none"><b>Nenhum conteúdo por aqui ainda</b><span>Assim que a DAVAS enviar os posts para aprovação, eles aparecem nesta página.</span></div>';
    var list = P.map(function (p, i) { return [p, i]; }).filter(function (x) { return S.filter === '*' || stOf(x[0]) === S.filter; });
    return progress(P) + (list.length ? list.map(function (x) { return card(x[0], x[1]); }).join('') : '<div class="pt-none"><span>Nenhum post nesta situação.</span></div>');
  }
  function viewStories() {
    var St = stories(); if (!St.length) return '<div class="pt-none"><b>Nenhum story por aqui ainda</b><span>Os stories do período aparecem aqui quando forem enviados.</span></div>';
    return '<div class="pt-stories">' + St.map(function (p) { var st = stOf(p); return '<article class="pt-story' + (S.focus === p.id ? ' focus' : '') + '" data-id="' + esc(p.id) + '"><div class="pt-sframe">' + coverHtml(p) + '</div><h2>' + esc(p.title) + '</h2><small>' + esc(fdate(p)) + '</small>' +
      (st === 'wa' ? '<div class="pt-acts"><button class="pt-btn ok" data-approve="' + esc(p.id) + '">Aprovar</button><button class="pt-btn aj" data-adjust="' + esc(p.id) + '">Ajuste</button></div>' + (S.adj === p.id ? adjForm(p) : '') : '<span class="pt-chip ' + st + '">' + (st === 'ok' ? 'Aprovado' : 'Ajuste pedido') + '</span>') + '</article>'; }).join('') + '</div>';
  }
  function viewCal() {
    var P = posts().concat(stories()).filter(function (p) { return p.publishDate; }); var by = {}; P.forEach(function (p) { (by[p.publishDate.slice(0, 10)] = by[p.publishDate.slice(0, 10)] || []).push(p); });
    if (!S.month) { var f = P[0] ? pd(P[0].publishDate) : new Date(); var now = new Date(); if (P.some(function (p) { var d = pd(p.publishDate); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); })) f = now; S.month = [f.getFullYear(), f.getMonth()]; }
    var y = S.month[0], m = S.month[1], first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(); var t = new Date(); var tk = t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2);
    var h = '<div class="pt-calh"><button data-month="-1" aria-label="Mês anterior">‹</button><h3>' + MES[m] + ' ' + y + '</h3><button data-month="1" aria-label="Próximo mês">›</button></div><div class="pt-cal">' + DIA.map(function (d) { return '<div class="dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < first; i++) h += '<div class="day out"></div>';
    for (var d = 1; d <= days; d++) { var key = y + '-' + ('0' + (m + 1)).slice(-2) + '-' + ('0' + d).slice(-2); var ps = by[key];
      h += ps ? '<button class="day has st-' + stOf(ps[0]) + (key === tk ? ' today' : '') + '" data-goto="' + esc(ps[0].id) + '" aria-label="' + d + ' de ' + MES[m] + ': ' + esc(ps[0].title) + '">' + coverHtml(ps[0]) + '<span class="d">' + d + '</span>' + (ps.length > 1 ? '<span class="more">+' + (ps.length - 1) + '</span>' : '') + '<span class="h">' + esc(ps[0].publishTime || '') + '</span></button>' : '<div class="day' + (key === tk ? ' today' : '') + '"><span class="d">' + d + '</span></div>'; }
    return h + '</div><p class="pt-legend">Toque em um dia com prévia para ir até o post. A borda mostra a situação: verde aprovado, amarelo ajuste, cinza aguardando.</p>';
  }
  function render() {
    if (!S.data) return; var keep = document.getElementById('pt-adj'); var draft = keep ? keep.value : '';
    var pend = posts().filter(function (p) { return stOf(p) === 'wa'; }).length;
    root.innerHTML = head() + '<main class="pt-main' + (PREVIEW ? ' preview' : '') + '">' + (S.tab === 'posts' ? viewPosts() : S.tab === 'stories' ? viewStories() : viewCal()) + '<footer>Portal do cliente · DAVAS · davas.com.br</footer></main>' +
      (S.tab === 'posts' && pend && !S.adj ? '<button class="pt-next" data-next="1">Próximo pendente <b>' + pend + '</b> ↓</button>' : '');
    var ta = document.getElementById('pt-adj'); if (ta && draft) ta.value = draft;
    if (S.focus) { var el = root.querySelector('[data-id="' + (window.CSS && CSS.escape ? CSS.escape(S.focus) : S.focus) + '"]'); if (el && S._scroll) { S._scroll = false; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  }
  function goTo(id) { var p = (S.data.posts || []).filter(function (x) { return x.id === id; })[0]; if (!p) return; S.tab = p.format === 'STORY' ? 'stories' : 'posts'; S.filter = '*'; S.focus = id; S._scroll = true; render(); }

  root.addEventListener('click', function (e) {
    var t = e.target.closest('button,[data-goto]'); if (!t) return; var d = t.dataset; var all = (S.data && S.data.posts) || []; var find = function (id) { return all.filter(function (x) { return x.id === id; })[0]; };
    if (d.tab) { S.tab = d.tab; S.adj = null; render(); window.scrollTo(0, 0); }
    else if (d.filter) { S.filter = d.filter; render(); }
    else if (d.approve) { var p = find(d.approve); if (p) send(p, 'approve'); }
    else if (d.adjust) { if (PREVIEW) { toast('Aqui é só a visualização. Quem responde é o cliente, pelo link dele.'); return; } S.adj = d.adjust; S.notes = []; S.slide = 0; render(); var ta = document.getElementById('pt-adj'); if (ta) ta.focus(); }
    else if (d.cancel) { S.adj = null; S.notes = []; render(); }
    else if (d.slide !== undefined) { S.slide = +d.slide; render(); var ta2 = document.getElementById('pt-adj'); if (ta2) ta2.focus(); }
    else if (d.addnote) { var v = (document.getElementById('pt-adj') || {}).value || ''; if (!v.trim()) { toast('Escreva o comentário antes.'); return; } S.notes.push({ s: S.slide, t: v.trim() }); document.getElementById('pt-adj').value = ''; S.slide = 0; render(); }
    else if (d.rmnote !== undefined) { S.notes.splice(+d.rmnote, 1); render(); }
    else if (d.sendadj) { var v2 = ((document.getElementById('pt-adj') || {}).value || '').trim(); var notes = S.notes.slice(); if (v2) notes.push({ s: S.slide, t: v2 }); if (!notes.length) { toast('Escreva o que precisa ajustar.'); return; }
      var p2 = find(S.adj); var text = notes.map(function (x) { return (x.s ? 'Slide ' + x.s : 'Geral') + ': ' + x.t; }).join('\n'); if (p2) send(p2, 'changes', text, function (j) { S.adj = null; S.notes = []; toast(j.message || 'Ajuste enviado para a DAVAS.'); render(); }); }
    else if (d.bulk) { var pend = posts().filter(function (p) { return stOf(p) === 'wa'; }); if (!pend.length) return; var k = 0; var step = function () { if (k >= pend.length) { toast(pend.length + ' posts aprovados.'); render(); return; } send(pend[k++], 'approve', '', step); }; step(); }
    else if (d.next) { var nx = posts().filter(function (p) { return stOf(p) === 'wa'; })[0]; if (nx) goTo(nx.id); }
    else if (d.month) { var mm = S.month[1] + (+d.month), yy = S.month[0]; if (mm < 0) { mm = 11; yy--; } if (mm > 11) { mm = 0; yy++; } S.month = [yy, mm]; render(); }
    else if (d.goto) { goTo(d.goto); }
  });
  // dentro do DAVAS OS: a gestão diz qual peça destacar e quando recarregar
  window.addEventListener('message', function (e) { if (e.origin !== location.origin || !e.data || e.data.davasPortal !== 1) return; if (e.data.reload) load(true); if (e.data.focus && S.data) goTo(String(e.data.focus)); });
  load(false);
  setInterval(function () { if (!document.hidden) load(true); }, PREVIEW ? 8000 : 30000);
})();
