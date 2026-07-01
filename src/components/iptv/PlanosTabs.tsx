import React, { useMemo, useState } from 'react';
import { CheckCircle2, CreditCard, Star } from 'lucide-react';
import { defaultDescription, type PublicPlan } from '../../lib/planos';

export type PlanoCard = PublicPlan;

interface PlanosTabsProps {
  planos: PublicPlan[];
  intro?: string;
  features?: Record<string, string[]>;
}

function periodoLabel(months: number) {
  if (months === 1) return '1 Mês';
  return `${months} Meses`;
}

function periodoAnchor(months: number) {
  if (months === 1) return 'mensal';
  if (months === 3) return 'trimestral';
  if (months === 6) return 'semestral';
  return 'anual';
}

function planAnchorId(plano: PublicPlan) {
  return plano.connections === 1
    ? periodoAnchor(plano.months)
    : `${periodoAnchor(plano.months)}-2-conexoes`;
}

function formatPrice(value: number) {
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export default function PlanosTabs({ planos, intro, features }: PlanosTabsProps) {
  const [conexoesSelecionadas, setConexoesSelecionadas] = useState<1 | 2>(1);

  const planosAtivos = useMemo(
    () => planos.filter((p) => p.connections === conexoesSelecionadas),
    [planos, conexoesSelecionadas],
  );

  const defaultFeatures =
    conexoesSelecionadas === 1
      ? ['Milhares de conteúdos', '1 conexão simultânea', 'Catálogo variado', 'Suporte via WhatsApp', 'Ativação imediata']
      : ['Milhares de conteúdos', '2 conexões simultâneas', 'Catálogo variado', 'Suporte via WhatsApp', 'Ativação imediata'];

  const listFeatures = features?.[String(conexoesSelecionadas)] ?? defaultFeatures;

  return (
    <div id="planos" className="max-w-6xl mx-auto scroll-mt-24">
      {intro && <p className="text-center text-sm text-ink-muted mb-6">{intro}</p>}

      <div className="flex justify-center mb-10">
        <div className="inline-flex p-1 rounded-xl border border-border bg-surface">
          {([1, 2] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setConexoesSelecionadas(n)}
              className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                conexoesSelecionadas === n
                  ? 'bg-accent text-accent-ink shadow'
                  : 'text-ink-muted hover:text-ink hover:bg-soft'
              }`}
              aria-pressed={conexoesSelecionadas === n}
            >
              {n} {n === 1 ? 'Conexão' : 'Conexões'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
        {planosAtivos.map((plano) => (
          <div
            key={plano.id}
            id={planAnchorId(plano)}
            className={`relative ${plano.popular ? 'lg:scale-105' : ''} scroll-mt-24`}
          >
            {plano.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                <span className="inline-flex items-center gap-1 bg-accent text-accent-ink px-4 py-2 rounded-full text-xs font-bold">
                  <Star className="h-4 w-4" aria-hidden />
                  MAIS POPULAR
                </span>
              </div>
            )}

            <div
              className={`rounded-2xl border p-8 h-full bg-surface transition-transform hover:scale-[1.02] ${
                plano.popular ? 'border-accent shadow-lg' : 'border-border'
              }`}
            >
              <div className="text-center space-y-6">
                <div>
                  <h3 className="text-2xl font-bold text-ink mb-2">{periodoLabel(plano.months)}</h3>
                  <p className="text-ink-muted text-sm mb-4">{defaultDescription(plano)}</p>
                  <div className="space-y-2">
                    <div className="text-4xl font-bold text-primary">R$ {formatPrice(plano.price)}</div>
                    <div className="text-xs text-ink-muted">R$ {formatPrice(plano.pricePerMonth)}/mês</div>
                    {plano.discountLabel !== '0%' && (
                      <span className="inline-block text-xs bg-secondary/30 text-ink px-2 py-1 rounded-md font-semibold">
                        Economize {plano.discountLabel}
                      </span>
                    )}
                  </div>
                </div>

                <ul className="space-y-3 text-left">
                  {listFeatures.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-ink-muted text-sm">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden />
                      {feature}
                    </li>
                  ))}
                </ul>

                <a
                  href={plano.checkoutPath}
                  className="btn-accent w-full inline-flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <CreditCard className="h-5 w-5" aria-hidden />
                  Assinar agora
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
