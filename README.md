# AVENIDA 105 — Dashboard Executivo V2.0

Painel de acompanhamento de obra da AVENIDA 105 (Rocontec), **reconstruído sem
Google Sheets**: toda a fonte de dados agora é uma planilha Excel padronizada
(`data/modelo_dados.xlsx`), importada diretamente pela interface. Layout,
tipografia e identidade visual são os mesmos da versão atual — a mudança é
estrutural e tecnológica.

## O que mudou na V2.0

1. **Fim do Google Sheets** — não existe mais `SHEET_ID`/`GIDS`. Todos os
   textos, indicadores, gráficos e tabelas vêm de um arquivo `.xlsx` local.
2. **Importar/atualizar pela interface** — botão **"⇪ Importar planilha"** no
   topo do painel abre um modal com arraste-e-solte para enviar uma nova
   versão da planilha a qualquer momento, sem tocar em código.
3. **Gráficos dinâmicos** — cada gráfico tem uma barrinha de ferramentas para
   trocar o tipo (barras ↔ linhas), mudar a cor de cada série e editar o
   título, tudo em tempo real e salvo no navegador.
4. **Gestão de documentos em PDF** — a aba "Administrativo" virou uma
   biblioteca de documentos: adicione novos PDFs pela interface (ficam
   guardados no navegador) além dos três documentos já publicados
   (Projeto, Relatório GESCORP, Ata de reunião).
5. **Fidelidade visual** — `src/css/style.css` é o CSS original, inalterado.
   Todo o CSS novo está isolado em `src/css/style-v2.css`.
6. **Compartilhamento por link (no Cloudflare Pages)** — botão "Publicar
   link" gera uma página somente-leitura em `/v/<slug>` do próprio site:
   quem recebe só clica e visualiza, sem download nem confusão em celular.
   Alternativa: "Baixar arquivo" para um `.html` único offline.

## Por que este pacote não é "um app React/Next.js com build"

O projeto original é HTML/CSS/JS puro (sem framework, sem etapa de build) e
o requisito nº 5 pede fidelidade visual rigorosa. Reescrever em React/Next.js
trocaria a base de renderização inteira e adicionaria uma etapa de build que
não existia — mais risco de quebrar o layout aprovado sem nenhum ganho real,
já que não há necessidade de roteamento, SSR ou estado complexo aqui. Por
isso a V2.0 mantém a mesma stack (HTML/CSS/JS + Chart.js), agora organizada
em módulos dentro de `src/js/` (cada arquivo tem uma responsabilidade única —
carregamento de dados, gráficos, documentos, etc., equivalente a
"componentes"), e roda em **qualquer hospedagem estática** sem passo de
build. Se no futuro o projeto crescer (múltiplas obras, login, backend
próprio), aí sim migrar para Next.js compensa — hoje seria complexidade
desnecessária.

## Estrutura de pastas

```
dashboard-av105-v2/
├── index.html                  # layout (mesma estrutura visual da V1 + novos módulos)
├── build.py                    # gera modelo_dados.xlsx e empacota tudo em dashboard-v2.zip
├── package.json                 # atalhos npm (dev/build) — opcional
├── wrangler.toml                # config opcional para testar as Functions localmente
├── Dockerfile / nginx.conf     # deploy via Docker
├── vercel.json / netlify.toml  # deploy via Vercel/Netlify
├── functions/                   # Cloudflare Pages Functions (link publicado /v/<slug>)
│   ├── api/publish.js           # POST — grava o HTML gerado no KV
│   └── v/[id].js                 # GET — serve o HTML publicado como página normal
├── assets/                     # logos, fotos de capa, PDFs originais, thumbs
│   └── uploads/                # pasta livre para novos arquivos de imagem, se preferir referenciá-los pelo nome
├── data/
│   └── modelo_dados.xlsx       # planilha-modelo (fonte de dados)
├── scripts/
│   └── generate_modelo.py      # gera/atualiza modelo_dados.xlsx (pandas + openpyxl)
└── src/
    ├── css/
    │   ├── style.css           # CSS original — NÃO MODIFICADO
    │   └── style-v2.css        # estilos novos (upload, toolbars, documentos, toasts, compartilhamento)
    └── js/
        ├── app-config.js       # nomes das abas esperadas no Excel, config geral
        ├── sample-data.js      # dados de fallback (primeira visita)
        ├── db.js               # IndexedDB (planilha importada, fotos e PDFs enviados)
        ├── excel-loader.js     # leitura do .xlsx no navegador (SheetJS)
        ├── chart-manager.js    # gráficos customizáveis (Chart.js)
        ├── render.js           # preenche KPIs, gráficos e tabelas
        ├── documents.js        # galeria de fotos e biblioteca de PDFs
        ├── share-export.js     # gera a versão para compartilhar (link publicado ou arquivo)
        ├── viewer-runtime.js   # runtime somente-leitura embutido na versão compartilhada
        └── main.js             # inicialização, upload, modais, carrossel, impressão
```

