// ============================================================
// LEITURA DOS DADOS A PARTIR DO ARQUIVO EXCEL PADRONIZADO
// Substitui por completo a integração com Google Sheets (sheets.js).
// Usa a biblioteca SheetJS (xlsx) para ler o arquivo inteiramente
// no navegador — nenhum dado sai da máquina do usuário.
// ============================================================

const ExcelLoader = (() => {
  function sheetToObjects(workbook, sheetName) {
    const ws = workbook.Sheets[sheetName];
    if (!ws) return [];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: '', raw: true });
    return rows.filter(r => Object.values(r).some(v => String(v ?? '').trim() !== ''));
  }

  /**
   * Recebe um workbook (já lido pelo XLSX.read) e devolve o mesmo formato
   * de objeto `data` usado pelo render.js.
   */
  function fromWorkbook(workbook) {
    const S = APP_CONFIG.sheetNames;
    const data = {
      config: sheetToObjects(workbook, S.config),
      avancoSemanal: sheetToObjects(workbook, S.avancoSemanal),
      avancoAcumulado: sheetToObjects(workbook, S.avancoAcumulado),
      curvaS: sheetToObjects(workbook, S.curvaS),
      fluxoSemanal: sheetToObjects(workbook, S.fluxoSemanal),
      fluxoTrimestral: sheetToObjects(workbook, S.fluxoTrimestral),
      pontos: sheetToObjects(workbook, S.pontos),
      fotos: sheetToObjects(workbook, S.fotos),
      contratacoes: sheetToObjects(workbook, S.contratacoes),
      concessionarias: sheetToObjects(workbook, S.concessionarias),
      funcionarios: sheetToObjects(workbook, S.funcionarios),
      rocontec: sheetToObjects(workbook, S.rocontec),
      documentos: sheetToObjects(workbook, S.documentos)
    };

    const layoutRows = sheetToObjects(workbook, S.layout);
    const cfg = {};
    (data.config || []).forEach(row => { if (row.Campo) cfg[row.Campo] = row.Valor; });

    if (layoutRows.length && (layoutRows[0].URL || layoutRows[0].Arquivo)) {
      data.layout = [{ Titulo: layoutRows[0].Titulo || 'Layout do canteiro', URL: layoutRows[0].URL || layoutRows[0].Arquivo }];
    } else if (cfg.ImagemCanteiro) {
      data.layout = [{ Titulo: 'Layout do canteiro', URL: cfg.ImagemCanteiro }];
    } else {
      data.layout = [];
    }

    return data;
  }

  function validate(workbook) {
    const required = [APP_CONFIG.sheetNames.config, APP_CONFIG.sheetNames.avancoSemanal];
    const missing = required.filter(name => !workbook.SheetNames.includes(name));
    if (missing.length) {
      throw new Error(`O arquivo não parece seguir o modelo esperado. Abas ausentes: ${missing.join(', ')}.`);
    }
  }

  /**
   * Lê um File (input[type=file] ou arraste-e-solte) e devolve { data, workbook }.
   */
  function readFile(file) {
    return new Promise((resolve, reject) => {
      if (!/\.xlsx?$/i.test(file.name)) {
        reject(new Error('Envie um arquivo .xlsx ou .xls.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'));
      reader.onload = () => {
        try {
          const workbook = XLSX.read(reader.result, { type: 'array', cellDates: false });
          validate(workbook);
          const data = fromWorkbook(workbook);
          resolve({ data, sheetNames: workbook.SheetNames });
        } catch (err) {
          reject(err);
        }
      };
      reader.readAsArrayBuffer(file);
    });
  }

  return { readFile, fromWorkbook, sheetToObjects };
})();
