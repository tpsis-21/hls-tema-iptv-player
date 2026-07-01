import React, { useMemo, useState } from 'react';
import type { PaymentRouting, PublicPlan } from '../../lib/planos';
import { formatBRL } from '../../lib/planos';
import { trackEvent } from '../../lib/analytics';

type PlanoSlug = 'mensal' | 'trimestral' | 'semestral' | 'anual';

interface CheckoutFormProps {
  planos: PublicPlan[];
  paymentRouting: PaymentRouting;
  initialPlano?: string | null;
  initialConexoes?: string | null;
}

function parsePlano(value: string | null | undefined): PlanoSlug {
  const v = (value || 'mensal').toLowerCase();
  if (v === 'trimestral' || v === 'semestral' || v === 'anual') return v;
  return 'mensal';
}

export default function CheckoutForm({
  planos,
  paymentRouting,
  initialPlano,
  initialConexoes,
}: CheckoutFormProps) {
  const [plano, setPlano] = useState<PlanoSlug>(parsePlano(initialPlano));
  const [conexoes, setConexoes] = useState<1 | 2>(initialConexoes === '2' ? 2 : 1);
  const [metodo, setMetodo] = useState<'pix' | 'cartao'>('pix');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pixData, setPixData] = useState<{ qrText?: string; checkoutUrl?: string } | null>(null);

  const monthsMap: Record<PlanoSlug, number> = { mensal: 1, trimestral: 3, semestral: 6, anual: 12 };

  const selecionado = useMemo(
    () => planos.find((p) => p.months === monthsMap[plano] && p.connections === conexoes),
    [planos, plano, conexoes],
  );

  const activeRoute = metodo === 'pix' ? paymentRouting.pix : paymentRouting.card;

  const redirectToCakto = () => {
    if (!selecionado?.caktoUrl?.trim()) {
      setError('Link Cakto não configurado. Configure em Admin → Planos.');
      return false;
    }
    window.location.href = selecionado.caktoUrl;
    return true;
  };

  const handlePixCheckout = async () => {
    if (!selecionado) return;
    setLoading(true);
    setError('');
    setPixData(null);
    try {
      const res = await fetch('/api/checkout/pix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome,
          email,
          telefone,
          plano,
          conexoes,
          valor: (selecionado.priceCents / 100).toFixed(2).replace('.', ','),
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.message || 'Não foi possível gerar o Pix.');
        return;
      }
      trackEvent('checkout_pix', { plano, conexoes: String(conexoes) });
      setPixData(data.data || {});
    } catch {
      setError('Falha de comunicação. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selecionado) return;

    trackEvent('begin_checkout', {
      plano,
      conexoes: String(conexoes),
      metodo,
      valor: selecionado.priceCents,
    });

    if (activeRoute === 'cakto') {
      redirectToCakto();
      return;
    }

    if (metodo === 'pix') {
      await handlePixCheckout();
      return;
    }

    // Cartão + checkout interno: coleta dados e redireciona ao Cakto
    if (!redirectToCakto()) return;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <a href="/planos" className="text-sm text-primary hover:underline">← Voltar para planos</a>

      <div className="rounded-2xl border border-border bg-surface p-6 space-y-4">
        <h1 className="text-2xl font-bold text-ink">Checkout</h1>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-ink-muted uppercase">Período</label>
            <select className="w-full border border-border rounded-lg px-3 py-2 bg-bg" value={plano} onChange={(e) => setPlano(e.target.value as PlanoSlug)}>
              <option value="mensal">Mensal</option>
              <option value="trimestral">Trimestral</option>
              <option value="semestral">Semestral</option>
              <option value="anual">Anual</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-ink-muted uppercase">Conexões</label>
            <select className="w-full border border-border rounded-lg px-3 py-2 bg-bg" value={conexoes} onChange={(e) => setConexoes(Number(e.target.value) as 1 | 2)}>
              <option value={1}>1</option>
              <option value={2}>2</option>
            </select>
          </div>
        </div>

        {selecionado && (
          <p className="text-lg font-semibold text-primary">
            Total: {formatBRL(selecionado.priceCents)} ({selecionado.title})
          </p>
        )}

        <div className="flex gap-2">
          <button type="button" onClick={() => setMetodo('pix')} className={`flex-1 py-2 rounded-lg text-sm font-semibold ${metodo === 'pix' ? 'bg-accent text-accent-ink' : 'border border-border'}`}>Pix</button>
          <button type="button" onClick={() => setMetodo('cartao')} className={`flex-1 py-2 rounded-lg text-sm font-semibold ${metodo === 'cartao' ? 'bg-accent text-accent-ink' : 'border border-border'}`}>Cartão</button>
        </div>

        <p className="text-xs text-ink-muted">
          {metodo === 'pix'
            ? paymentRouting.pix === 'checkout'
              ? 'Pix será gerado nesta página via checkout interno.'
              : 'Você será redirecionado ao link Cakto do plano.'
            : paymentRouting.card === 'cakto'
              ? 'Cartão: redirecionamento direto ao Cakto.'
              : 'Cartão: dados coletados aqui e redirecionamento ao Cakto.'}
        </p>

        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>}

        {pixData?.checkoutUrl && (
          <a href={pixData.checkoutUrl} target="_blank" rel="noopener noreferrer" className="btn-accent inline-flex">
            Abrir pagamento Pix
          </a>
        )}
        {pixData?.qrText && (
          <div className="text-xs break-all bg-soft p-3 rounded border border-border font-mono">{pixData.qrText}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {activeRoute === 'checkout' && metodo === 'pix' && (
            <>
              <input required placeholder="Nome completo" className="w-full border border-border rounded-lg px-4 py-2 bg-bg" value={nome} onChange={(e) => setNome(e.target.value)} />
              <input required type="email" placeholder="E-mail" className="w-full border border-border rounded-lg px-4 py-2 bg-bg" value={email} onChange={(e) => setEmail(e.target.value)} />
              <input required placeholder="WhatsApp" className="w-full border border-border rounded-lg px-4 py-2 bg-bg" value={telefone} onChange={(e) => setTelefone(e.target.value)} />
            </>
          )}
          {activeRoute === 'checkout' && metodo === 'cartao' && (
            <>
              <input required placeholder="Nome completo" className="w-full border border-border rounded-lg px-4 py-2 bg-bg" value={nome} onChange={(e) => setNome(e.target.value)} />
              <input required type="email" placeholder="E-mail" className="w-full border border-border rounded-lg px-4 py-2 bg-bg" value={email} onChange={(e) => setEmail(e.target.value)} />
              <input required placeholder="WhatsApp" className="w-full border border-border rounded-lg px-4 py-2 bg-bg" value={telefone} onChange={(e) => setTelefone(e.target.value)} />
            </>
          )}
          <button type="submit" disabled={loading || !selecionado} className="btn-accent w-full min-h-[44px] disabled:opacity-50">
            {loading
              ? 'Processando...'
              : activeRoute === 'cakto'
                ? 'Ir para pagamento'
                : metodo === 'pix'
                  ? 'Gerar Pix'
                  : 'Continuar para pagamento'}
          </button>
        </form>
      </div>
    </div>
  );
}
