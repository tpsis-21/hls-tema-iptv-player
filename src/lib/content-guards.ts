const PROHIBITED_TERMS = [
  'qualidade',
  'hd',
  'full hd',
  '4k',
  'anti-travamento',
  '6 horas',
  '6h',
  '24/7',
  '24 horas',
  'iptv',
  'streaming',
];

export function findProhibitedTerms(text: string): string[] {
  const normalized = text.toLowerCase();
  const hits = PROHIBITED_TERMS.filter((term) => normalized.includes(term));
  return Array.from(new Set(hits));
}

export function assertNoProhibitedTerms(text: string, context = 'conteúdo'): void {
  const hits = findProhibitedTerms(text);
  if (hits.length === 0) return;
  throw new Error(`${context} contém termos não permitidos: ${hits.join(', ')}`);
}
