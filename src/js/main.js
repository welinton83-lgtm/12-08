// ============================================================
// INICIALIZAÇÃO E INTERAÇÕES GERAIS
// ============================================================

function showToast(message, kind = 'ok') {
  const toast = el('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast show ${kind}`;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('show'), 3200);
}
window.showToast = showToast;

async function loadInitialData() {
  const saved = await DB.getState(APP_CONFIG.excelStateKey);
  if (saved && saved.data) {
    setText('data-source-label', saved.fileName ? `Planilha: ${saved.fileName}` : 'Planilha importada');
    return saved.data;
  }
  setText('data-source-label', 'Modelo padrão');
  return SAMPLE_DATA;
}

async function applyWorkbookFile(file) {
  const status = el('upload-status');
  status.textContent = 'Lendo arquivo…';
  status.className = 'upload-status';
  try {
    const { data } = await ExcelLoader.readFile(file);
    await DB.setState(APP_CONFIG.excelStateKey, { data, fileName: file.name, importedAt: new Date().toISOString() });
    await render(data);
    setText('data-source-label', `Planilha: ${file.name}`);
    status.textContent = `"${file.name}" importado com sucesso.`;
    status.className = 'upload-status ok';
    showToast('Planilha importada com sucesso.', 'ok');
  } catch (err) {
    console.warn(err);
    status.textContent = err.message || 'Não foi possível importar o arquivo.';
    status.className = 'upload-status error';
    showToast('Falha ao importar planilha.', 'error');
  }
}

async function init() {
  el('alert').classList.add('hidden');
  el('loading').classList.remove('hidden');
  try {
    const data = await loadInitialData();
    await render(data);
  } catch (error) {
    console.warn(error);
    await render(SAMPLE_DATA);
    el('alert').innerHTML = '<strong>O dashboard abriu com os dados padrão.</strong> Importe a planilha para ver os números reais.';
    el('alert').classList.remove('hidden');
  } finally {
    el('loading').classList.add('hidden');
  }
}

// ---------- Upload de planilha (modal + dropzone) ----------
(function initUploadModal() {
  const modal = el('upload-modal');
  const dropzone = el('dropzone');
  const input = el('excel-upload-input');
  el('upload-data-btn').addEventListener('click', () => { modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); });
  el('upload-modal-close').addEventListener('click', closeUpload);
  modal.querySelectorAll('[data-upload-close]').forEach(n => n.addEventListener('click', closeUpload));
  function closeUpload() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }

  el('dropzone-btn').addEventListener('click', () => input.click());
  input.addEventListener('change', () => { if (input.files[0]) applyWorkbookFile(input.files[0]); input.value = ''; });

  ['dragenter', 'dragover'].forEach(evt => dropzone.addEventListener(evt, e => { e.preventDefault(); dropzone.classList.add('dragover'); }));
  ['dragleave', 'drop'].forEach(evt => dropzone.addEventListener(evt, e => { e.preventDefault(); dropzone.classList.remove('dragover'); }));
  dropzone.addEventListener('drop', e => { const file = e.dataTransfer.files?.[0]; if (file) applyWorkbookFile(file); });

  el('reset-data-btn').addEventListener('click', async () => {
    await DB.setState(APP_CONFIG.excelStateKey, null);
    await render(SAMPLE_DATA);
    setText('data-source-label', 'Modelo padrão');
    el('upload-status').textContent = 'Dados padrão restaurados.';
    el('upload-status').className = 'upload-status ok';
    showToast('Dados padrão restaurados.', 'ok');
  });
})();

// ---------- Gerar versão para compartilhar (link publicado ou arquivo) ----------
(function initShareExport() {
  const modal = el('share-modal');
  const status = el('share-status');
  const openBtn = el('share-export-btn');
  const generateBtn = el('share-generate-btn');
  const publishBtn = el('share-publish-btn');
  const slugInput = el('share-slug');
  const tokenInput = el('share-token');
  const resultBox = el('share-result');
  const resultUrl = el('share-result-url');
  if (!modal || !openBtn || !generateBtn || !publishBtn) return;

  // slug e token lembrados localmente (o token nunca é enviado a nenhum
  // lugar além do seu próprio endpoint /api/publish)
  slugInput.value = localStorage.getItem('av105-share-slug') || 'atual';
  tokenInput.value = localStorage.getItem('av105-share-token') || '';

  openBtn.addEventListener('click', () => {
    status.textContent = 'Pronto para gerar.';
    status.className = 'upload-status';
    resultBox.hidden = true;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  });
  el('share-modal-close').addEventListener('click', closeShare);
  modal.querySelectorAll('[data-share-close]').forEach(n => n.addEventListener('click', closeShare));
  function closeShare() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }

  async function withBusyButton(button, task) {
    button.disabled = true;
    const previous = button.innerHTML;
    try { await task(); }
    finally { button.disabled = false; button.innerHTML = previous; }
  }

  publishBtn.addEventListener('click', () => withBusyButton(publishBtn, async () => {
    const slug = slugInput.value.trim() || 'atual';
    const token = tokenInput.value.trim();
    localStorage.setItem('av105-share-slug', slug);
    localStorage.setItem('av105-share-token', token);
    if (!token) {
      status.textContent = 'Informe o token de publicação (definido nas variáveis do Cloudflare Pages).';
      status.className = 'upload-status error';
      return;
    }
    resultBox.hidden = true;
    try {
      const { html } = await ShareExport.build('publish', msg => { status.textContent = msg; status.className = 'upload-status'; });
      status.textContent = 'Publicando…';
      const result = await ShareExport.publish(html, slug, token);
      status.textContent = 'Publicado com sucesso.';
      status.className = 'upload-status ok';
      resultUrl.value = result.url;
      el('share-open-btn').href = result.url;
      resultBox.hidden = false;
      showToast('Link publicado com sucesso.', 'ok');
    } catch (err) {
      console.warn(err);
      status.textContent = err.message || 'Não foi possível publicar.';
      status.className = 'upload-status error';
      showToast('Falha ao publicar link.', 'error');
    }
  }));

  el('share-copy-btn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(resultUrl.value);
      showToast('Link copiado.', 'ok');
    } catch {
      resultUrl.select();
      document.execCommand('copy');
      showToast('Link copiado.', 'ok');
    }
  });

  generateBtn.addEventListener('click', () => withBusyButton(generateBtn, async () => {
    try {
      const { html, snapshot } = await ShareExport.build('download', msg => {
        status.textContent = msg;
        status.className = 'upload-status';
      });
      ShareExport.download(html, snapshot.meta.project);
      status.textContent = 'Arquivo gerado e baixado com sucesso.';
      status.className = 'upload-status ok';
      showToast('Versão para compartilhar gerada.', 'ok');
    } catch (err) {
      console.warn(err);
      status.textContent = err.message || 'Não foi possível gerar o arquivo.';
      status.className = 'upload-status error';
      showToast('Falha ao gerar versão para compartilhar.', 'error');
    }
  }));
})();