## Como rodar localmente

Não há passo de build — é um site estático. Qualquer servidor HTTP simples
funciona (não abra o `index.html` direto com `file://`, pois o navegador
bloqueia `fetch`/IndexedDB nesse modo em alguns navegadores):

```bash
# Opção 1 — Node (não precisa instalar nada globalmente)
npx serve . -l 5173
# abra http://localhost:5173

# Opção 2 — Python
python3 -m http.server 5173
# abra http://localhost:5173

# Opção 3 — usando o atalho do package.json
npm run dev
```

## Planilha de dados — `data/modelo_dados.xlsx`

Abra o arquivo e edite as abas abaixo (todas já vêm preenchidas com os dados
atuais do dashboard). Depois, no painel, clique em **"⇪ Importar planilha"**
e envie o arquivo atualizado — tudo recarrega na hora.

| Aba | Alimenta |
|---|---|
| `Config` | Nome do projeto, responsável, data-base, imagem de capa/canteiro |
| `AvancoFisicoSemanal` | Gráfico "Avanço semanal" + KPIs de avanço |
| `AvancoFisicoAcumulado` | Gráfico "Avanço acumulado" |
| `CurvaS` | Gráfico combinado Curva S (físico/financeiro) |
| `FluxoSemanal` | Gráfico "Pedidos e aprovações" + KPI financeiro |
| `FluxoTrimestral` | Tabela de previsão trimestral |
| `AtividadesPontos` | Tabela de pontos de atenção + KPI de críticos |
| `AtividadesFotos` | Galeria de fotos |
| `Contratacoes` | Tabela de contratações + KPI de fechadas |
| `Concessionarias` | Tabela de etapas de concessionárias |
| `CanteiroFuncionarios` | Gráfico "Funcionários por empresa" + KPI de equipe |
| `Layout` | Imagem do layout logístico do canteiro |
| `Rocontec` | Painel administrativo (taxa/folha) |
| `Documentos` | Cartões de documentos PDF |

Em colunas de imagem/arquivo (`URL`, `Arquivo`, `ImagemCapa`,
`ImagemCanteiro`), use uma **URL http(s) completa** ou apenas o **nome do
arquivo** já publicado na pasta `assets/` do projeto (ex.:
`capa-slide-1.jpg`).

Para editar a estrutura da planilha (adicionar colunas, etc.), altere
`scripts/generate_modelo.py` e rode:

```bash
pip install pandas openpyxl --break-system-packages
python3 scripts/generate_modelo.py
```

## Gráficos customizáveis

Cada painel de gráfico tem uma barra de ferramentas no cabeçalho:

- **▮ Barras / ⟋ Linhas** — troca o tipo de visualização em tempo real.
- **quadradinhos de cor** — um seletor de cor por série do gráfico.
- **✎ Título** — clique para editar o texto do título em linha.
- **↺ Padrão** — descarta as customizações e volta ao layout original.

As escolhas ficam salvas no `localStorage` do navegador (por gráfico) e
continuam valendo mesmo depois de importar uma nova planilha.

## Gerar versão para compartilhar (somente visualização)

Customizações de gráfico, planilha importada e fotos/PDFs enviados pela
interface ficam salvos **no navegador de quem os criou** (localStorage +
IndexedDB) — por isso não aparecem automaticamente para quem abre em outro
navegador ou computador. O botão **"⇩ Gerar versão para compartilhar"** no
topo do painel oferece duas formas de resolver isso, uma delas exigindo o
deploy no Cloudflare Pages (próxima seção):

