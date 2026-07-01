import React, { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { triggerToast } from '../admin/CmsToaster';
import { githubApi } from '../../lib/adminApi';
import { findProhibitedTerms } from '../../lib/content-guards';
import {
  buildCheckoutPath,
  calcSavingsLabel,
  centsToNumber,
  enrichPlans,
  normalizePaymentRouting,
  normalizeRawPlan,
  reaisToCents,
  validatePlans,
  type PaymentRouting,
  type PlanosFile,
  type RawPlan,
} from '../../lib/planos';

const emptyPlan = (): RawPlan => ({
  id: `plano-${Date.now()}`,
  months: 1,
  connections: 1,
  priceCents: 0,
  popular: false,
  title: 'Novo plano',
  description: '',
  checkoutPath: '/checkout?plano=mensal',
  caktoUrl: '',
});

function parsePlanosFile(raw: unknown): PlanosFile {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const plans = Array.isArray(data.plans) ? data.plans.map((p) => normalizeRawPlan(p as Record<string, unknown>)) : [];
  return {
    intro: String(data.intro || ''),
    connectionOptions: Array.isArray(data.connectionOptions) ? data.connectionOptions.map(Number) : [1, 2],
    features: (data.features && typeof data.features === 'object' ? data.features : {}) as Record<string, string[]>,
    plans,
  };
}

export default function PlanosEditor() {
  const [data, setData] = useState<PlanosFile | null>(null);
  const [paymentRouting, setPaymentRouting] = useState<PaymentRouting | null>(null);
  const [fileSha, setFileSha] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const enriched = useMemo(() => (data ? enrichPlans(data.plans) : []), [data]);

  React.useEffect(() => {
    Promise.all([
      githubApi('read', 'src/data/planos.json'),
      githubApi('read', 'src/data/integrations.json').catch(() => null),
    ])
      .then(([planosRes, integrationsRes]) => {
        setData(parsePlanosFile(JSON.parse(planosRes?.content || '{}')));
        setFileSha(planosRes.sha);
        if (integrationsRes?.content) {
          const parsed = JSON.parse(integrationsRes.content) as { paymentRouting?: unknown };
          setPaymentRouting(normalizePaymentRouting(parsed.paymentRouting));
        } else {
          setPaymentRouting(normalizePaymentRouting(undefined));
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const updatePlan = (index: number, patch: Partial<RawPlan>) => {
    if (!data) return;
    const plans = [...data.plans];
    const merged = { ...plans[index], ...patch };
    const autoKeys = ['id', 'months', 'connections'] as const;
    const shouldAutoPath = autoKeys.some((k) => patch[k] !== undefined) && patch.checkoutPath === undefined;
    if (shouldAutoPath) {
      merged.checkoutPath = buildCheckoutPath(merged.id);
    }
    plans[index] = merged;
    setData({ ...data, plans });
  };

  const handleSave = async () => {
    if (!data) return;

    const textBlob = [data.intro, ...data.plans.flatMap((p) => [p.title, p.description || '', p.id])].join(' ');
    const hits = findProhibitedTerms(textBlob);
    if (hits.length) {
      const msg = `Conteúdo contém termos não permitidos: ${hits.join(', ')}`;
      setError(msg);
      triggerToast(msg, 'error');
      return;
    }

    const validationErrors = validatePlans(data.plans, paymentRouting || undefined);
    if (validationErrors.length > 0) {
      setError(validationErrors.join(' '));
      triggerToast('Corrija os erros antes de salvar.', 'error');
      return;
    }

    setSaving(true);
    setError('');
    triggerToast('Salvando planos...', 'progress', 30);
    try {
      const res = await githubApi('write', 'src/data/planos.json', {
        content: JSON.stringify(data, null, 2),
        sha: fileSha,
        message: 'CMS: atualizar planos',
      });
      setFileSha(res.sha);
      triggerToast('Planos salvos!', 'success', 100);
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

  return (
    <div className="max-w-5xl pb-24">
      <div className="flex items-center justify-between mb-6 p-4 bg-adm-surface border border-adm-border rounded-lg">
        <div>
          <h2 className="text-lg font-bold text-adm-ink">Planos e preços</h2>
          <p className="text-xs text-adm-ink-muted mt-1">
            Preços em centavos no JSON — desconto calculado automaticamente na exibição.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="bg-adm-primary text-white px-5 py-2 rounded-lg text-sm font-bold disabled:opacity-50"
        >
          {saving ? 'Salvando...' : 'Salvar'}
        </button>
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      <div className="mb-6 p-4 bg-adm-surface border border-adm-border rounded-lg">
        <label className="block text-xs font-bold text-adm-ink-muted uppercase mb-2">Texto introdutório</label>
        <textarea
          className={`${inputClass} resize-y`}
          rows={2}
          value={data.intro}
          onChange={(e) => setData({ ...data, intro: e.target.value })}
        />
      </div>

      {data.plans.map((plan, i) => {
        const preview = enriched[i];
        const savings = calcSavingsLabel(data.plans, plan);

        return (
          <div key={plan.id || i} className="mb-6 p-6 bg-adm-surface border border-adm-border rounded-lg space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-adm-ink">{plan.title || `Plano ${i + 1}`}</h3>
              {plan.months > 1 && (
                <span className="text-xs font-semibold text-adm-primary bg-adm-elev px-2 py-1 rounded">
                  Economia calculada: {savings}
                </span>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-adm-ink-muted">Título</label>
                <input className={inputClass} value={plan.title} onChange={(e) => updatePlan(i, { title: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-bold text-adm-ink-muted">ID (slug interno)</label>
                <input className={inputClass} value={plan.id} onChange={(e) => updatePlan(i, { id: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-bold text-adm-ink-muted">Preço total (R$)</label>
                <input
                  type="number"
                  min={0.01}
                  step={0.01}
                  className={inputClass}
                  value={centsToNumber(plan.priceCents) || ''}
                  onChange={(e) => updatePlan(i, { priceCents: reaisToCents(Number(e.target.value)) })}
                />
                <p className="text-[10px] text-adm-ink-muted mt-1">
                  Armazenado: {plan.priceCents} centavos
                  {preview ? ` · ${preview.pricePerMonth.toFixed(2)}/mês` : ''}
                </p>
              </div>
              <div>
                <label className="text-xs font-bold text-adm-ink-muted">Meses</label>
                <input
                  type="number"
                  min={1}
                  className={inputClass}
                  value={plan.months}
                  onChange={(e) => updatePlan(i, { months: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-adm-ink-muted">Conexões</label>
                <select
                  className={inputClass}
                  value={plan.connections}
                  onChange={(e) => updatePlan(i, { connections: Number(e.target.value) as 1 | 2 })}
                >
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-adm-ink-muted">URL checkout interno</label>
                <input className={inputClass} value={plan.checkoutPath} onChange={(e) => updatePlan(i, { checkoutPath: e.target.value })} />
                <p className="text-[10px] text-adm-ink-muted mt-1">Atualiza automaticamente ao mudar ID, meses ou conexões.</p>
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-adm-ink-muted">URL pagamento Cakto (cartão / Pix externo)</label>
                <input
                  className={inputClass}
                  value={plan.caktoUrl}
                  onChange={(e) => updatePlan(i, { caktoUrl: e.target.value })}
                  placeholder="https://pay.cakto.com.br/..."
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-adm-ink-muted">Descrição (opcional)</label>
                <input className={inputClass} value={plan.description || ''} onChange={(e) => updatePlan(i, { description: e.target.value })} />
              </div>
              <label className="flex items-center gap-2 text-sm text-adm-ink">
                <input type="checkbox" checked={plan.popular} onChange={(e) => updatePlan(i, { popular: e.target.checked })} />
                Marcar como mais popular
              </label>
            </div>
          </div>
        );
      })}

      <button
        type="button"
        className="text-sm text-adm-primary font-semibold"
        onClick={() => setData({ ...data, plans: [...data.plans, emptyPlan()] })}
      >
        + Adicionar plano
      </button>
    </div>
  );
}