// ---------- Upload de fotos ----------
(function initPhotoUpload() {
  const input = el('photo-upload-input');
  el('photo-upload-btn').addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const count = await PhotoManager.addFiles(input.files);
    input.value = '';
    if (count) { showToast(`${count} foto(s) adicionada(s).`, 'ok'); PhotoManager.renderGallery('gallery', CURRENT_DATA?.fotos || []); }
  });
})();

// ---------- Upload de documentos PDF ----------
(function initPdfUpload() {
  const input = el('pdf-upload-input');
  el('pdf-upload-btn').addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const count = await DocumentManager.addFiles(input.files);
    input.value = '';
    if (count) { showToast(`${count} documento(s) adicionado(s).`, 'ok'); DocumentManager.renderGrid('documents-grid', CURRENT_DATA?.documentos || []); }
  });
})();

// ---------- Navegação, lightbox, scroll ----------
el('refresh-btn').addEventListener('click', init);
el('lightbox-close').addEventListener('click', closeLightbox);
el('lightbox').addEventListener('click', event => { if (event.target === el('lightbox')) closeLightbox(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeLightbox(); });
document.querySelectorAll('[data-scroll]').forEach(btn => btn.addEventListener('click', () => document.querySelector(btn.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' })));

const navLinks = [...document.querySelectorAll('.top-nav a[href^="#"]')];
const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
const observer = new IntersectionObserver(entries => {
  const visible = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
  if (!visible) return;
  navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${visible.target.id}`));
}, { rootMargin: '-25% 0px -65%', threshold: [0, .25, .6] });
sections.forEach(s => observer.observe(s));

init();

// ---------- Carrossel automático da capa ----------
(function initHeroCarousel() {
  const slides = Array.from(document.querySelectorAll('#hero-image .hero-slide'));
  if (slides.length < 2) return;
  let idx = 0;
  setInterval(() => {
    slides[idx].classList.remove('active');
    idx = (idx + 1) % slides.length;
    slides[idx].classList.add('active');
  }, 4000);
})();

// ---------- Exportar dashboard em PDF (impressão do navegador) ----------
(function initPdfExport() {
  const button = el('pdf-export-btn');
  if (!button) return;
  button.addEventListener('click', async () => {
    const previous = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '▣ Preparando…';
    try {
      window.print();
    } catch (error) {
      console.warn('Não foi possível gerar o PDF:', error);
    } finally {
      setTimeout(() => { button.disabled = false; button.innerHTML = previous; }, 500);
    }
  });
})();

// ---------- Visualização de PDFs (Projeto/Relatório/Ata) ----------
// A abertura em si é feita por DocumentManager.openPdfViewer(); aqui só
// cuidamos do fechamento do modal (compartilhado entre todos os documentos).
(function initProjectPdfViewerClose() {
  const modal = el('project-pdf-modal');
  const frame = el('project-pdf-frame');
  const close = el('project-pdf-close');
  if (!modal || !frame || !close) return;
  function closePdf() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    frame.src = '';
    document.body.style.overflow = '';
  }
  close.addEventListener('click', closePdf);
  modal.querySelectorAll('[data-pdf-close]').forEach(node => node.addEventListener('click', closePdf));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && modal.classList.contains('open')) closePdf(); });
})();

// ---------- Popup discreto de Controle administrativo ----------
(function initAdminModal() {
  const trigger = el('admin-trigger-btn');
  const modal = el('admin-modal');
  const close = el('admin-modal-close');
  if (!trigger || !modal || !close) return;
  function openAdmin() { modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  function closeAdmin() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
  trigger.addEventListener('click', openAdmin);
  close.addEventListener('click', closeAdmin);
  modal.querySelectorAll('[data-admin-close]').forEach(node => node.addEventListener('click', closeAdmin));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && modal.classList.contains('open')) closeAdmin(); });
})();

// ---------- Atualização automática (relê o último Excel salvo) ----------
setInterval(() => { init().catch(() => {}); }, APP_CONFIG.autoRefreshMinutes * 60 * 1000);