### 🌐 Publicar link (recomendado — precisa do Cloudflare Pages configurado)

1. Preencha o **"Endereço do link"** (o slug, ex.: `atual`) e o **"Token de
   publicação"** (o mesmo valor que você definiu como secret `PUBLISH_TOKEN`
   no Cloudflare Pages — veja a seção seguinte).
2. Clique em **"🌐 Publicar link"**. O painel gera o snapshot atual e envia
   para `/api/publish` (uma Cloudflare Pages Function), que grava no KV.
3. Você recebe um link fixo, por exemplo:
   `https://SEU-PROJETO.pages.dev/v/atual`

Esse link é uma **página normal** (`Content-Type: text/html`, sem download)
— quem recebe só clica e abre, funciona igual em desktop e celular, sem
diálogo de "abrir com" nem confusão sobre o que é o arquivo. Ele não tem
nenhum botão de edição. Publicar de novo no mesmo slug **substitui** a
versão anterior — o link continua o mesmo, só o conteúdo muda (ótimo para
fixar uma vez no WhatsApp/e-mail e só reenviar quando quiser atualizar
dados).

### ⇩ Baixar arquivo (alternativa offline, funciona em qualquer hospedagem)

Gera **um único arquivo `.html`** com tudo embutido em base64 (imagens,
PDFs, dados, customizações) — não depende de nada externo, nem da pasta
`assets/`. Útil quando o projeto ainda não está no Cloudflare Pages, ou para
mandar um "retrato" pontual por e-mail/Drive. A desvantagem é justamente a
que motivou o link publicado: em alguns celulares, abrir um arquivo `.html`
recebido gera um prompt de "abrir com" que confunde quem não é técnico.
Prefira "Publicar link" sempre que possível.

Ressalvas do arquivo baixado: carrega o Chart.js pela CDN
(`cdn.jsdelivr.net`) — sem internet nenhuma os números/tabelas aparecem mas
os gráficos não desenham — e costuma passar de 20–30 MB (fotos de capa e
PDFs em base64), o que é normal para e-mail/Drive mas pesado para apps de
mensagem com limite de anexo pequeno.

## Deploy no Cloudflare Pages (com GitHub) — necessário para "Publicar link"

O link publicado (`/v/<slug>`) depende de duas peças nativas do Cloudflare
Pages: **Functions** (os arquivos em `functions/`, já incluídos no projeto)
e um **KV namespace** para guardar o HTML publicado. Sem isso, o botão
"Publicar link" mostra um erro claro explicando o que falta — o resto do
painel (edição, planilha, "Baixar arquivo") funciona normalmente mesmo sem
essa configuração.

**1. Suba o projeto para o GitHub**
```bash
cd dashboard-av105-v2
git init
git add .
git commit -m "Dashboard Avenida 105 V2.0"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/SEU-REPO.git
git push -u origin main
```

