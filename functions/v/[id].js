// functions/v/[id].js
// GET /v/<slug>
// Serve a última versão publicada para aquele slug direto do KV, como uma
// página HTML normal — é este o link que você compartilha. Abrir no celular
// funciona como abrir qualquer site: sem prompt de "abrir com", sem baixar
// nada.

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-+|-+$)/g, '');
}

function notFoundPage(slug) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Link não encontrado</title>
<style>body{font-family:Arial,Helvetica,sans-serif;background:#0d1016;color:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}
.box{max-width:440px}h1{font-size:20px;margin-bottom:10px}p{color:#aeb5c1;font-size:14px;line-height:1.6}
code{background:#1b2029;padding:2px 6px;border-radius:6px}</style></head>
<body><div class="box"><h1>Este link ainda não foi publicado</h1><p>Nenhuma versão foi publicada em <code>/v/${slug || '—'}</code> até agora, ou o link expirou. Peça para quem administra o painel gerar e publicar uma nova versão.</p></div></body></html>`;
}

export async function onRequestGet(context) {
  const { env, params } = context;
  const slug = slugify(params.id);

  if (!env.DASHBOARD_KV) {
    return new Response('KV não configurado neste projeto (Settings > Bindings > KV namespace > DASHBOARD_KV).', { status: 500 });
  }

  const html = await env.DASHBOARD_KV.get(`page:${slug}`);
  if (!html) {
    return new Response(notFoundPage(slug), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // cache curto: uma nova publicação deve aparecer rápido para quem já tem o link
      'cache-control': 'public, max-age=60, must-revalidate'
    }
  });
}
