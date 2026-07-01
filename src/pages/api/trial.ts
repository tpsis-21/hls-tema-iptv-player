import type { APIRoute } from 'astro';
import integrations from '../../data/integrations.json';
import { enforcePublicRateLimit } from '../../lib/api-guard';

export const prerender = false;

function webhookUrl(): string {
  return (import.meta.env.TRIAL_WEBHOOK_URL || integrations.webhooks.trial || '').trim();
}

export const POST: APIRoute = async ({ request }) => {
  const limited = enforcePublicRateLimit(request, 'trial');
  if (limited) return limited;

  const url = webhookUrl();
  if (!url) {
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Teste grátis indisponível no momento. Configure em Admin → Integrações.',
        error: 'missing_webhook',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }

  try {
    const body = await request.json();
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ...body,
        origem: integrations.origins.trial || 'site_trial',
      }),
    });

    const payload = await resp.json().catch(() => ({}));
    const first = Array.isArray(payload) ? payload[0] : payload;
    const success =
      first?.success === true ||
      String(first?.status || '').toLowerCase() === 'sucesso' ||
      String(first?.status || '').toLowerCase() === 'success';

    return new Response(
      JSON.stringify({
        success,
        message: first?.message || (success ? 'Teste gerado com sucesso.' : 'Não foi possível gerar o teste.'),
        data: first?.data,
        error: first?.error || first?.code,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  } catch {
    return new Response(
      JSON.stringify({ success: false, message: 'Falha de comunicação. Tente novamente.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }
};