**2. Conecte o repositório ao Cloudflare Pages**
No [dashboard da Cloudflare](https://dash.cloudflare.com): **Workers & Pages
→ Create application → Pages → Connect to Git** → autorize o GitHub →
selecione o repositório. Em "Set up builds and deployments": deixe o
**build command em branco** e o **output directory como `/`** (é um site
estático, sem etapa de build). Clique em **Save and Deploy**. Em poucos
minutos o site fica no ar em `https://SEU-PROJETO.pages.dev`, e todo novo
`git push` na branch principal reimplanta automaticamente.

**3. Crie o KV namespace e vincule ao projeto**
- No dashboard: **Storage & Databases → KV → Create namespace** (ex.:
  `dashboard-av105-kv`).
- Volte no seu projeto Pages: **Settings → Bindings → Add → KV namespace**.
  Em **Variable name** digite exatamente `DASHBOARD_KV` (é o nome que as
  Functions esperam) e selecione o namespace criado. Salve.

**4. Defina o token de publicação**
- No projeto Pages: **Settings → Variables and Secrets → Add**. Nome:
  `PUBLISH_TOKEN`, valor: qualquer texto secreto à sua escolha, marque
  **Encrypt**. Salve.
- Use esse mesmo valor no campo "Token de publicação" do modal de
  compartilhamento no painel.

**5. Redeploy**
Bindings e secrets só valem a partir do próximo deploy — no projeto Pages,
vá em **Deployments** e clique em **Retry deployment** (ou apenas dê outro
`git push`).

Pronto: o botão "🌐 Publicar link" já funciona, e qualquer link
`https://SEU-PROJETO.pages.dev/v/<slug>` que você publicar abre direto no
navegador de quem receber, sem download.

**Protegendo o painel de edição (opcional, recomendado):** o painel
completo (upload de planilha, customização de gráficos, upload de
fotos/PDFs) fica na mesma URL raiz do site. Se só você deve poder editar,
restrinja o acesso à raiz do site com o
[Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/)
(Zero Trust → Access → Applications → Add an application → Self-hosted),
definindo uma política por e-mail. Isso não afeta os links `/v/<slug>`
publicados, que continuam abertos a quem você enviar o link.

**Testando localmente antes de publicar:** com o
[Wrangler](https://developers.cloudflare.com/workers/wrangler/) instalado,
rode `npx wrangler pages dev . --binding PUBLISH_TOKEN=teste123 --kv
DASHBOARD_KV` na pasta do projeto — ele simula o KV localmente, então dá
para testar o fluxo de publicar/abrir link sem precisar de conta na
Cloudflare.

## Fotos e documentos (upload direto pela interface)

- **Atividades → "⇪ Adicionar fotos"**: envia imagens que passam a aparecer
  na galeria (com botão de remover), sem precisar editar a planilha.
- **Administrativo → "⇪ Adicionar documento PDF"**: envia PDFs que viram
  novos cartões na biblioteca de documentos, com visualização e download.

Esses arquivos ficam guardados no navegador do usuário (IndexedDB) — ideais
para atualizações rápidas de campo, e já entram automaticamente em qualquer
versão gerada por "Gerar versão para compartilhar" (link publicado ou
arquivo). Para que um documento/foto apareça para **todos** os visitantes
mesmo sem essa etapa, adicione o arquivo à pasta `assets/` do projeto e
referencie-o pelo nome nas abas `AtividadesFotos`/`Documentos` da planilha,
depois republique (`git push` se estiver no Cloudflare Pages).

## Script de geração e compactação — `build.py`

Regenera a planilha-modelo e empacota o projeto inteiro em
`dashboard-v2.zip`, pronto para publicar:

```bash
pip install pandas openpyxl --break-system-packages
python3 build.py
```

Saída: `../dashboard-v2.zip` (um nível acima da pasta do projeto), contendo
toda a estrutura de pastas (`src/`, `assets/`, `data/`, `functions/`,
arquivos de deploy).

## Outras opções de deploy

O projeto é um site estático (sem passo de build) e funciona em qualquer
hospedagem — só o botão "🌐 Publicar link" é exclusivo do Cloudflare Pages
(depende de Functions + KV). Nas opções abaixo, use "⇩ Baixar arquivo" para
compartilhar visualizações.

### Vercel
```bash
npm i -g vercel
vercel --prod
```
O projeto já tem `vercel.json`. Não é necessário configurar build command
(deixe em branco / "Other").

### Netlify
```bash
npm i -g netlify-cli
netlify deploy --prod
```
`netlify.toml` já define `publish = "."` e um comando de build vazio.
Também funciona por arraste-e-solte da pasta no painel do Netlify.

### Docker
```bash
docker build -t dashboard-av105 .
docker run -p 8080:80 dashboard-av105
# abra http://localhost:8080
```

### GitHub Pages / qualquer hospedagem estática
Basta subir o conteúdo da pasta `dashboard-av105-v2/` — não há passo de
build. Garanta que o servidor sirva `index.html` na raiz.

## Observações técnicas

- Leitura do Excel no navegador via [SheetJS](https://sheetjs.com/) (CDN).
- Gráficos via [Chart.js 4](https://www.chartjs.org/) (CDN).
- Nenhum dado enviado sai do navegador do usuário — não há backend nem
  serviço externo de armazenamento, exceto quando você opta por "Publicar
  link" (aí o HTML gerado é enviado para o seu próprio Cloudflare KV,
  protegido pelo `PUBLISH_TOKEN`).
- "Gerar PDF do dia" usa a impressão nativa do navegador (`window.print()`)
  com uma folha de estilos de impressão dedicada, exportando o estado atual
  do painel (inclusive customizações de gráfico já aplicadas).
