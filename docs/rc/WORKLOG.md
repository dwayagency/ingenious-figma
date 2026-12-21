# Registro di lavoro: funzionale end-to-end + audit indipendente + release candidate

Branch: `mc-release-candidate` (da `mc-completamento-tema`). Isolato: nessun push su `template-shopify-mistercucina`, il MAIN resta invariato.
Ambiente di prova: tema di anteprima 201294348670. Lo store di sviluppo è condiviso tra i temi (prodotti, sconti, menu, pagine…): solo letture o dry-run.

## Attività
- [x] W1 Inventario store completo (API, paginazione) → 07
- [x] W2 Qualità catalogo → 08
- [x] W3 Modello dati metafield → 09
- [x] W4 Servizi + Garanzia+ (chiave univoca di associazione, scenari) → 10
- [x] W5 Promozioni (CUCINA30, marquee, offerte, newsletter) → 11
- [x] W6 Feedaty / recensioni demo → 12
- [x] W7 Checkout e spedizioni (fino all'ultimo passo verificabile) → 13
- [x] W8 Contratto middleware + fixture + test di contratto → 14
- [x] W9 Tracking → 15
- [x] W10 Requisiti cliente → 16; test funzionali → 17
- [x] W11 Audit indipendente, bug register, code review → 18–20
- [x] W12 Performance, SEO, accessibilità → 21–23
- [x] W13 Suite E2E Playwright → 24; regressione visiva → 25
- [x] W14 Deploy / sync simulato, rollback, go-live → 26–28
- [x] W15 Release candidate ZIP → 29; stato finale → 30; master + manuale cliente

## Note di esecuzione (2026-12-21)
- 17:15–17:43 e di nuovo dalle ~17:50: lo store risponde HTTP 429 + challenge Cloudflare. La causa è il traffico di audit (Lighthouse e crawl dei link in parallelo).
  La suite E2E ora distanzia le richieste e fa backoff anche al login. Le esecuzioni interrotte dal 429 non contano come fallimenti del tema.
- Correzioni dall'audit caricate sul tema di anteprima: commit `15bc353`.
- ZIP riproducibile: `scripts/build-release-zip.sh` (due build, stesso sha256).
- 21:35: E2E storefront 18/18 e servizi 13/13 (più esecuzioni, separate dai blocchi 429). Checkout F1 bloccato dal rate limit in 6 tentativi (24 §3).
- 21:50: regressione visiva ridotta (home, /collections × 1440/390): header identico, differenze attese (25).
- Tema RC finale: `5abdc85`. ZIP `dist/mistercucina-hyper-1.5.0-rc-5abdc85.zip`, sha256 `141c784e…8d06`.
