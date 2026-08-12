#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build.py — Script de geração e compactação do pacote AVENIDA 105 V2.0.

O que ele faz ao rodar (execute a partir da pasta raiz do projeto,
"dashboard-av105-v2/", exatamente onde este arquivo está):

  1. Regenera data/modelo_dados.xlsx a partir de scripts/generate_modelo.py
     (garante que a planilha-modelo sempre reflita as abas/colunas atuais).
  2. Compacta toda a pasta do projeto (index.html, src/, assets/, data/,
     README.md, arquivos de deploy etc.) em ../dashboard-v2.zip, pronta
     para publicar em qualquer hospedagem estática.

Uso:
    python3 build.py

Requer: pandas, openpyxl (apenas para o passo 1).
    pip install pandas openpyxl --break-system-packages
"""
import os
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
PROJECT_NAME = "dashboard-av105-v2"
ZIP_PATH = os.path.join(os.path.dirname(ROOT), "dashboard-v2.zip")

# Pastas/arquivos que NÃO entram no zip de distribuição
EXCLUDE_DIRS = {".git", "__pycache__", "node_modules", ".DS_Store", ".wrangler"}
EXCLUDE_FILES = {".DS_Store"}


def regenerate_model():
    print("→ Regenerando data/modelo_dados.xlsx ...")
    script = os.path.join(ROOT, "scripts", "generate_modelo.py")
    result = subprocess.run([sys.executable, script], cwd=ROOT)
    if result.returncode != 0:
        raise SystemExit("Falha ao gerar modelo_dados.xlsx — verifique se 'pandas' e 'openpyxl' estão instalados.")


def build_zip():
    print(f"→ Compactando projeto em {ZIP_PATH} ...")
    if os.path.exists(ZIP_PATH):
        os.remove(ZIP_PATH)

    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
        for current_dir, dirs, files in os.walk(ROOT):
            dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
            for file_name in files:
                if file_name in EXCLUDE_FILES or file_name == os.path.basename(__file__) and False:
                    continue
                full_path = os.path.join(current_dir, file_name)
                rel_path = os.path.relpath(full_path, ROOT)
                arcname = os.path.join(PROJECT_NAME, rel_path)
                zf.write(full_path, arcname)

    size_mb = os.path.getsize(ZIP_PATH) / (1024 * 1024)
    print(f"OK: {ZIP_PATH} ({size_mb:.1f} MB)")


if __name__ == "__main__":
    regenerate_model()
    build_zip()
    print("\nPronto! Suba a pasta 'dashboard-av105-v2' (dentro do zip) em Vercel, Netlify,")
    print("GitHub Pages ou via Docker — veja README.md para o passo a passo de cada opção.")
