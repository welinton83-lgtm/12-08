// ============================================================
// EXPORTAR VERSÃO PARA COMPARTILHAR (SOMENTE VISUALIZAÇÃO)
// Gera um ÚNICO arquivo .html autocontido (dados + imagens + PDFs
// + customizações de gráfico embutidos em base64) que pode ser
// enviado por e-mail/WhatsApp/Drive ou hospedado em qualquer lugar.
// Quem abre esse arquivo só visualiza: não há botões de importar
// planilha, editar gráfico ou enviar fotos/documentos.
// ============================================================

const ShareExport = (() => {
  const CHART_IDS = ['chart-weekly', 'chart-cumulative', 'chart-scurve', 'chart-fin-weekly', 'chart-workers'];
  const FIXED_ASSETS = [
    './assets/capa-slide-1.jpg', './assets/capa-slide-2.jpg', './assets/capa-slide-3.jpg',
    './assets/capa-slide-4.jpg', './assets/capa-slide-5.jpg',
    './assets/rocontec-logo.png', './assets/logo-parceiro-1.png', './assets/logo-parceiro-2.jpg'
  ];

  function basename(value) { const s = String(value || '').trim(); const parts = s.split(/[\\/]/); return parts[parts.length - 1]; }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function fetchAsDataUrl(path) {
    try {
      const res = await fetch(path);
      if (!res.ok) return null;
      const blob = await res.blob();
      return await blobToDataUrl(blob);
    } catch {
      return null;
    }
  }

  function collectReferencedAssetPaths(data) {
    const cfg = configMap(data.config);
    const paths = new Set(FIXED_ASSETS);
    if (cfg.ImagemCapa) paths.add(resolveAsset(cfg.ImagemCapa));
    if (cfg.ImagemCanteiro) paths.add(resolveAsset(cfg.ImagemCanteiro));
    (data.fotos || []).forEach(r => { if (r.URL) paths.add(resolveAsset(r.URL)); });
    (data.documentos || []).forEach(r => { if (r.Arquivo) paths.add(resolveAsset(r.Arquivo)); });
    (data.layout || []).forEach(r => { if (r.URL) paths.add(resolveAsset(r.URL)); });
    return [...paths].filter(Boolean);
  }

  async function gatherAssets(data, mode, onProgress) {
    const map = {};
    // No modo "publish" a página fica hospedada no MESMO domínio dos
    // assets — não faz sentido (e explode o limite de 25MB do KV) embutir
    // em base64 arquivos que já estão publicados em ./assets/. Só embutimos
    // o que realmente não existe no servidor: fotos/documentos enviados
    // pela interface (guardados só no IndexedDB deste navegador).
    if (mode === 'download') {
      const staticPaths = collectReferencedAssetPaths(data);
      let done = 0;
      for (const path of staticPaths) {
        onProgress?.(`Convertendo ${basename(path)}… (${++done}/${staticPaths.length})`);
        const dataUrl = await fetchAsDataUrl(path);
        if (dataUrl) map[basename(path)] = dataUrl;
      }
    }
    const uploadedPhotos = await DB.getAllRecords('photos');
    for (const rec of uploadedPhotos) {
      onProgress?.(`Incluindo foto enviada: ${rec.titulo}`);
      map[`upload-photo-${rec.id}`] = await blobToDataUrl(rec.blob);
    }
    const uploadedDocs = await DB.getAllRecords('documents');
    for (const rec of uploadedDocs) {
      onProgress?.(`Incluindo documento enviado: ${rec.titulo}`);
      map[`upload-doc-${rec.id}`] = await blobToDataUrl(rec.blob);
    }
    return { map, uploadedPhotos, uploadedDocs };
  }

  function gatherChartCustom() {
    const out = {};
    CHART_IDS.forEach(id => {
      try {
        const raw = localStorage.getItem('av105-chart-custom:' + id);
        if (raw) out[id] = JSON.parse(raw);
      } catch { /* ignora customização inválida */ }
    });
    return out;
  }

  // Funde fotos/documentos enviados pela interface na lista vinda do Excel,
  // usando as chaves geradas em gatherAssets (upload-photo-N / upload-doc-N).
  function mergeData(data, uploadedPhotos, uploadedDocs) {
    const merged = JSON.parse(JSON.stringify(data));
    merged.fotos = [...(merged.fotos || []), ...uploadedPhotos.map(r => ({ Titulo: r.titulo, URL: `upload-photo-${r.id}` }))];
    merged.documentos = [...(merged.documentos || []), ...uploadedDocs.map(r => ({ Titulo: r.titulo, Categoria: r.categoria, Arquivo: `upload-doc-${r.id}` }))];
    return merged;
  }

  async function fetchText(path) {
    const res = await fetch(path);
    return res.ok ? res.text() : '';
  }

  async function fetchChartJs(mode) {
    // No modo "publish" a página é servida via HTTPS normal (mesmo domínio),
    // então basta referenciar a CDN — sem custo de embutir ~200KB no KV.
    if (mode === 'publish') return `<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"><\/script>`;
    try {
      const res = await fetch('https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js');
      if (res.ok) return `<script>${await res.text()}<\/script>`;
    } catch { /* segue para o fallback abaixo */ }
    return `<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"><\/script>`;
  }

  function viewerBodyHtml() {
    return `
  <header class="app-header" id="visao-geral">
    <div class="header-main container">
      <a class="brand" href="#visao-geral"><img src="${ASSET('rocontec-logo.png')}" alt="Logo Rocontec"><span><strong>AVENIDA 105</strong><small>Dashboard executivo · visualização</small></span></a>
      <div class="header-meta"><div><span>Última atualização</span><strong id="update-date">—</strong></div></div>
    </div>
    <nav class="top-nav container">
      <a href="#visao-geral" class="active">Visão geral</a><a href="#avanco">Avanço físico</a><a href="#financeiro">Financeiro</a>
      <a href="#atividades">Atividades</a><a href="#contratacoes">Contratações</a><a href="#canteiro">Canteiro</a><a href="#administrativo">Administrativo</a>
      <a href="https://mtr.cetesb.sp.gov.br/#/inicio" target="_blank" rel="noopener noreferrer">Controle de MTR CETESB</a>
    </nav>
  </header>
  <main class="container">
    <section class="hero-shell">
      <article class="hero-card hero-premium">
        <div class="hero-image" id="hero-image">
          <img class="hero-slide active" src="${ASSET('capa-slide-1.jpg')}" alt="">
          <img class="hero-slide" src="${ASSET('capa-slide-2.jpg')}" alt="">
          <img class="hero-slide" src="${ASSET('capa-slide-3.jpg')}" alt="">
          <img class="hero-slide" src="${ASSET('capa-slide-4.jpg')}" alt="">
          <img class="hero-slide" src="${ASSET('capa-slide-5.jpg')}" alt="">
        </div>
        <div class="hero-overlay"></div>
        <div class="hero-brand-mark" aria-hidden="true"><img src="${ASSET('rocontec-logo.png')}" alt=""></div>
        <div class="hero-copy">
          <span class="eyebrow">PAINEL DE ACOMPANHAMENTO</span><h1 id="project-name">AVENIDA 105</h1><p id="responsavel">—</p>
          <div class="hero-actions"><a class="btn btn-ghost" href="#atividades">Ver registros da obra</a></div>
          <div class="hero-meta"><div><span>Data-base</span><strong id="cover-date">—</strong></div><div><span>Responsável</span><strong id="cover-responsible">—</strong></div></div>
        </div>
        <aside class="partners-card"><span class="eyebrow">PARCEIROS</span><div class="partners-grid"><div class="partner-logo"><img src="${ASSET('logo-parceiro-1.png')}" alt="Parceiro 1"></div><div class="partner-logo"><img src="${ASSET('logo-parceiro-2.jpg')}" alt="Parceiro 2"></div></div></aside>
      </article>
    </section>
    <section class="kpi-grid">
      <button class="kpi" data-scroll="#avanco"><span class="kpi-icon">↗</span><span>Avanço previsto<strong id="kpi-previsto">—</strong><small>Último período</small></span></button>
      <button class="kpi" data-scroll="#avanco"><span class="kpi-icon">✓</span><span>Avanço realizado<strong id="kpi-realizado">—</strong><small id="kpi-desvio">Previsto × realizado</small></span></button>
      <button class="kpi" data-scroll="#financeiro"><span class="kpi-icon">R$</span><span>Fluxo aprovado<strong id="kpi-financeiro">—</strong><small>Somatório semanal</small></span></button>
      <button class="kpi" data-scroll="#canteiro"><span class="kpi-icon">◉</span><span>Equipe no canteiro<strong id="kpi-equipe">—</strong><small>Colaboradores</small></span></button>
      <button class="kpi" data-scroll="#atividades"><span class="kpi-icon">!</span><span>Pontos críticos<strong id="kpi-criticos">—</strong><small>Itens que exigem atenção</small></span></button>
      <button class="kpi" data-scroll="#contratacoes"><span class="kpi-icon">▣</span><span>Contratações fechadas<strong id="kpi-contratos">—</strong><small>Etapas concluídas</small></span></button>
    </section>
    <section class="section" id="avanco">
      <div class="section-heading"><div><p class="eyebrow">PRODUÇÃO</p><h2>Avanço físico</h2><p>Comparação entre planejamento e execução.</p></div></div>
      <div class="grid-2">
        <article class="panel"><div class="panel-heading"><div><span>DESEMPENHO</span><h3 id="chart-weekly-title">Avanço semanal</h3></div></div><div class="chart-wrap"><canvas id="chart-weekly"></canvas></div></article>
        <article class="panel"><div class="panel-heading"><div><span>EVOLUÇÃO</span><h3 id="chart-cumulative-title">Avanço acumulado</h3></div></div><div class="chart-wrap"><canvas id="chart-cumulative"></canvas></div></article>
      </div>
      <article class="panel wide"><div class="panel-heading"><div><span>VISÃO INTEGRADA</span><h3 id="chart-scurve-title">Curva S — físico e financeiro</h3></div></div><div class="chart-wrap tall"><canvas id="chart-scurve"></canvas></div></article>
    </section>
    <section class="section" id="financeiro">
      <div class="section-heading"><div><p class="eyebrow">CONTROLE</p><h2>Fluxo financeiro</h2><p>Pedidos, aprovações e previsões.</p></div></div>
      <div class="grid-2"><article class="panel"><div class="panel-heading"><div><span>MOVIMENTAÇÃO</span><h3 id="chart-fin-weekly-title">Pedidos e aprovações</h3></div></div><div class="chart-wrap"><canvas id="chart-fin-weekly"></canvas></div></article><article class="panel"><div class="panel-heading"><div><span>PLANEJAMENTO</span><h3>Previsão trimestral</h3></div></div><div id="quarterly-table" class="table-wrap"></div></article></div>
    </section>
    <section class="section" id="atividades">
      <div class="section-heading"><div><p class="eyebrow">SEMANA</p><h2>Atividades e registros</h2><p>Pendências relevantes e evidências fotográficas.</p></div></div>
      <div class="grid-2 align-start"><article class="panel"><div class="panel-heading"><div><span>PRIORIDADES</span><h3>Pontos de atenção</h3></div></div><div id="points-table" class="table-wrap"></div></article><article class="panel"><div class="panel-heading"><div><span>REGISTRO VISUAL</span><h3>Fotos da obra</h3></div></div><div id="gallery" class="gallery"></div></article></div>
    </section>
    <section class="section" id="contratacoes">
      <div class="section-heading"><div><p class="eyebrow">SUPRIMENTOS</p><h2>Contratações e concessionárias</h2><p>Status das aquisições e liberações externas.</p></div></div>
      <div class="grid-2 align-start"><article class="panel"><div class="panel-heading"><div><span>AQUISIÇÕES</span><h3>Status das contratações</h3></div></div><div id="contracts-table" class="table-wrap"></div></article><article class="panel"><div class="panel-heading"><div><span>INTERFACES</span><h3>Etapas de concessionárias</h3></div></div><div id="utilities-table" class="table-wrap"></div></article></div>
    </section>
    <section class="section" id="canteiro">
      <div class="section-heading"><div><p class="eyebrow">CAMPO</p><h2>Canteiro</h2><p>Recursos mobilizados e organização física da obra.</p></div></div>
      <div class="grid-2"><article class="panel"><div class="panel-heading"><div><span>MÃO DE OBRA</span><h3 id="chart-workers-title">Funcionários por empresa</h3></div></div><div class="chart-wrap"><canvas id="chart-workers"></canvas></div></article><article class="panel"><div class="panel-heading"><div><span>IMPLANTAÇÃO</span><h3>Layout do canteiro</h3></div></div><div id="layout-card" class="layout-card"><span>Nenhum layout disponível.</span></div></article></div>
    </section>
    <section class="section" id="administrativo">
      <div class="section-heading"><div><p class="eyebrow">GESTÃO</p><h2>Acompanhamento administrativo</h2><p>Documentos e registros administrativos da obra.</p></div></div>
      <div id="documents-grid" class="documents-grid"></div>
    </section>
    <section class="pdf-export-section"><div class="pdf-export-card"><div><span class="eyebrow">RELATÓRIO DO DIA</span><h2>Salvar dashboard em PDF</h2><p>Gera uma versão impressa desta visualização.</p></div><button class="btn btn-primary pdf-export-btn" id="pdf-export-btn" type="button">▣ Gerar PDF do dia</button></div></section>
    <footer><strong>AVENIDA 105</strong><span id="viewer-generated-note">Versão somente para visualização</span><button class="admin-trigger-btn" id="admin-trigger-btn" type="button">Controle administrativo</button></footer>
  </main>
  <div class="lightbox" id="lightbox" aria-hidden="true"><button class="icon-btn" id="lightbox-close" aria-label="Fechar">×</button><img id="lightbox-image" alt="Foto ampliada"><p id="lightbox-title"></p></div>
  <div class="pdf-viewer-modal" id="admin-modal" aria-hidden="true"><div class="pdf-viewer-backdrop" data-admin-close></div><div class="pdf-viewer-card" role="dialog" aria-modal="true"><div class="pdf-viewer-header"><div><span class="eyebrow">ROCONTEC</span><h2>Controle administrativo</h2></div><div class="pdf-viewer-actions"><button class="icon-btn" id="admin-modal-close" type="button" aria-label="Fechar">×</button></div></div><div id="rocontec-table" class="table-wrap"></div></div></div>
  <div class="pdf-viewer-modal" id="project-pdf-modal" aria-hidden="true"><div class="pdf-viewer-backdrop" data-pdf-close></div><div class="pdf-viewer-card" role="dialog" aria-modal="true"><div class="pdf-viewer-header"><div><span class="eyebrow" id="project-pdf-label">DOCUMENTO</span><h2 id="project-pdf-title">Documento</h2></div><div class="pdf-viewer-actions"><a class="btn btn-primary" id="project-pdf-new-tab" href="#" target="_blank" rel="noopener">Abrir em nova aba</a><button class="icon-btn" id="project-pdf-close" type="button" aria-label="Fechar">×</button></div></div><iframe id="project-pdf-frame" title="Documento" loading="lazy"></iframe></div></div>
  <div id="loading" class="loading"><div class="spinner"></div><strong>Carregando dashboard…</strong></div>`;

    function ASSET(name) { return '__ASSET__' + name + '__'; }
  }

  async function build(mode, onProgress) {
    if (!CURRENT_DATA) throw new Error('Nenhum dado carregado no painel ainda.');
    onProgress?.(mode === 'publish' ? 'Reunindo fotos/documentos enviados por você…' : 'Reunindo imagens e documentos…');
    const { map: assetMap, uploadedPhotos, uploadedDocs } = await gatherAssets(CURRENT_DATA, mode, onProgress);
    const mergedData = mergeData(CURRENT_DATA, uploadedPhotos, uploadedDocs);
    const chartCustom = gatherChartCustom();

    onProgress?.('Preparando estilos…');
    const css = (await fetchText('./src/css/style.css')) + '\n' + (await fetchText('./src/css/style-v2.css'));

    onProgress?.('Preparando biblioteca de gráficos…');
    const chartScript = await fetchChartJs(mode);

    onProgress?.('Montando página final…');
    let body = viewerBodyHtml();
    // No modo publish, tudo que não foi embutido (fotos/docs enviados pela
    // interface) cai de volta para o caminho ABSOLUTO em /assets/<arquivo> —
    // absoluto porque a página é servida em /v/<slug>, não na raiz do site.
    // No modo download, sem rede disponível, uma falta vira string vazia.
    body = body.replace(/__ASSET__([^_]+(?:\.[a-zA-Z0-9]+)?)__/g, (_, name) =>
      assetMap[name] || (mode === 'publish' ? `/assets/${name}` : ''));

    const snapshot = {
      data: mergedData,
      chartCustom,
      assets: assetMap,
      mode,
      meta: { generatedAt: new Date().toISOString(), project: (configMap(mergedData.config).Projeto) || 'Avenida 105' }
    };

    const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${(snapshot.meta.project)} | Dashboard (visualização)</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${css}</style>
</head>
<body>
${body}
${chartScript}
<script>window.__SNAPSHOT__ = ${JSON.stringify(snapshot)};<\/script>
<script>${await fetchText('./src/js/viewer-runtime.js')}<\/script>
</body>
</html>`;

    return { html, snapshot };
  }

  function download(html, project) {
    const stamp = new Date().toISOString().slice(0, 10);
    const safeName = (project || 'avenida-105').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}-visualizacao-${stamp}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  // Publica o HTML no Cloudflare Pages Function (/api/publish), que grava no
  // KV. Depois disso, https://SEU-PROJETO.pages.dev/v/<slug> passa a servir
  // essa versão como uma página normal — sem download, sem "abrir com".
  async function publish(html, slug, token) {
    const res = await fetch('./api/publish', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-publish-token': token },
      body: JSON.stringify({ html, slug })
    });
    let payload = {};
    try { payload = await res.json(); } catch { /* resposta não-JSON (ex.: função ausente) */ }
    if (!res.ok) {
      throw new Error(payload.error || `Falha ao publicar (HTTP ${res.status}). Confirme se o projeto está hospedado no Cloudflare Pages com as Functions/KV configuradas.`);
    }
    return payload; // { ok, url, slug }
  }

  return { build, download, publish };
})();
