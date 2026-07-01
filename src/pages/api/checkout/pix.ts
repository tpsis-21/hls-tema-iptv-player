import type { APIRoute } from 'astro';
import integrations from '../../../data/integrations.json';
import { enforcePublicRateLimit } from '../../../lib/api-guard';

export const prerender = false;

function webhookUrl(): string {
  return (import.meta.env.PIX_WEBHOOK_URL || integrations.webhooks.pix || '').trim();
}

export const POST: APIRoute = async ({ request }) => {
  const limited = enforcePublicRateLimit(request, 'checkout-pix');
  if (limited) return limited;

  const url = webhookUrl();
  if (!url) {
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Pagamento Pix indisponível. Configure em Admin → Integrações.',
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
        origem: integrations.origins.checkout || 'site_checkout',
      }),
    });

    const payload = await resp.json().catch(() => ({}));
    const data = payload?.data ?? payload;

    return new Response(
      JSON.stringify({
        success: resp.ok && payload?.success !== false,
        message: payload?.message || (resp.ok ? 'Pix gerado.' : 'Falha ao gerar Pix.'),
        data: {
          qrText: data?.qrText || data?.pixCopiaECola,
          checkoutUrl: data?.checkoutUrl || data?.url,
          qrImageBase64: data?.qrImageBase64,
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  } catch {
    return new Response(
      JSON.stringify({ success: false, message: 'Falha de comunicação com o gateway Pix.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }
};
