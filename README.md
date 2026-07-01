# hls-tema-iptv-player

Template Hub Local Sites — landing de assinatura digital com planos, teste grátis, checkout e admin embarcado.

## Compatibilidade Hub

- Astro + `@astrojs/vercel` (`output: server`)
- `/admin` com persistência GitHub + `DEPLOY_HOOK_URL`
- Variáveis padrão do wizard (sem exigir extras)
- Categoria sugerida: `landing-pages`
- Repo: `hls-tema-iptv-player`

## Desenvolvimento local

```bash
npm install
cp .env.example .env
npm run dev
```

## Gestão de planos

Edite em **`/admin/planos`** — salva em `src/data/planos.json` (`priceCents` em centavos). O desconto % é calculado automaticamente com base no plano mensal da mesma quantidade de conexões.

Validações ao salvar: preço > 0, ID único, checkout com `/`, Cakto com `https://` quando preenchido.

## Integrações (n8n)

Edite em **`/admin/integracoes`** — webhooks, **roteamento Pix/Cartão** (checkout interno ou Cakto) e canais de suporte.

Opcionalmente sobrescreva via Vercel: `TRIAL_WEBHOOK_URL`, `CONTACT_WEBHOOK_URL`, `PIX_WEBHOOK_URL`.

## Publicar no hub

```powershell
.\scripts\hub-publish.ps1 -Path ".\iptv-player-main\iptv-player-main"
```

## Páginas públicas

| Rota | Função |
|------|--------|
| `/` | Landing |
| `/planos` | Tabela de planos |
| `/teste-gratis` | Formulário teste |
| `/checkout` | Pix / cartão (Cakto) |
| `/download` | Guia instalação |
| `/contato` | Contato (CMS existente) |
