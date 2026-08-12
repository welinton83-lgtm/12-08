// ============================================================
// GESTÃO DE FOTOS E DOCUMENTOS (PDF)
// Combina o que vem da planilha Excel (fotos/documentos "oficiais",
// referenciando arquivos em ./assets/) com o que o usuário envia
// pela própria interface (guardado como blob no IndexedDB, sem
// precisar editar a planilha nem reimplantar o site).
// ============================================================

const PhotoManager = (() => {
  async function uploaded() {
    const records = await DB.getAllRecords('photos');
    return records.map(r => ({ id: r.id, Titulo: r.titulo, url: URL.createObjectURL(r.blob), removable: true }));
  }

  async function addFiles(fileList) {
    const files = Array.from(fileList || []).filter(f => f.type.startsWith('image/'));
    for (const file of files) {
      await DB.addRecord('photos', { titulo: file.name.replace(/\.[^.]+$/, ''), blob: file, addedAt: new Date().toISOString() });
    }
    return files.length;
  }

  async function remove(id) {
    await DB.deleteRecord('photos', id);
  }

  async function renderGallery(containerId, excelPhotos) {
    const container = el(containerId);
    if (!container) return;
    const fromExcel = (excelPhotos || []).filter(r => r.URL || r.Titulo).map(r => ({ Titulo: r.Titulo, url: resolveAsset(r.URL), removable: false }));
    const fromUploads = await uploaded();
    const all = [...fromExcel, ...fromUploads];

    if (!all.length) { container.innerHTML = '<p class="muted empty">Nenhuma foto cadastrada.</p>'; return; }

    container.innerHTML = all.map((photo, i) => `
      <button class="photo" type="button" data-photo="${i}">
        ${photo.removable ? `<span class="photo-remove" data-remove-photo="${photo.id}" title="Remover foto">×</span>` : ''}
        <img loading="lazy" src="${photo.url}" alt="${escapeHtml(photo.Titulo || 'Foto da obra')}">
        <span>${escapeHtml(photo.Titulo || 'Foto da obra')}</span>
      </button>`).join('');

    container.querySelectorAll('[data-photo]').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-remove-photo]')) return;
        const photo = all[Number(btn.dataset.photo)];
        openLightbox(photo.Titulo, photo.url);
      });
    });
    container.querySelectorAll('[data-remove-photo]').forEach(btn => {
      btn.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        await remove(Number(btn.dataset.removePhoto));
        window.showToast?.('Foto removida.', 'ok');
        renderGallery(containerId, CURRENT_DATA?.fotos || []);
      });
    });
  }

  return { addFiles, remove, renderGallery };
})();

const DocumentManager = (() => {
  async function uploaded() {
    const records = await DB.getAllRecords('documents');
    return records.map(r => ({ id: r.id, Titulo: r.titulo, Categoria: r.categoria, url: URL.createObjectURL(r.blob), DataUpload: r.addedAt, removable: true }));
  }

  async function addFiles(fileList, categoria = 'DOCUMENTO') {
    const files = Array.from(fileList || []).filter(f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    for (const file of files) {
      await DB.addRecord('documents', { titulo: file.name.replace(/\.pdf$/i, ''), categoria, blob: file, addedAt: new Date().toISOString() });
    }
    return files.length;
  }

  async function remove(id) {
    await DB.deleteRecord('documents', id);
  }

  async function renderGrid(containerId, excelDocs) {
    const container = el(containerId);
    if (!container) return;
    const fromExcel = (excelDocs || []).filter(r => r.Arquivo || r.Titulo).map(r => ({
      Titulo: r.Titulo, Categoria: r.Categoria || 'DOCUMENTO', url: resolveAsset(r.Arquivo), DataUpload: r.DataUpload, removable: false
    }));
    const fromUploads = await uploaded();
    const all = [...fromExcel, ...fromUploads];

    if (!all.length) { container.innerHTML = '<p class="documents-empty">Nenhum documento cadastrado ainda. Use "Adicionar documento PDF" para enviar o primeiro.</p>'; return; }

    container.innerHTML = all.map((doc, i) => `
      <article class="document-card">
        <div class="doc-thumb" data-open-doc="${i}">▤</div>
        <div class="doc-body">
          <span class="doc-cat">${escapeHtml(doc.Categoria || 'DOCUMENTO')}</span>
          <p class="doc-title">${escapeHtml(doc.Titulo || 'Documento')}</p>
          ${doc.DataUpload ? `<span class="doc-date">Enviado em ${escapeHtml(String(doc.DataUpload))}</span>` : ''}
        </div>
        <div class="doc-actions">
          <button class="btn btn-secondary" type="button" data-open-doc="${i}">Abrir PDF</button>
          ${doc.removable ? `<button class="doc-remove" type="button" data-remove-doc="${doc.id}" title="Remover">×</button>` : ''}
        </div>
      </article>`).join('');

    container.querySelectorAll('[data-open-doc]').forEach(btn => {
      btn.addEventListener('click', () => openPdfViewer(all[Number(btn.dataset.openDoc)]));
    });
    container.querySelectorAll('[data-remove-doc]').forEach(btn => {
      btn.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        await remove(Number(btn.dataset.removeDoc));
        window.showToast?.('Documento removido.', 'ok');
        renderGrid(containerId, CURRENT_DATA?.documentos || []);
      });
    });
  }

  function openPdfViewer(doc) {
    const modal = el('project-pdf-modal');
    const frame = el('project-pdf-frame');
    const title = el('project-pdf-title');
    const label = el('project-pdf-label');
    const newTab = el('project-pdf-new-tab');
    if (!modal || !frame) return;
    title.textContent = doc.Titulo || 'Documento';
    label.textContent = doc.Categoria || 'DOCUMENTO';
    newTab.href = doc.url;
    frame.title = doc.Titulo || 'Documento';
    frame.src = doc.url + (doc.url.startsWith('blob:') ? '' : '#view=FitH');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  return { addFiles, remove, renderGrid, openPdfViewer };
})();
