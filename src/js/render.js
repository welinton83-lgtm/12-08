// ============================================================
// RENDERIZAÇÃO DO PAINEL
// Mesma lógica visual da V1 (script.js), adaptada para:
//  - usar ChartManager (gráficos customizáveis) em vez de Chart.js direto
//  - resolver imagens locais (./assets/...) em vez de Google Drive
//  - delegar fotos/documentos para documents.js (upload + IndexedDB)
// ============================================================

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
// Resolve imagens: URL completa (http) passa direto; caminho local usa a pasta assets/
function resolveAsset(value) {
  const s = String(value || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s) || s.startsWith('blob:') || s.startsWith('data:')) return s;
  if (s.startsWith('./') || s.startsWith('/')) return s;
  return `./assets/${s}`;
}
function latest(rows, field) { for (let i = (rows || []).length - 1; i >= 0; i--) { const raw = rows[i][field]; if (raw !== '' && raw != null) return toNumber(raw); } return null; }
function badge(value) { const text = value || '—'; return `<span class="status ${normalized(text)}">${text}</span>`; }
function escapeHtml(value) { return String(value ?? '').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c])); }
function table(id, rows, cols) { const target = el(id); if (!target) return; target.innerHTML = rows?.length ? `<table class="data-table"><thead><tr>${cols.map(c => `<th>${c.label}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td>${c.status ? badge(r[c.key]) : c.format ? c.format(r[c.key]) : escapeHtml(r[c.key] ?? '—')}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="muted empty">Sem dados preenchidos.</p>'; }
function configMap(rows) { return Object.fromEntries((rows || []).map(r => [r.Campo, r.Valor])); }
function excelDate(value) { const n = Number(value); if (Number.isFinite(n) && n > 30000) { const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000); return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(d); } if (!value) return '—'; const d = new Date(value); return Number.isNaN(d.getTime()) ? String(value) : new Intl.DateTimeFormat('pt-BR').format(d); }

let CURRENT_DATA = null;

