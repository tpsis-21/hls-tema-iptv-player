export type PaymentRoute = 'checkout' | 'cakto';

export type PaymentRouting = {
  pix: PaymentRoute;
  card: PaymentRoute;
};

export type RawPlan = {
  id: string;
  months: number;
  connections: 1 | 2;
  priceCents: number;
  popular: boolean;
  title: string;
  description?: string;
  checkoutPath: string;
  caktoUrl: string;
};

export type PublicPlan = RawPlan & {
  price: number;
  pricePerMonth: number;
  discountLabel: string;
};

export type PlanosFile = {
  intro: string;
  connectionOptions: number[];
  features: Record<string, string[]>;
  plans: RawPlan[];
};

export function centsToNumber(cents: number): number {
  return Math.round(cents) / 100;
}

export function reaisToCents(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * 100);
}

export function formatBRL(cents: number): string {
  return centsToNumber(cents).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Compatível com JSON legado que ainda usa `price` em reais. */
export function normalizeRawPlan(plan: Record<string, unknown>): RawPlan {
  const priceCents =
    typeof plan.priceCents === 'number' && plan.priceCents > 0
      ? Math.round(plan.priceCents)
      : reaisToCents(Number(plan.price) || 0);

  return {
    id: String(plan.id || ''),
    months: Number(plan.months) || 1,
    connections: (Number(plan.connections) === 2 ? 2 : 1) as 1 | 2,
    priceCents,
    popular: Boolean(plan.popular),
    title: String(plan.title || ''),
    description: plan.description ? String(plan.description) : undefined,
    checkoutPath: String(plan.checkoutPath || '/checkout'),
    caktoUrl: String(plan.caktoUrl || ''),
  };
}

export function calcSavingsLabel(plans: RawPlan[], plan: RawPlan): string {
  if (plan.months <= 1) return '0%';

  const monthly = plans.find((p) => p.connections === plan.connections && p.months === 1);
  if (!monthly || monthly.priceCents <= 0) return '0%';

  const expected = monthly.priceCents * plan.months;
  if (expected <= 0) return '0%';

  const savings = Math.max(0, expected - plan.priceCents);
  const pct = Math.round((savings / expected) * 100);
  return `${pct}%`;
}

export function enrichPlan(plans: RawPlan[], plan: RawPlan): PublicPlan {
  const price = centsToNumber(plan.priceCents);
  const pricePerMonth = plan.months > 0 ? price / plan.months : price;
  const discountLabel = calcSavingsLabel(plans, plan);

  return {
    ...plan,
    price,
    pricePerMonth,
    discountLabel,
  };
}

export function enrichPlans(plans: RawPlan[]): PublicPlan[] {
  return plans.map((p) => enrichPlan(plans, p));
}

export function defaultDescription(plan: PublicPlan): string {
  if (plan.months <= 1) {
    return plan.description || `Mensal ${formatBRL(plan.priceCents)} — ideal para começar`;
  }
  if (plan.discountLabel === '0%') {
    return plan.description || `${plan.months} meses — ${formatBRL(plan.priceCents)}`;
  }
  return plan.description || `Economize ${plan.discountLabel}`;
}

export function buildCheckoutPath(planId: string): string {
  const id = String(planId || '').trim();
  return `/checkout?plano=${encodeURIComponent(id || 'mensal')}`;
}

export function validatePlans(plans: RawPlan[], routing?: PaymentRouting): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const needsCakto = routing?.pix === 'cakto' || routing?.card === 'cakto';

  plans.forEach((plan, index) => {
    const label = plan.title || `Plano ${index + 1}`;

    if (!plan.id.trim()) errors.push(`${label}: ID obrigatório.`);
    if (ids.has(plan.id)) errors.push(`${label}: ID duplicado "${plan.id}".`);
    ids.add(plan.id);

    if (!Number.isFinite(plan.months) || plan.months <= 0) {
      errors.push(`${label}: meses inválidos.`);
    }
    if (!Number.isFinite(plan.priceCents) || plan.priceCents <= 0) {
      errors.push(`${label}: preço deve ser maior que zero.`);
    }
    if (!plan.checkoutPath.trim().startsWith('/')) {
      errors.push(`${label}: URL de checkout deve começar com /.`);
    }
    if (plan.caktoUrl.trim() && !plan.caktoUrl.trim().startsWith('https://')) {
      errors.push(`${label}: link Cakto deve começar com https://`);
    }
    if (needsCakto && !plan.caktoUrl.trim()) {
      errors.push(`${label}: URL Cakto obrigatória com roteamento para Cakto.`);
    }
  });

  return errors;
}

export const DEFAULT_PAYMENT_ROUTING: PaymentRouting = {
  pix: 'checkout',
  card: 'cakto',
};

export function normalizePaymentRouting(raw: unknown): PaymentRouting {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<PaymentRouting>) : {};
  return {
    pix: obj.pix === 'cakto' ? 'cakto' : 'checkout',
    card: obj.card === 'checkout' ? 'checkout' : 'cakto',
  };
}
