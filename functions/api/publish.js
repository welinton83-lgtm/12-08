// functions/api/publish.js
// POST /api/publish
// Recebe o HTML somente-leitura gerado pelo painel (o mesmo que antes era
// baixado como arquivo) e guarda no KV do Cloudflare Pages, sob uma chave
// (slug) fixa. A partir daí, qualquer pessoa que abrir
// https://SEU-PROJETO.pages.dev/v/<slug> vê essa versão direto no
// navegador — como uma página normal, sem nenhum arquivo para baixar/abrir.
//
// Requer, configurados no projeto Cloudflare Pages (Settings):
//  - Bindings > KV namespace: variável DASHBOARD_KV apontando para o
//    namespace criado para este projeto.
//  - Variables and Secrets > PUBLISH_TOKEN: um token secreto qualquer,
//    definido por você. O painel pede esse mesmo token antes de publicar.

const MAX_BYTES = 24 * 1024 * 1024; // margem de segurança abaixo do limite do KV (25MB)

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' }
  });
}

function slugify(value) {
  return String(value || 'atual')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-+|-+$)/g, '') || 'atual';
}

export async function onRequestPost(context) {
  const { request, env } = context;

  const token = request.headers.get('x-publish-token') || '';
  if (!env.PUBLISH_TOKEN) {
    return json({ error: 'Este projeto não tem PUBLISH_TOKEN configurado (Settings > Variables and Secrets no Cloudflare Pages).' }, 500);
  }
  if (token !== env.PUBLISH_TOKEN) {
    return json({ error: 'Token de publicação inválido.' }, 401);
  }
  if (!env.DASHBOARD_KV) {
    return json({ error: 'KV não configurado neste projeto (Settings > Bindings > KV namespace > DASHBOARD_KV).' }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Corpo da requisição inválido (esperado JSON).' }, 400);
  }

  const { html, slug } = body || {};
  if (!html || typeof html !== 'string') {
    return json({ error: 'Nenhum HTML foi enviado para publicar.' }, 400);
  }
  if (html.length > MAX_BYTES) {
    return json({ error: `Arquivo grande demais para publicar (${(html.length / 1024 / 1024).toFixed(1)}MB, limite ~24MB). Remova algumas fotos/PDFs enviados pela interface e tente de novo.` }, 413);
  }

  const safeSlug = slugify(slug);
  await env.DASHBOARD_KV.put(`page:${safeSlug}`, html, {
    metadata: { publishedAt: new Date().toISOString(), bytes: html.length }
  });

  const url = new URL(request.url);
  return json({ ok: true, url: `${url.origin}/v/${safeSlug}`, slug: safeSlug });
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'content-type, x-publish-token'
    }
  });
}
