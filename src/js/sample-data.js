/* Cópia de segurança: usada apenas na primeira visita (antes de qualquer
   importação de planilha) ou se o arquivo salvo localmente não puder ser lido. */
const SAMPLE_DATA = {
  config: [
    { Campo: 'Projeto', Valor: 'Avenida 105' },
    { Campo: 'DataAtualizacao', Valor: '10/08/2026' },
    { Campo: 'Responsavel', Valor: 'Nome do Responsável - Cargo' },
    { Campo: 'ImagemCapa', Valor: '' }
  ],
  avancoSemanal: [
    { Semana: 'S1', Previsto: '', Realizado: '' },
    { Semana: 'S2', Previsto: '', Realizado: '' },
    { Semana: 'S3', Previsto: '', Realizado: '' },
    { Semana: 'S4', Previsto: '', Realizado: '' }
  ],
  avancoAcumulado: ['Ago', 'Set', 'Out', 'Nov', 'Dez', 'Jan', 'Fev', 'Mar', 'Abr', 'Maio', 'Jun']
    .map(Mes => ({ Mes, Previsto: '', Realizado: '' })),
  fotos: [
    { Titulo: 'Vista Geral', URL: '' },
    { Titulo: 'Fundação', URL: '' },
    { Titulo: 'Equipe Engenharia - Avenida 105', URL: '' }
  ],
  pontos: [
    { Item: 'Fundação', Descricao: 'Exemplo de ponto de atenção', Responsavel: 'Engenharia', Status: 'Monitorar' },
    { Item: 'Instalações Provisórias', Descricao: 'Exemplo de ponto de atenção', Responsavel: 'Engenharia', Status: 'OK' },
    { Item: 'Pagamentos', Descricao: 'Pagamentos programados', Responsavel: 'Rocontec', Status: 'OK' }
  ],
  fluxoSemanal: [
    { Semana: 'S1', Pedido: 0, Aprovado: 0 },
    { Semana: 'S2', Pedido: 0, Aprovado: 0 },
    { Semana: 'S3', Pedido: 0, Aprovado: 0 },
    { Semana: 'S4', Pedido: 0, Aprovado: 0 }
  ],
  fluxoTrimestral: [
    { Mes: 'Agosto', Previsto: 0, Realizado: 'Em andamento' },
    { Mes: 'Setembro', Previsto: 0, Realizado: 'Em andamento' },
    { Mes: 'Outubro', Previsto: 0, Realizado: 'Em andamento' }
  ],
  curvaS: ['Ago', 'Set', 'Out', 'Nov', 'Dez', 'Jan', 'Fev', 'Mar', 'Abr', 'Maio', 'Jun']
    .map(Mes => ({ Mes, FisicoPrevisto: '', FisicoRealizado: '', FinanceiroPrevisto: '', FinanceiroRealizado: '' })),
  contratacoes: [
    ['Fundação', 'Não Iniciado', 'Não Iniciado', 'Não Iniciado'],
    ['Grua', 'Não Iniciado', 'Não Iniciado', 'Não Iniciado'],
    ['Estrutura Metálica', 'Não Iniciado', 'Não Iniciado', 'Não Iniciado'],
    ['Fachada / ACM', 'Não Iniciado', 'Não Iniciado', 'Não Iniciado'],
    ['Impermeabilização', 'Não Iniciado', 'Não Iniciado', 'Não Iniciado'],
    ['Instalações Elétricas', 'Não Iniciado', 'Não Iniciado', 'Não Iniciado'],
    ['Instalações Hidráulicas', 'Não Iniciado', 'Não Iniciado', 'Não Iniciado'],
    ['Esquadrias de Alumínio', 'Não Iniciado', 'Não Iniciado', 'Não Iniciado'],
    ['Elevadores', 'Não Iniciado', 'Não Iniciado', 'Não Iniciado']
  ].map(x => ({ Atividade: x[0], Obra: x[1], Suprimentos: x[2], Gerenciadora: x[3] })),
  concessionarias: [
    'Protocolo do Projeto', 'Análise Técnica Preliminar', 'Vistoria de Campo', 'Aprovação do Projeto',
    'Emissão de Guias e Taxas', 'Execução da Infraestrutura', 'Ligação Provisória', 'Vistoria Final',
    'Ligação Definitiva', 'Encerramento / Termo de Entrega'
  ].map((Etapa, i) => ({ N: i + 1, Etapa, Status: 'Não Iniciado' })),
  funcionarios: [
    ['Rocontec (Direto)', 0], ['Fundação e Contenção', 0], ['Instalações Provisórias', 0],
    ['Segurança', 0], ['Topografia', 0]
  ].map(x => ({ Empresa: x[0], Numero: x[1] })),
  layout: [{ Titulo: 'Layout', URL: '' }],
  rocontec: [
    ['Ago/2026', 'Pendente', 'Pendente'], ['Set/2026', 'Pendente', 'Pendente'],
    ['Out/2026', 'Pendente', 'Pendente'], ['Nov/2026', 'Pendente', 'Pendente'],
    ['Dez/2026', 'Pendente', 'Pendente'], ['Jan/2027', 'Pendente', 'Pendente']
  ].map(x => ({ Mes: x[0], TaxaAdm: x[1], Folha: x[2] })),
  documentos: [
    { Titulo: 'Projeto', Categoria: 'PROJETO', Arquivo: 'projeto.PDF', DataUpload: '' },
    { Titulo: 'RELATÓRIO GESCORP - AVENIDA 105', Categoria: 'RELATÓRIO', Arquivo: 'relatorio-gescorp-av105.pdf', DataUpload: '' },
    { Titulo: 'ATA DE REUNIÃO - AVENIDA 105', Categoria: 'ATA', Arquivo: 'ata-reuniao-av105.pdf', DataUpload: '' }
  ]
};
