import React, { useState } from 'react';
import { Loader2, Zap } from 'lucide-react';
import { triggerToast } from './CmsToaster';
import { githubApi } from '../../lib/adminApi';
import { normalizePaymentRouting, type PaymentRouting } from '../../lib/planos';

type IntegrationsFile = {
  origins: { trial: string; contact: string; checkout: string };
  webhooks: { trial: string; contact: string; pix: string };
  paymentRouting: PaymentRouting;
  support: { emailInbound: string; whatsappUrl: string; chatUrl: string };
};

function parseIntegrations(raw: unknown): IntegrationsFile {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const origins = (data.origins && typeof data.origins === 'object' ? data.origins : {}) as IntegrationsFile['origins'];
  const webhooks = (data.webhooks && typeof data.webhooks === 'object' ? data.webhooks : {}) as IntegrationsFile['webhooks'];
  const support = (data.support && typeof data.support === 'object' ? data.support : {}) as IntegrationsFile['support'];

  return {
    origins: {
      trial: String(origins.trial || 'site_trial'),
      contact: String(origins.contact || 'site_contact'),
      checkout: String(origins.checkout || 'site_checkout'),
    },
    webhooks: {
      trial: String(webhooks.trial || ''),
      contact: String(webhooks.contact || ''),
      pix: String(webhooks.pix || ''),
    },
    paymentRouting: normalizePaymentRouting(data.paymentRouting),
    support: {
      emailInbound: String(support.emailInbound || ''),
      whatsappUrl: String(support.whatsappUrl || ''),
      chatUrl: String(support.chatUrl || ''),
    },
  };
}

function RoutingOption({
  name,
  value,
  checked,
  title,
  description,
  onChange,
}: {
  name: string;
  value: PaymentRouting['pix'];
  checked: boolean;
  title: string;
  description: string;
  onChange: () => void;
}) {
  return (
    <label className="flex items-start gap-2 p-3 border border-adm-border rounded-xl cursor-pointer hover:bg-adm-elev/50">
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="mt-1" />
      <span>
        <span className="block font-semibold text-adm-ink text-sm">{title}</span>
        <span className="block text-xs text-adm-ink-muted">{description}</span>
      </span>
    </label>
  );
}

