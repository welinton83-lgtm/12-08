#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gera data/modelo_dados.xlsx — a planilha padronizada que alimenta o
dashboard AVENIDA 105 V2.0 (front-end lê este arquivo via upload, sem
Google Sheets e sem backend).

Uso:
    python3 scripts/generate_modelo.py

Requer: pandas, openpyxl  (pip install pandas openpyxl)
"""
import os
import pandas as pd
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
OUTPUT_PATH = os.path.join(OUTPUT_DIR, "modelo_dados.xlsx")

HEADER_FILL = PatternFill(start_color="1B2029", end_color="1B2029", fill_type="solid")
HEADER_FONT = Font(color="FFFFFF", bold=True, size=10)
INSTRUCOES = [
    ["Aba", "O que ela alimenta no dashboard"],
    ["Config", "Nome do projeto, responsável, data-base e imagem de capa (campo/valor)."],
    ["AvancoFisicoSemanal", "Gráfico 'Avanço semanal' e KPIs de avanço previsto/realizado."],
    ["AvancoFisicoAcumulado", "Gráfico 'Avanço acumulado' (linha, % por mês)."],
    ["CurvaS", "Gráfico combinado Curva S (físico e financeiro, previsto x realizado)."],
    ["FluxoSemanal", "Gráfico 'Pedidos e aprovações' e KPI de fluxo financeiro aprovado."],
    ["FluxoTrimestral", "Tabela de previsão trimestral (Financeiro)."],
    ["AtividadesPontos", "Tabela de pontos de atenção e KPI de pontos críticos."],
    ["AtividadesFotos", "Galeria de fotos da obra (Titulo + URL/arquivo em assets/)."],
    ["Contratacoes", "Tabela de status de contratações e KPI de contratações fechadas."],
    ["Concessionarias", "Tabela de etapas de concessionárias."],
    ["CanteiroFuncionarios", "Gráfico 'Funcionários por empresa' e KPI de equipe no canteiro."],
    ["Layout", "Imagem do layout logístico do canteiro (Titulo + URL/arquivo)."],
    ["Rocontec", "Tabela do painel administrativo (taxa administrativa e folha)."],
    ["Documentos", "Cartões de documentos PDF (Titulo, Categoria, Arquivo, DataUpload)."],
    [], 
    ["Observação", "Em colunas de imagem/arquivo (URL, Arquivo, ImagemCapa, ImagemCanteiro), use"],
    ["", "uma URL http(s) completa OU apenas o nome do arquivo já enviado para a pasta"],
    ["", "assets/ do projeto (ex.: capa-slide-1.jpg, relatorio-gescorp-av105.pdf)."],
]

def sheet_config():
    return pd.DataFrame([
        {"Campo": "Projeto", "Valor": "Avenida 105"},
        {"Campo": "DataAtualizacao", "Valor": "10/08/2026"},
        {"Campo": "Responsavel", "Valor": "Nome do Responsável - Cargo"},
        {"Campo": "ImagemCapa", "Valor": ""},
        {"Campo": "ImagemCanteiro", "Valor": ""},
    ])

def sheet_avanco_semanal():
    return pd.DataFrame([{"Semana": f"S{i}", "Previsto": "", "Realizado": ""} for i in range(1, 5)])

def sheet_avanco_acumulado():
    meses = ["Ago", "Set", "Out", "Nov", "Dez", "Jan", "Fev", "Mar", "Abr", "Maio", "Jun"]
    return pd.DataFrame([{"Mes": m, "Previsto": "", "Realizado": ""} for m in meses])

def sheet_curva_s():
    meses = ["Ago", "Set", "Out", "Nov", "Dez", "Jan", "Fev", "Mar", "Abr", "Maio", "Jun"]
    return pd.DataFrame([{
        "Mes": m, "FisicoPrevisto": "", "FisicoRealizado": "",
        "FinanceiroPrevisto": "", "FinanceiroRealizado": ""
    } for m in meses])

def sheet_fluxo_semanal():
    return pd.DataFrame([{"Semana": f"S{i}", "Pedido": 0, "Aprovado": 0} for i in range(1, 5)])

def sheet_fluxo_trimestral():
    return pd.DataFrame([
        {"Mes": "Agosto", "Previsto": 0, "Realizado": "Em andamento"},
        {"Mes": "Setembro", "Previsto": 0, "Realizado": "Em andamento"},
        {"Mes": "Outubro", "Previsto": 0, "Realizado": "Em andamento"},
    ])

def sheet_pontos():
    return pd.DataFrame([
        {"Item": "Fundação", "Descricao": "Exemplo de ponto de atenção", "Responsavel": "Engenharia", "Status": "Monitorar"},
        {"Item": "Instalações Provisórias", "Descricao": "Exemplo de ponto de atenção", "Responsavel": "Engenharia", "Status": "OK"},
        {"Item": "Pagamentos", "Descricao": "Pagamentos programados", "Responsavel": "Rocontec", "Status": "OK"},
    ])

def sheet_fotos():
    return pd.DataFrame([
        {"Titulo": "Vista Geral", "URL": "capa-slide-1.jpg"},
        {"Titulo": "Fundação", "URL": ""},
        {"Titulo": "Equipe Engenharia - Avenida 105", "URL": ""},
    ])

def sheet_contratacoes():
    itens = ["Fundação", "Grua", "Estrutura Metálica", "Fachada / ACM", "Impermeabilização",
             "Instalações Elétricas", "Instalações Hidráulicas", "Esquadrias de Alumínio", "Elevadores"]
    return pd.DataFrame([{"Atividade": i, "Obra": "Não Iniciado", "Suprimentos": "Não Iniciado", "Gerenciadora": "Não Iniciado"} for i in itens])

def sheet_concessionarias():
    etapas = ["Protocolo do Projeto", "Análise Técnica Preliminar", "Vistoria de Campo", "Aprovação do Projeto",
              "Emissão de Guias e Taxas", "Execução da Infraestrutura", "Ligação Provisória", "Vistoria Final",
              "Ligação Definitiva", "Encerramento / Termo de Entrega"]
    return pd.DataFrame([{"N": i + 1, "Etapa": e, "Status": "Não Iniciado"} for i, e in enumerate(etapas)])

def sheet_funcionarios():
    empresas = ["Rocontec (Direto)", "Fundação e Contenção", "Instalações Provisórias", "Segurança", "Topografia"]
    return pd.DataFrame([{"Empresa": e, "Numero": 0} for e in empresas])

def sheet_layout():
    return pd.DataFrame([{"Titulo": "Layout do canteiro", "URL": ""}])

def sheet_rocontec():
    meses = ["Ago/2026", "Set/2026", "Out/2026", "Nov/2026", "Dez/2026", "Jan/2027"]
    return pd.DataFrame([{"Mes": m, "TaxaAdm": "Pendente", "Folha": "Pendente"} for m in meses])

def sheet_documentos():
    return pd.DataFrame([
        {"Titulo": "Projeto", "Categoria": "PROJETO", "Arquivo": "projeto.PDF", "DataUpload": ""},
        {"Titulo": "RELATÓRIO GESCORP - AVENIDA 105", "Categoria": "RELATÓRIO", "Arquivo": "relatorio-gescorp-av105.pdf", "DataUpload": ""},
        {"Titulo": "ATA DE REUNIÃO - AVENIDA 105", "Categoria": "ATA", "Arquivo": "ata-reuniao-av105.pdf", "DataUpload": ""},
    ])

def style_sheet(ws, df):
    for col_idx, col_name in enumerate(df.columns, start=1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(vertical="center")
        width = max(12, min(42, int(df[col_name].astype(str).str.len().max() or 10) + 4, len(col_name) + 6))
        ws.column_dimensions[get_column_letter(col_idx)].width = width
    ws.freeze_panes = "A2"

def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    sheets = {
        "Config": sheet_config(),
        "AvancoFisicoSemanal": sheet_avanco_semanal(),
        "AvancoFisicoAcumulado": sheet_avanco_acumulado(),
        "CurvaS": sheet_curva_s(),
        "FluxoSemanal": sheet_fluxo_semanal(),
        "FluxoTrimestral": sheet_fluxo_trimestral(),
        "AtividadesPontos": sheet_pontos(),
        "AtividadesFotos": sheet_fotos(),
        "Contratacoes": sheet_contratacoes(),
        "Concessionarias": sheet_concessionarias(),
        "CanteiroFuncionarios": sheet_funcionarios(),
        "Layout": sheet_layout(),
        "Rocontec": sheet_rocontec(),
        "Documentos": sheet_documentos(),
    }

    with pd.ExcelWriter(OUTPUT_PATH, engine="openpyxl") as writer:
        pd.DataFrame(INSTRUCOES).to_excel(writer, sheet_name="LEIA-ME", header=False, index=False)
        for name, df in sheets.items():
            df.to_excel(writer, sheet_name=name, index=False)
        for name, df in sheets.items():
            style_sheet(writer.sheets[name], df)
        # Largura maior para a aba de instruções
        ws = writer.sheets["LEIA-ME"]
        ws.column_dimensions["A"].width = 24
        ws.column_dimensions["B"].width = 90
        for row in ws.iter_rows(min_row=1, max_row=1):
            for cell in row:
                cell.font = Font(bold=True)

    print(f"OK: {OUTPUT_PATH}")

if __name__ == "__main__":
    main()
