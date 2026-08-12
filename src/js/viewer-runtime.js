// ============================================================
// VIEWER RUNTIME — SOMENTE LEITURA
// Este arquivo é injetado (inline) dentro do HTML único gerado por
// "Gerar versão para compartilhar". Ele não depende de db.js,
// excel-loader.js, chart-manager.js nem de upload algum — lê os
// dados de window.__SNAPSHOT__ (embutido no próprio arquivo) e
// apenas exibe: nada pode ser editado, enviado ou removido.
// ============================================================

(function () {
  const SNAPSHOT = window.__SNAPSHOT__ || { data: {}, chartCustom: {}, assets: {}, meta: {} };
  const DATA = SNAPSHOT.data || {};
  const CHART_CUSTOM = SNAPSHOT.chartCustom || {};
  const ASSETS = SNAPSHOT.assets || {};

  const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const integer = new Intl.NumberFormat('pt-BR');
  const el = id => document.getElementById(id);
  const setText = (id, value) => { if (el(id)) el(id).textContent = value; };

  function normalized(value) { return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, '-'); }
  function toNumber(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
    if (value === null || value === undefined || value === '') return 0;
    let s = String(value).trim().replace(/R\$/gi, '').replace(/%/g, '').replace(/\s/g, '');
    if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
    else if (s.includes(',')) s = s.replace(',', '.');
    else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
    else if (/^-?\d{1,3}\.\d{3}$/.test(s)) s = s.replace('.', '');
    const n = Number(s); return Number.isFinite(n) ? n : 0;
  }
  function pct(v) { if (v == null || v === '') return '—'; const n = toNumber(v), value = Math.abs(n) <= 1 ? n * 100 : n; return `${value.toFixed(1).replace('.', ',')}%`; }
  function percentValue(v) { const n = toNumber(v); return Math.abs(n) <= 1 ? n * 100 : n; }
  function basename(value) { const s = String(value || '').trim(); const parts = s.split(/[\\/]/); return parts[parts.length - 1]; }
  // Resolve imagens/PDFs: primeiro tenta o mapa de assets embutido (base64),
  // depois URL http(s) direta; sem depender de nenhuma pasta externa.
  function resolveAsset(value) {
    const s = String(value || '').trim();
    if (!s) return '';
    const key = basename(s);
    if (ASSETS[key]) return ASSETS[key];
    if (ASSETS[s]) return ASSETS[s];
    if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
    // Não embutido em base64 (modo "publicar link"): a página é servida no
    // mesmo domínio dos assets do projeto, então um caminho absoluto resolve
    // corretamente mesmo estando em /v/<slug>.
    return `/assets/${key}`;
  }
  function latest(rows, field) { for (let i = (rows || []).length - 1; i >= 0; i--) { const raw = rows[i][field]; if (raw !== '' && raw != null) return toNumber(raw); } return null; }
  function badge(value) { const text = value || '—'; return `<span class="status ${normalized(text)}">${text}</span>`; }
  function escapeHtml(value) { return String(value ?? '').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c])); }
  function table(id, rows, cols) { const target = el(id); if (!target) return; target.innerHTML = rows?.length ? `<table class="data-table"><thead><tr>${cols.map(c => `<th>${c.label}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td>${c.status ? badge(r[c.key]) : c.format ? c.format(r[c.key]) : escapeHtml(r[c.key] ?? '—')}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="muted empty">Sem dados preenchidos.</p>'; }
  function configMap(rows) { return Object.fromEntries((rows || []).map(r => [r.Campo, r.Valor])); }
  function excelDate(value) { const n = Number(value); if (Number.isFinite(n) && n > 30000) { const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000); return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(d); } if (!value) return '—'; const d = new Date(value); return Number.isNaN(d.getTime()) ? String(value) : new Intl.DateTimeFormat('pt-BR').format(d); }

  const charts = {};
  function chart(id, baseType, labels, datasets, extra = {}) {
    if (!el(id)) return;
    const custom = CHART_CUSTOM[id] || {};
    // O título customizado é aplicado independentemente do Chart.js ter
    // carregado ou não (ex.: sem internet para buscar a CDN de fallback) —
    // não faz sentido que uma falha na lib de gráficos esconda o título.
    const titleEl = document.getElementById(`${id}-title`);
    if (titleEl && custom.title) titleEl.textContent = custom.title;
    if (typeof Chart === 'undefined') return;
    const type = custom.type || baseType;
    const finalDatasets = datasets.map((ds, i) => {
      const c = custom.colors && custom.colors[i];
      if (!c) return ds;
      const copy = { ...ds };
      if (copy.backgroundColor) copy.backgroundColor = c.bg || copy.backgroundColor;
      if (copy.borderColor) copy.borderColor = c.border || copy.borderColor;
      return copy;
    });
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart(el(id), {
      type,
      data: { labels, datasets: finalDatasets },
      options: {
        responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, animation: { duration: 400 },
        plugins: { legend: { position: 'bottom', labels: { color: '#d9dde5', usePointStyle: true, boxWidth: 7, font: { size: 10 } } } },
        scales: { x: { grid: { display: false }, ticks: { color: '#aeb5c1', font: { size: 10 } } }, y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,.10)' }, ticks: { color: '#aeb5c1', font: { size: 10 } } } },
        ...extra
      }
    });
  }

  function render() {
    const cfg = configMap(DATA.config);
    const project = cfg.Projeto || 'Avenida 105';
    const responsible = cfg.Responsavel || 'Responsável não informado';
    const date = excelDate(cfg.DataAtualizacao);
    setText('project-name', project); setText('responsavel', responsible); setText('update-date', date);
    setText('cover-date', date); setText('cover-responsible', responsible); document.title = `${project} | Dashboard (visualização)`;
    if (cfg.ImagemCapa) { const src = resolveAsset(cfg.ImagemCapa); if (src) { const heroImg = el('hero-image')?.querySelector('img'); if (heroImg) heroImg.src = src; } }

    const previsto = latest(DATA.avancoSemanal, 'Previsto'), realizado = latest(DATA.avancoSemanal, 'Realizado');
    setText('kpi-previsto', previsto == null ? '—' : pct(previsto));
    setText('kpi-realizado', realizado == null ? '—' : pct(realizado));
    const desvio = previsto != null && realizado != null ? realizado - previsto : null;
    setText('kpi-desvio', desvio == null ? 'Aguardando preenchimento' : `${desvio >= 0 ? '+' : ''}${pct(desvio)} frente ao previsto`);
    setText('kpi-financeiro', money.format((DATA.fluxoSemanal || []).reduce((s, r) => s + toNumber(r.Aprovado), 0)));
    setText('kpi-equipe', integer.format((DATA.funcionarios || []).reduce((s, r) => s + toNumber(r.Numero), 0)));
    setText('kpi-criticos', integer.format((DATA.pontos || []).filter(r => normalized(r.Status) === 'critico').length));
    const closed = (DATA.contratacoes || []).reduce((s, r) => s + ['Obra', 'Suprimentos', 'Gerenciadora'].filter(k => normalized(r[k]) === 'fechado').length, 0);
    setText('kpi-contratos', integer.format(closed));

    chart('chart-weekly', 'bar', (DATA.avancoSemanal || []).map(r => r.Semana), [
      { label: 'Previsto', data: (DATA.avancoSemanal || []).map(r => percentValue(r.Previsto)), backgroundColor: 'rgba(237,28,36,.25)', borderColor: '#ed1c24', borderWidth: 1, borderRadius: 7 },
      { label: 'Realizado', data: (DATA.avancoSemanal || []).map(r => percentValue(r.Realizado)), backgroundColor: '#f5f5f5', borderColor: '#f5f5f5', borderRadius: 7 }
    ], { scales: { y: { beginAtZero: true, ticks: { callback: v => v + '%' } } } });

    chart('chart-cumulative', 'line', (DATA.avancoAcumulado || []).map(r => r.Mes), [
      { label: 'Previsto', data: (DATA.avancoAcumulado || []).map(r => percentValue(r.Previsto)), borderColor: '#ed1c24', backgroundColor: 'rgba(237,28,36,.08)', fill: true, tension: .35, spanGaps: true },
      { label: 'Realizado', data: (DATA.avancoAcumulado || []).map(r => percentValue(r.Realizado)), borderColor: '#f5f5f5', backgroundColor: 'rgba(23,32,51,.05)', fill: true, tension: .35, spanGaps: true }
    ], { scales: { y: { beginAtZero: true, ticks: { callback: v => v + '%' } } } });

    const curvaSRows = DATA.curvaS || [];
    const curvaSValue = (v, formatter) => v === null || v === undefined || String(v).trim() === '' ? null : formatter(v);
    const curvaField = (r, ...keys) => { for (const k of keys) { if (r && r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return r[k]; } return null; };
    chart('chart-scurve', 'line', curvaSRows.map(r => r.Mes), [
      { label: 'Físico previsto', data: curvaSRows.map(r => curvaSValue(curvaField(r, 'FísicoPrevisto', 'FisicoPrevisto'), toNumber)), borderColor: '#ed1c24', backgroundColor: 'rgba(237,28,36,.04)', pointRadius: 3, pointHoverRadius: 5, borderWidth: 2, tension: .35, spanGaps: false },
      { label: 'Físico realizado', data: curvaSRows.map(r => curvaSValue(curvaField(r, 'FísicoRealizado', 'FisicoRealizado'), toNumber)), borderColor: '#f5f5f5', backgroundColor: 'rgba(245,245,245,.04)', pointRadius: 3, pointHoverRadius: 5, borderWidth: 2, tension: .35, spanGaps: false },
      { label: 'Financeiro previsto', data: curvaSRows.map(r => curvaSValue(r.FinanceiroPrevisto, toNumber)), borderColor: '#7c3aed', borderDash: [6, 5], pointRadius: 3, pointHoverRadius: 5, borderWidth: 2, tension: .35, spanGaps: false },
      { label: 'Financeiro realizado', data: curvaSRows.map(r => curvaSValue(r.FinanceiroRealizado, toNumber)), borderColor: '#d97706', borderDash: [6, 5], pointRadius: 3, pointHoverRadius: 5, borderWidth: 2, tension: .35, spanGaps: false }
    ], {
      plugins: { legend: { position: 'bottom', labels: { color: '#d9dde5', usePointStyle: true, boxWidth: 7, font: { size: 10 } } }, tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${money.format(ctx.parsed.y)}` } } },
      scales: { x: { grid: { display: false }, ticks: { color: '#aeb5c1', font: { size: 10 } } }, y: { type: 'linear', position: 'left', beginAtZero: true, grid: { color: 'rgba(255,255,255,.10)' }, ticks: { color: '#aeb5c1', font: { size: 10 }, callback: v => money.format(v) } } }
    });

    chart('chart-fin-weekly', 'bar', (DATA.fluxoSemanal || []).map(r => r.Semana), [
      { label: 'Pedido', data: (DATA.fluxoSemanal || []).map(r => toNumber(r.Pedido)), backgroundColor: 'rgba(237,28,36,.25)', borderColor: '#ed1c24', borderWidth: 1, borderRadius: 7 },
      { label: 'Aprovado', data: (DATA.fluxoSemanal || []).map(r => toNumber(r.Aprovado)), backgroundColor: '#f5f5f5', borderColor: '#f5f5f5', borderRadius: 7 }
    ], { scales: { y: { beginAtZero: true, ticks: { callback: v => money.format(v) } } } });

    chart('chart-workers', 'bar', (DATA.funcionarios || []).map(r => r.Empresa), [
      { label: 'Funcionários', data: (DATA.funcionarios || []).map(r => toNumber(r.Numero)), backgroundColor: '#ed1c24', borderColor: '#ed1c24', borderRadius: 7 }
    ], { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, grid: { color: 'rgba(255,255,255,.10)' }, ticks: { precision: 0 } }, y: { grid: { display: false } } } });

    table('quarterly-table', DATA.fluxoTrimestral, [{ key: 'Mes', label: 'Mês' }, { key: 'Previsto', label: 'Previsto', format: v => money.format(toNumber(v)) }, { key: 'Realizado', label: 'Situação', status: true }]);
    table('points-table', DATA.pontos, [{ key: 'Item', label: 'Item' }, { key: 'Descricao', label: 'Descrição' }, { key: 'Responsavel', label: 'Responsável' }, { key: 'Status', label: 'Status', status: true }]);
    table('contracts-table', DATA.contratacoes, [{ key: 'Atividade', label: 'Atividade' }, { key: 'Obra', label: 'Obra', status: true }, { key: 'Suprimentos', label: 'Suprimentos', status: true }, { key: 'Gerenciadora', label: 'Gerenciadora', status: true }]);
    table('utilities-table', DATA.concessionarias, [{ key: 'N', label: '#' }, { key: 'Etapa', label: 'Etapa' }, { key: 'Status', label: 'Status', status: true }]);
    table('rocontec-table', DATA.rocontec, [{ key: 'Mes', label: 'Mês', format: excelDate }, { key: 'TaxaAdm', label: 'Taxa administrativa', status: true }, { key: 'Folha', label: 'Folha', status: true }]);

    const gallery = el('gallery');
    const fotos = (DATA.fotos || []).map(r => ({ Titulo: r.Titulo, url: resolveAsset(r.URL) })).filter(p => p.url);
    gallery.innerHTML = fotos.length ? fotos.map((p, i) => `<button class="photo" type="button" data-photo="${i}"><img loading="lazy" src="${p.url}" alt="${escapeHtml(p.Titulo || 'Foto da obra')}"><span>${escapeHtml(p.Titulo || 'Foto da obra')}</span></button>`).join('') : '<p class="muted empty">Nenhuma foto cadastrada.</p>';
    gallery.querySelectorAll('[data-photo]').forEach(btn => btn.addEventListener('click', () => openLightbox(fotos[Number(btn.dataset.photo)].Titulo, fotos[Number(btn.dataset.photo)].url)));

    const docsGrid = el('documents-grid');
    const docs = (DATA.documentos || []).map(r => ({ Titulo: r.Titulo, Categoria: r.Categoria, url: resolveAsset(r.Arquivo) })).filter(d => d.url);
    docsGrid.innerHTML = docs.length ? docs.map((d, i) => `
      <article class="document-card">
        <div class="doc-thumb" data-open-doc="${i}">▤</div>
        <div class="doc-body"><span class="doc-cat">${escapeHtml(d.Categoria || 'DOCUMENTO')}</span><p class="doc-title">${escapeHtml(d.Titulo || 'Documento')}</p></div>
        <div class="doc-actions"><button class="btn btn-secondary" type="button" data-open-doc="${i}">Abrir PDF</button></div>
      </article>`).join('') : '<p class="documents-empty">Nenhum documento disponível nesta versão.</p>';
    docsGrid.querySelectorAll('[data-open-doc]').forEach(btn => btn.addEventListener('click', () => openPdfViewer(docs[Number(btn.dataset.openDoc)])));

    const layout = (DATA.layout || [])[0];
    const layoutUrl = layout ? resolveAsset(layout.URL) : '';
    if (layoutUrl) {
      el('layout-card').style.backgroundImage = `url("${layoutUrl}")`;
      el('layout-card').innerHTML = `<a href="${layoutUrl}" target="_blank" rel="noopener">Abrir ${escapeHtml(layout.Titulo || 'layout')}</a>`;
    } else {
      el('layout-card').innerHTML = '<span>Nenhum layout disponível.</span>';
    }
  }

  function openLightbox(title, url) { el('lightbox-image').src = url; setText('lightbox-title', title || 'Foto da obra'); el('lightbox').classList.add('open'); el('lightbox').setAttribute('aria-hidden', 'false'); }
  function closeLightbox() { el('lightbox').classList.remove('open'); el('lightbox').setAttribute('aria-hidden', 'true'); }
  function openPdfViewer(doc) {
    const modal = el('project-pdf-modal'), frame = el('project-pdf-frame');
    el('project-pdf-title').textContent = doc.Titulo || 'Documento';
    el('project-pdf-label').textContent = doc.Categoria || 'DOCUMENTO';
    el('project-pdf-new-tab').href = doc.url;
    frame.src = doc.url;
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
  }
  function closePdfViewer() {
    const modal = el('project-pdf-modal'), frame = el('project-pdf-frame');
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); frame.src = ''; document.body.style.overflow = '';
  }

  document.addEventListener('DOMContentLoaded', () => {
    render();
    el('lightbox-close')?.addEventListener('click', closeLightbox);
    el('lightbox')?.addEventListener('click', e => { if (e.target === el('lightbox')) closeLightbox(); });
    el('project-pdf-close')?.addEventListener('click', closePdfViewer);
    document.querySelectorAll('[data-pdf-close]').forEach(n => n.addEventListener('click', closePdfViewer));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeLightbox(); closePdfViewer(); } });
    document.querySelectorAll('[data-scroll]').forEach(btn => btn.addEventListener('click', () => document.querySelector(btn.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' })));

    const navLinks = [...document.querySelectorAll('.top-nav a[href^="#"]')];
    const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${visible.target.id}`));
    }, { rootMargin: '-25% 0px -65%', threshold: [0, .25, .6] });
    sections.forEach(s => observer.observe(s));

    const slides = Array.from(document.querySelectorAll('#hero-image .hero-slide'));
    if (slides.length > 1) { let idx = 0; setInterval(() => { slides[idx].classList.remove('active'); idx = (idx + 1) % slides.length; slides[idx].classList.add('active'); }, 4000); }

    const printBtn = el('pdf-export-btn');
    printBtn?.addEventListener('click', () => window.print());

    const trigger = el('admin-trigger-btn'), adminModal = el('admin-modal'), adminClose = el('admin-modal-close');
    if (trigger && adminModal && adminClose) {
      trigger.addEventListener('click', () => { adminModal.classList.add('open'); adminModal.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; });
      const closeAdmin = () => { adminModal.classList.remove('open'); adminModal.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; };
      adminClose.addEventListener('click', closeAdmin);
      adminModal.querySelectorAll('[data-admin-close]').forEach(n => n.addEventListener('click', closeAdmin));
    }

    el('loading')?.classList.add('hidden');
  });
})();
