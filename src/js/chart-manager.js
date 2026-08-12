// ============================================================
// GRÁFICOS DINÂMICOS E CUSTOMIZÁVEIS
// Cada gráfico pode ter: tipo alternado (barra/linha), cor de
// cada série alterada por color-picker, e título editável em
// linha (clique duplo). As preferências ficam salvas no
// localStorage por gráfico e são reaplicadas a cada carregamento,
// inclusive depois de importar uma nova planilha.
// ============================================================

const ChartManager = (() => {
  const instances = {};
  const toolbarsBuilt = new Set();
  const STORAGE_PREFIX = 'av105-chart-custom:';

  // Quais tipos alternativos cada gráfico aceita (mantém sempre o
  // primeiro como "tipo original" vindo do layout aprovado).
  const TYPE_OPTIONS = {
    'chart-weekly': ['bar', 'line'],
    'chart-cumulative': ['line', 'bar'],
    'chart-fin-weekly': ['bar', 'line'],
    'chart-workers': ['bar', 'line'],
    'chart-scurve': ['line', 'bar'],
  };

  function readCustom(id) {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + id);
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  }

  function writeCustom(id, patch) {
    const current = readCustom(id);
    const next = { ...current, ...patch };
    localStorage.setItem(STORAGE_PREFIX + id, JSON.stringify(next));
    return next;
  }

  function resetCustom(id) {
    localStorage.removeItem(STORAGE_PREFIX + id);
  }

  function applyColorOverrides(datasets, colors) {
    if (!colors) return datasets;
    return datasets.map((ds, i) => {
      if (!colors[i]) return ds;
      const copy = { ...ds };
      if (copy.backgroundColor && typeof copy.backgroundColor === 'string') copy.backgroundColor = colors[i].bg || copy.backgroundColor;
      if (copy.borderColor) copy.borderColor = colors[i].border || copy.borderColor;
      return copy;
    });
  }

  function buildToolbar(id, baseType, labels, rawDatasets, extra) {
    const container = document.querySelector(`[data-toolbar-for="${id}"]`);
    if (!container || toolbarsBuilt.has(id)) return;
    toolbarsBuilt.add(id);
    container.innerHTML = '';

    // --- alternância de tipo ---
    const typeOptions = TYPE_OPTIONS[id];
    if (typeOptions) {
      typeOptions.forEach(t => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ct-btn';
        btn.dataset.type = t;
        btn.textContent = t === 'bar' ? '▮ Barras' : '⟋ Linhas';
        btn.addEventListener('click', () => {
          writeCustom(id, { type: t });
          rerender(id);
        });
        container.appendChild(btn);
      });
    }

    // --- cor por série ---
    rawDatasets.forEach((ds, i) => {
      const input = document.createElement('input');
      input.type = 'color';
      input.className = 'ct-color';
      input.title = `Cor: ${ds.label || 'Série ' + (i + 1)}`;
      input.value = toHex(ds.borderColor || ds.backgroundColor || '#ed1c24');
      input.addEventListener('input', () => {
        const custom = readCustom(id);
        const colors = custom.colors || [];
        colors[i] = { bg: hexToRgba(input.value, ds.backgroundColor && String(ds.backgroundColor).includes('rgba') ? 0.25 : 1), border: input.value };
        writeCustom(id, { colors });
        rerender(id);
      });
      container.appendChild(input);
    });

    // --- título editável ---
    const titleEl = document.getElementById(`${id}-title`);
    if (titleEl) {
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'ct-btn';
      editBtn.textContent = '✎ Título';
      editBtn.addEventListener('click', () => {
        const editing = titleEl.getAttribute('contenteditable') === 'true';
        if (editing) {
          titleEl.setAttribute('contenteditable', 'false');
          writeCustom(id, { title: titleEl.textContent.trim() });
          editBtn.classList.remove('active');
        } else {
          titleEl.setAttribute('contenteditable', 'true');
          titleEl.focus();
          editBtn.classList.add('active');
        }
      });
      container.appendChild(editBtn);
    }

    // --- restaurar padrão ---
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'ct-btn';
    resetBtn.textContent = '↺ Padrão';
    resetBtn.addEventListener('click', () => {
      resetCustom(id);
      if (titleEl) titleEl.textContent = titleEl.dataset.original || titleEl.textContent;
      rerender(id);
    });
    container.appendChild(resetBtn);
  }

  function toHex(color) {
    if (!color) return '#ed1c24';
    if (color.startsWith('#')) return color.length === 7 ? color : '#ed1c24';
    const m = String(color).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return '#ed1c24';
    return '#' + [m[1], m[2], m[3]].map(n => Number(n).toString(16).padStart(2, '0')).join('');
  }

  function hexToRgba(hex, alpha) {
    const m = hex.replace('#', '');
    const r = parseInt(m.substring(0, 2), 16), g = parseInt(m.substring(2, 4), 16), b = parseInt(m.substring(4, 6), 16);
    return alpha >= 1 ? hex : `rgba(${r},${g},${b},${alpha})`;
  }

  const lastCall = {};

  function rerender(id) {
    const call = lastCall[id];
    if (call) render(id, call.type, call.labels, call.datasets, call.extra, false);
  }

  function render(id, baseType, labels, datasets, extra = {}, remember = true) {
    if (!document.getElementById(id)) return;
    if (remember) lastCall[id] = { type: baseType, labels, datasets, extra };

    buildToolbar(id, baseType, labels, datasets, extra);
    const custom = readCustom(id);
    const type = custom.type || baseType;
    const finalDatasets = applyColorOverrides(datasets, custom.colors);

    const titleEl = document.getElementById(`${id}-title`);
    if (titleEl) {
      if (!titleEl.dataset.original) titleEl.dataset.original = titleEl.textContent;
      if (custom.title) titleEl.textContent = custom.title;
    }

    // reflete o botão de tipo ativo
    const container = document.querySelector(`[data-toolbar-for="${id}"]`);
    if (container) container.querySelectorAll('.ct-btn[data-type]').forEach(b => b.classList.toggle('active', b.dataset.type === type));

    if (instances[id]) instances[id].destroy();
    instances[id] = new Chart(document.getElementById(id), {
      type,
      data: { labels, datasets: finalDatasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        animation: { duration: 500 },
        plugins: { legend: { position: 'bottom', labels: { color: '#d9dde5', usePointStyle: true, boxWidth: 7, font: { size: 10 } } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#aeb5c1', font: { size: 10 } } },
          y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,.10)' }, ticks: { color: '#aeb5c1', font: { size: 10 } } }
        },
        ...extra
      }
    });
    return instances[id];
  }

  return { render, instances };
})();