export default function IntegracoesEditor() {
  const [data, setData] = useState<IntegrationsFile | null>(null);
  const [fileSha, setFileSha] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [testing, setTesting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState('');

  React.useEffect(() => {
    githubApi('read', 'src/data/integrations.json')
      .then((res) => {
        setData(parseIntegrations(JSON.parse(res?.content || '{}')));
        setFileSha(res.sha);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (!data) return;
    setSaving(true);
    setError('');
    triggerToast('Salvando integrações...', 'progress', 30);
    try {
      const res = await githubApi('write', 'src/data/integrations.json', {
        content: JSON.stringify(data, null, 2),
        sha: fileSha,
        message: 'CMS: atualizar integrações',
      });
      setFileSha(res.sha);
      triggerToast('Integrações salvas!', 'success', 100);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar';
      setError(msg);
      triggerToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20 text-adm-ink-muted">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!data) return <p className="text-red-600">{error || 'Arquivo não encontrado.'}</p>;

  const inputClass =
    'w-full bg-adm-surface border border-adm-border rounded-md px-3 py-2 text-sm text-adm-ink';

  const setWebhook = (key: keyof IntegrationsFile['webhooks'], value: string) => {
    setData({ ...data, webhooks: { ...data.webhooks, [key]: value } });
  };

  const setOrigin = (key: keyof IntegrationsFile['origins'], value: string) => {
    setData({ ...data, origins: { ...data.origins, [key]: value } });
  };

  const setSupport = (key: keyof IntegrationsFile['support'], value: string) => {
    setData({ ...data, support: { ...data.support, [key]: value } });
  };

  const setRouting = (patch: Partial<PaymentRouting>) => {
    setData({ ...data, paymentRouting: { ...data.paymentRouting, ...patch } });
  };

  const testWebhook = async (type: keyof IntegrationsFile['webhooks']) => {
    if (!data) return;
    const url = data.webhooks[type].trim();
    if (!url) {
      triggerToast('Preencha a URL do webhook antes de testar.', 'error');
      return;
    }
    setTesting(type);
    setTestResult('');
    try {
      const res = await fetch('/api/admin/integrations/test-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, url }),
      });
      const payload = await res.json();
      if (payload.ok) {
        triggerToast(`Webhook ${type}: OK (${payload.status}) em ${payload.durationMs}ms`, 'success');
        setTestResult(`${type}: HTTP ${payload.status} — ${payload.durationMs}ms`);
      } else {
        triggerToast(payload.message || `Webhook ${type} falhou.`, 'error');
        setTestResult(`${type}: ${payload.message || 'falhou'}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao testar';
      triggerToast(msg, 'error');
      setTestResult(msg);
    } finally {
      setTesting(null);
    }
  };

  return (
    <div className="max-w-3xl pb-24">
      <div className="flex items-center justify-between mb-6 p-4 bg-adm-surface border border-adm-border rounded-lg">
        <div>
          <h2 className="text-lg font-bold text-adm-ink">Integrações</h2>
          <p className="text-xs text-adm-ink-muted mt-1">
            Webhooks, roteamento de pagamento e suporte — <code className="bg-adm-elev px-1 rounded">integrations.json</code>
          </p>
        </div>
        <button type="button" onClick={handleSave} disabled={saving} className="bg-adm-primary text-white px-5 py-2 rounded-lg text-sm font-bold disabled:opacity-50">
          {saving ? 'Salvando...' : 'Salvar'}
        </button>
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      <section className="mb-6 p-6 bg-adm-surface border border-adm-border rounded-lg space-y-4">
        <h3 className="font-bold text-adm-ink">Roteamento de pagamento</h3>
        <p className="text-xs text-adm-ink-muted">Define se Pix e cartão usam o checkout interno ou o link Cakto do plano.</p>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-adm-ink">Pix</p>
            <RoutingOption
              name="routing_pix"
              value="checkout"
              checked={data.paymentRouting.pix === 'checkout'}
              title="Checkout interno"
              description="Gera Pix em /checkout via webhook n8n."
              onChange={() => setRouting({ pix: 'checkout' })}
            />
            <RoutingOption
              name="routing_pix"
              value="cakto"
              checked={data.paymentRouting.pix === 'cakto'}
              title="Cakto"
              description="Redireciona para o link Cakto do plano."
              onChange={() => setRouting({ pix: 'cakto' })}
            />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-adm-ink">Cartão</p>
            <RoutingOption
              name="routing_card"
              value="cakto"
              checked={data.paymentRouting.card === 'cakto'}
              title="Cakto"
              description="Redireciona para o link Cakto do plano."
              onChange={() => setRouting({ card: 'cakto' })}
            />
            <RoutingOption
              name="routing_card"
              value="checkout"
              checked={data.paymentRouting.card === 'checkout'}
              title="Checkout interno"
              description="Coleta dados no /checkout e redireciona ao Cakto."
              onChange={() => setRouting({ card: 'checkout' })}
            />
          </div>
        </div>
      </section>

      <section className="mb-6 p-6 bg-adm-surface border border-adm-border rounded-lg space-y-4">
        <h3 className="font-bold text-adm-ink">Webhooks (n8n)</h3>
        <p className="text-xs text-adm-ink-muted">Opcional no deploy inicial. Configure aqui ou via variáveis na Vercel.</p>
        {(['trial', 'contact', 'pix'] as const).map((key) => (
          <div key={key}>
            <label className="text-xs font-bold text-adm-ink-muted uppercase">{key}</label>
            <div className="flex gap-2 mt-1">
              <input className={`${inputClass} flex-1`} value={data.webhooks[key]} onChange={(e) => setWebhook(key, e.target.value)} placeholder="https://hook.exemplo.in/webhook/..." />
              <button
                type="button"
                onClick={() => testWebhook(key)}
                disabled={testing === key}
                className="shrink-0 px-3 py-2 border border-adm-border rounded-md text-xs font-semibold text-adm-ink hover:bg-adm-elev disabled:opacity-50 flex items-center gap-1"
              >
                {testing === key ? <Loader2 className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
                Testar
              </button>
            </div>
          </div>
        ))}
        {testResult && <p className="text-xs text-adm-ink-muted">{testResult}</p>}
      </section>

      <section className="mb-6 p-6 bg-adm-surface border border-adm-border rounded-lg space-y-4">
        <h3 className="font-bold text-adm-ink">Origens (payload)</h3>
        {(['trial', 'contact', 'checkout'] as const).map((key) => (
          <div key={key}>
            <label className="text-xs font-bold text-adm-ink-muted uppercase">{key}</label>
            <input className={inputClass} value={data.origins[key]} onChange={(e) => setOrigin(key, e.target.value)} />
          </div>
        ))}
      </section>

      <section className="p-6 bg-adm-surface border border-adm-border rounded-lg space-y-4">
        <h3 className="font-bold text-adm-ink">Suporte exclusivo</h3>
        <div>
          <label className="text-xs font-bold text-adm-ink-muted">E-mail inbound</label>
          <input className={inputClass} value={data.support.emailInbound} onChange={(e) => setSupport('emailInbound', e.target.value)} />
        </div>
        <div>
          <label className="text-xs font-bold text-adm-ink-muted">WhatsApp (URL wa.me)</label>
          <input className={inputClass} value={data.support.whatsappUrl} onChange={(e) => setSupport('whatsappUrl', e.target.value)} />
        </div>
        <div>
          <label className="text-xs font-bold text-adm-ink-muted">Chat</label>
          <input className={inputClass} value={data.support.chatUrl} onChange={(e) => setSupport('chatUrl', e.target.value)} />
        </div>
      </section>
    </div>
  );
}