async function render(data) {
  CURRENT_DATA = data;
  const cfg = configMap(data.config);
  const project = cfg.Projeto || 'Avenida 105';
  const responsible = cfg.Responsavel || 'Responsável não informado';
  const date = excelDate(cfg.DataAtualizacao);
  setText('project-name', project); setText('responsavel', responsible); setText('update-date', date);
  setText('cover-date', date); setText('cover-responsible', responsible); document.title = `${project} | Dashboard`;
  if (cfg.ImagemCapa) { const heroImg = el('hero-image')?.querySelector('img'); if (heroImg) heroImg.src = resolveAsset(cfg.ImagemCapa); }

  const previsto = latest(data.avancoSemanal, 'Previsto'), realizado = latest(data.avancoSemanal, 'Realizado');
  setText('kpi-previsto', previsto == null ? '—' : pct(previsto));
  setText('kpi-realizado', realizado == null ? '—' : pct(realizado));
  const desvio = previsto != null && realizado != null ? realizado - previsto : null;
  setText('kpi-desvio', desvio == null ? 'Aguardando preenchimento' : `${desvio >= 0 ? '+' : ''}${pct(desvio)} frente ao previsto`);
  setText('kpi-financeiro', money.format((data.fluxoSemanal || []).reduce((s, r) => s + toNumber(r.Aprovado), 0)));
  setText('kpi-equipe', integer.format((data.funcionarios || []).reduce((s, r) => s + toNumber(r.Numero), 0)));
  setText('kpi-criticos', integer.format((data.pontos || []).filter(r => normalized(r.Status) === 'critico').length));
  const closed = (data.contratacoes || []).reduce((s, r) => s + ['Obra', 'Suprimentos', 'Gerenciadora'].filter(k => normalized(r[k]) === 'fechado').length, 0);
  setText('kpi-contratos', integer.format(closed));

  ChartManager.render('chart-weekly', 'bar', (data.avancoSemanal || []).map(r => r.Semana), [
    { label: 'Previsto', data: (data.avancoSemanal || []).map(r => percentValue(r.Previsto)), backgroundColor: 'rgba(237,28,36,.25)', borderColor: '#ed1c24', borderWidth: 1, borderRadius: 7 },
    { label: 'Realizado', data: (data.avancoSemanal || []).map(r => percentValue(r.Realizado)), backgroundColor: '#f5f5f5', borderColor: '#f5f5f5', borderRadius: 7 }
  ], { scales: { y: { beginAtZero: true, ticks: { callback: v => v + '%' } } } });

  ChartManager.render('chart-cumulative', 'line', (data.avancoAcumulado || []).map(r => r.Mes), [
    { label: 'Previsto', data: (data.avancoAcumulado || []).map(r => percentValue(r.Previsto)), borderColor: '#ed1c24', backgroundColor: 'rgba(237,28,36,.08)', fill: true, tension: .35, spanGaps: true },
    { label: 'Realizado', data: (data.avancoAcumulado || []).map(r => percentValue(r.Realizado)), borderColor: '#f5f5f5', backgroundColor: 'rgba(23,32,51,.05)', fill: true, tension: .35, spanGaps: true }
  ], { scales: { y: { beginAtZero: true, ticks: { callback: v => v + '%' } } } });

  const curvaSRows = data.curvaS || [];
  const curvaSValue = (v, formatter) => v === null || v === undefined || String(v).trim() === '' ? null : formatter(v);
  const curvaField = (r, ...keys) => { for (const k of keys) { if (r && r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return r[k]; } return null; };
  ChartManager.render('chart-scurve', 'line', curvaSRows.map(r => r.Mes), [
    { label: 'Físico previsto', data: curvaSRows.map(r => curvaSValue(curvaField(r, 'FísicoPrevisto', 'FisicoPrevisto'), toNumber)), borderColor: '#ed1c24', backgroundColor: 'rgba(237,28,36,.04)', pointRadius: 3, pointHoverRadius: 5, borderWidth: 2, tension: .35, spanGaps: false },
    { label: 'Físico realizado', data: curvaSRows.map(r => curvaSValue(curvaField(r, 'FísicoRealizado', 'FisicoRealizado'), toNumber)), borderColor: '#f5f5f5', backgroundColor: 'rgba(245,245,245,.04)', pointRadius: 3, pointHoverRadius: 5, borderWidth: 2, tension: .35, spanGaps: false },
    { label: 'Financeiro previsto', data: curvaSRows.map(r => curvaSValue(r.FinanceiroPrevisto, toNumber)), borderColor: '#7c3aed', borderDash: [6, 5], pointRadius: 3, pointHoverRadius: 5, borderWidth: 2, tension: .35, spanGaps: false },
    { label: 'Financeiro realizado', data: curvaSRows.map(r => curvaSValue(r.FinanceiroRealizado, toNumber)), borderColor: '#d97706', borderDash: [6, 5], pointRadius: 3, pointHoverRadius: 5, borderWidth: 2, tension: .35, spanGaps: false }
  ], {
    plugins: { legend: { position: 'bottom', labels: { color: '#d9dde5', usePointStyle: true, boxWidth: 7, font: { size: 10 } } }, tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${money.format(ctx.parsed.y)}` } } },
    scales: { x: { grid: { display: false }, ticks: { color: '#aeb5c1', font: { size: 10 } } }, y: { type: 'linear', position: 'left', beginAtZero: true, grid: { color: 'rgba(255,255,255,.10)' }, ticks: { color: '#aeb5c1', font: { size: 10 }, callback: v => money.format(v) } } }
  });

  ChartManager.render('chart-fin-weekly', 'bar', (data.fluxoSemanal || []).map(r => r.Semana), [
    { label: 'Pedido', data: (data.fluxoSemanal || []).map(r => toNumber(r.Pedido)), backgroundColor: 'rgba(237,28,36,.25)', borderColor: '#ed1c24', borderWidth: 1, borderRadius: 7 },
    { label: 'Aprovado', data: (data.fluxoSemanal || []).map(r => toNumber(r.Aprovado)), backgroundColor: '#f5f5f5', borderColor: '#f5f5f5', borderRadius: 7 }
  ], { scales: { y: { beginAtZero: true, ticks: { callback: v => money.format(v) } } } });

  ChartManager.render('chart-workers', 'bar', (data.funcionarios || []).map(r => r.Empresa), [
    { label: 'Funcionários', data: (data.funcionarios || []).map(r => toNumber(r.Numero)), backgroundColor: '#ed1c24', borderColor: '#ed1c24', borderRadius: 7 }
  ], { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, grid: { color: 'rgba(255,255,255,.10)' }, ticks: { precision: 0 } }, y: { grid: { display: false } } } });

  table('quarterly-table', data.fluxoTrimestral, [{ key: 'Mes', label: 'Mês' }, { key: 'Previsto', label: 'Previsto', format: v => money.format(toNumber(v)) }, { key: 'Realizado', label: 'Situação', status: true }]);
  table('points-table', data.pontos, [{ key: 'Item', label: 'Item' }, { key: 'Descricao', label: 'Descrição' }, { key: 'Responsavel', label: 'Responsável' }, { key: 'Status', label: 'Status', status: true }]);
  table('contracts-table', data.contratacoes, [{ key: 'Atividade', label: 'Atividade' }, { key: 'Obra', label: 'Obra', status: true }, { key: 'Suprimentos', label: 'Suprimentos', status: true }, { key: 'Gerenciadora', label: 'Gerenciadora', status: true }]);
  table('utilities-table', data.concessionarias, [{ key: 'N', label: '#' }, { key: 'Etapa', label: 'Etapa' }, { key: 'Status', label: 'Status', status: true }]);
  table('rocontec-table', data.rocontec, [{ key: 'Mes', label: 'Mês', format: excelDate }, { key: 'TaxaAdm', label: 'Taxa administrativa', status: true }, { key: 'Folha', label: 'Folha', status: true }]);

  await PhotoManager.renderGallery('gallery', data.fotos || []);
  await DocumentManager.renderGrid('documents-grid', data.documentos || []);

  const layout = data.layout?.[0];
  if (layout?.URL) {
    el('layout-card').style.backgroundImage = `url("${resolveAsset(layout.URL)}")`;
    el('layout-card').innerHTML = `<a href="${resolveAsset(layout.URL)}" target="_blank" rel="noopener">Abrir ${escapeHtml(layout.Titulo || 'layout')}</a>`;
  } else {
    el('layout-card').style.backgroundImage = '';
    el('layout-card').innerHTML = '<span>Nenhum layout disponível.</span>';
  }
}

function openLightbox(title, url) {
  el('lightbox-image').src = url;
  setText('lightbox-title', title || 'Foto da obra');
  el('lightbox').classList.add('open');
  el('lightbox').setAttribute('aria-hidden', 'false');
}
function closeLightbox() { el('lightbox').classList.remove('open'); el('lightbox').setAttribute('aria-hidden', 'true'); }
