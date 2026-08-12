// ============================================================
// CONFIGURAÇÃO GERAL — V2.0
// Não há mais SHEET_ID/GIDS: a fonte de dados é 100% local,
// vinda do arquivo Excel padronizado (upload) ou do modelo
// embutido em sample-data.js na primeira visita.
// ============================================================

const APP_CONFIG = {
  projectLabel: "AVENIDA 105",
  dbName: "av105-dashboard-v2",
  dbVersion: 1,
  // chave usada no IndexedDB (store "state") para os últimos dados importados
  excelStateKey: "ultima-planilha-importada",
  // nomes das abas esperadas no arquivo .xlsx (ordem não importa)
  sheetNames: {
    config: "Config",
    avancoSemanal: "AvancoFisicoSemanal",
    avancoAcumulado: "AvancoFisicoAcumulado",
    curvaS: "CurvaS",
    fluxoSemanal: "FluxoSemanal",
    fluxoTrimestral: "FluxoTrimestral",
    pontos: "AtividadesPontos",
    fotos: "AtividadesFotos",
    contratacoes: "Contratacoes",
    concessionarias: "Concessionarias",
    funcionarios: "CanteiroFuncionarios",
    layout: "Layout",
    rocontec: "Rocontec",
    documentos: "Documentos"
  },
  autoRefreshMinutes: 5
};
