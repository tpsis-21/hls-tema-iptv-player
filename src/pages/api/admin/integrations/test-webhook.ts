import type { APIRoute } from 'astro';

export const prerender = false;

const SAMPLE_PAYLOADS = {
  trial: {
    nome: 'Teste Admin',
    email: 'admin@teste.local',
    telefone: '11999999999',
    _test: true,
  },
  contact: {
    nome: 'Teste Admin',
    email: 'admin@teste.local',
    telefone: '11999999999',
    mensagem: 'Webhook de teste disparado pelo painel admin.',
    _test: true,
  },
  pix: {
    nome: 'Teste Admin',
    email: 'admin@teste.local',
    telefone: '11999999999',
    plano: 'mensal',
    conexoes: 1,
    valor: '30,00',
    _test: true,
  },
} as const;

export const POST: APIRoute = async ({ request }) => {
  let body: { type?: string; url?: string };
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ ok: false, message: 'JSON inválido.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const type = body.type as keyof typeof SAMPLE_PAYLOADS | undefined;
  const url = String(body.url || '').trim();

  if (!type || !SAMPLE_PAYLOADS[type]) {
    return new Response(JSON.stringify({ ok: false, message: 'Tipo inválido. Use trial, contact ou pix.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!url.startsWith('https://')) {
    return new Response(JSON.stringify({ ok: false, message: 'URL do webhook deve começar com https://' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const started = Date.now();
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ...SAMPLE_PAYLOADS[type],
        origem: `admin_test_${type}`,
        testedAt: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(15000),
    });

    const text = await resp.text();
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text.slice(0, 500) };
    }

    return new Response(
      JSON.stringify({
        ok: resp.ok,
        status: resp.status,
        durationMs: Date.now() - started,
        response: parsed,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Falha ao chamar webhook.';
    return new Response(JSON.stringify({ ok: false, message }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
