import type { APIRoute } from 'astro';
import integrations from '../../data/integrations.json';
import { enforcePublicRateLimit } from '../../lib/api-guard';

export const prerender = false;

function webhookUrl(): string {
  return (import.meta.env.CONTACT_WEBHOOK_URL || integrations.webhooks.contact || '').trim();
}

export const POST: APIRoute = async ({ request }) => {
  const limited = enforcePublicRateLimit(request, 'contact');
  if (limited) return limited;

  const url = webhookUrl();
  if (!url) {
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Canal de contato indisponível. Configure em Admin → Integrações.',
        error: 'missing_webhook',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }

  try {
    const body = await request.json();
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...body,
        origem: integrations.origins.contact || 'site_contact',
        submittedAt: new Date().toISOString(),
      }),
    });

    if (!resp.ok) {
      return new Response(
        JSON.stringify({ success: false, message: 'Não foi possível enviar sua mensagem agora.' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Mensagem enviada com sucesso.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  } catch {
    return new Response(
      JSON.stringify({ success: false, message: 'Falha ao enviar mensagem.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }
};
