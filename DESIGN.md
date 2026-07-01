# DESIGN — Player (tema escuro verde)

**North star:** landing de assinatura digital — moderna, escura, confiável. Foco em conversão (teste grátis, planos, checkout).

## Tokens (preset `player`)
Fonte de verdade: `src/data/themes/player.json` → injetado como CSS var por `ThemeStyle.astro` → consumido pelos tokens semânticos do Tailwind (`tailwind.config.mjs`).

| Token | Hex | Papel |
|---|---|---|
| primary | #4b972b | verde marca (headings, links, CTAs) |
| accent | #4b972b | destaques e botões |
| secondary | #a1d78a | verde claro (hovers, ícones) |
| ink | #f5f5f5 | texto primário (fundo escuro) |
| ink-muted | #a8c4b8 | texto secundário |
| soft | #0a3d32 | fundo de seção alternada |
| bg / surface | #02251e / #033028 | fundo / cards |
| border | #1a4d3e | bordas hairline |
| accent-ink | #ffffff | texto sobre botão verde |

**Tipografia:** Poppins (300–800) em tudo (display + body).
**Forma:** cards `rounded-2xl`, botões `rounded-full`, whitespace generoso (`section` = py 16/24).

## Regras
- Nenhum hex hardcoded em componente — só classes de token (`bg-soft`, `text-accent`, `card`, `btn-accent`).
- Trocar visual = alterar `preset` em `src/data/theme.json` ou overrides no admin.
- Touch targets ≥ 44px, `prefers-reduced-motion` respeitado (global.css), `lang="pt-BR"`.
- Evitar termos proibidos em copy pública (ver `src/lib/content-guards.ts`).

## Páginas principais
| Rota | Função |
|------|--------|
| `/` | Landing com blocos CMS |
| `/planos` | Tabela de planos |
| `/teste-gratis` | Formulário teste |
| `/checkout` | Pix / cartão |
| `/download` | Guia instalação |
| `/contato` | Contato |

## Componentes utilitários (global.css)
`.container-x` `.section` `.eyebrow` `.btn-accent` `.btn-primary` `.btn-ghost` `.card` `.ic`
