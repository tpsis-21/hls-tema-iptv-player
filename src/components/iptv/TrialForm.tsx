import React, { useState } from 'react';
import { trackEvent } from '../../lib/analytics';

type TrialResponse = {
  success: boolean;
  message: string;
  data?: {
    usuario?: string;
    senha?: string;
    url_acesso?: string;
    validade?: string;
  };
};

export default function TrialForm({ productName }: { productName: string }) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrialResponse | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch('/api/trial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, email, telefone }),
      });
      const data = (await res.json()) as TrialResponse;
      if (!data.success) {
        setError(data.message || 'Não foi possível gerar o teste.');
        return;
      }
      trackEvent('trial_request', { method: 'form' });
      setResult(data);
    } catch {
      setError('Falha de comunicação. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (result?.success && result.data) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 space-y-4">
        <h2 className="text-xl font-bold text-ink">Teste liberado!</h2>
        <p className="text-ink-muted">{result.message}</p>
        <dl className="space-y-2 text-sm">
          {result.data.usuario && (
            <div><dt className="font-semibold text-ink">Usuário</dt><dd className="text-ink-muted font-mono">{result.data.usuario}</dd></div>
          )}
          {result.data.senha && (
            <div><dt className="font-semibold text-ink">Senha</dt><dd className="text-ink-muted font-mono">{result.data.senha}</dd></div>
          )}
          {result.data.validade && (
            <div><dt className="font-semibold text-ink">Validade</dt><dd className="text-ink-muted">{result.data.validade}</dd></div>
          )}
        </dl>
        <a href="/download" className="btn-accent inline-flex">Guia de instalação</a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-border bg-surface p-8 space-y-4 max-w-lg mx-auto">
      <h2 className="text-xl font-bold text-ink">Teste grátis {productName}</h2>
      <p className="text-sm text-ink-muted">Preencha os dados para receber acesso de demonstração.</p>
      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>}
      <div>
        <label className="block text-sm font-medium text-ink mb-1" htmlFor="nome">Nome</label>
        <input id="nome" required minLength={3} className="w-full border border-border rounded-lg px-4 py-2 bg-bg text-ink" value={nome} onChange={(e) => setNome(e.target.value)} />
      </div>
      <div>
        <label className="block text-sm font-medium text-ink mb-1" htmlFor="email">E-mail</label>
        <input id="email" type="email" required className="w-full border border-border rounded-lg px-4 py-2 bg-bg text-ink" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className="block text-sm font-medium text-ink mb-1" htmlFor="telefone">WhatsApp</label>
        <input id="telefone" required className="w-full border border-border rounded-lg px-4 py-2 bg-bg text-ink" value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="(11) 99999-9999" />
      </div>
      <button type="submit" disabled={loading} className="btn-accent w-full min-h-[44px] disabled:opacity-50">
        {loading ? 'Gerando teste...' : 'Solicitar teste grátis'}
      </button>
      <p className="text-xs text-ink-muted text-center">
        Sem cartão de crédito. <a href="/planos" className="text-primary hover:underline">Ver planos</a>
      </p>
    </form>
  );
}
