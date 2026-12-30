# CONTEXT.md — YGO HyperGeo Studio

Documento de contexto técnico e de produto para iniciar novas conversas com alinhamento imediato sobre arquitetura, regras de negócio, decisões de design e invariantes do projeto.

---

## 1. Visão Geral

- **Projeto:** YGO HyperGeo Studio
- **Diretório:** `C:\Users\luand\Documents\Codigos\ygo-hypergeo`
- **URL de Produção Oficial:** `https://ygo-hypergeo.vercel.app/` (Vercel)
- **Objetivo:** Plataforma web SPA (100% client-side, sem backend, com suporte offline via PWA Service Worker) que unifica montagem de decks de Yu-Gi-Oh! (inspirada em EDOPro e Dueling Book, integrada à YGOPRODeck API v7 e YDKE/`.ydk`) com análise hipergeométrica multi-tag exata, risco de duplicatas HOPT, comparação A vs B (Risco × Recompensa + Diff), planos de Side Deck + Matriz de Matchups, curva de consistência e simulador de Mão Teste.
- **Idioma da interface:** Bilíngue (`PT-BR` / `EN`) com seletor persistido na `TopBar`.
- **Sistema Visual:** **Obsidian Tactical Studio** (Dark Mode exclusivo com escala neutra em 5 camadas em `src/index.css`: `#09090B`, `#0D0E12`, `#121318`, `#181A21`, `#0A0B0E`).

---

## 2. Stack & Comandos

- **Runtime:** Node.js `>= 20` + npm
- **Frontend:** React 19 + TypeScript (`strict: true`) + Vite 6 + Tailwind CSS v4 (`@tailwindcss/vite`)
- **Estado & Persistência:** Zustand + Dexie.js (IndexedDB `YgoHyperGeoStudioDB`, tabelas `cards`, `decks`)
- **Gráficos & Ícones:** Recharts + Lucide React
- **PWA / Deploy:** `public/sw.js` (registrado apenas em `import.meta.env.PROD`), `vercel.json` (headers de segurança, CSP, cache e SPA rewrite — hospedagem oficial Vercel)
- **Testes:** Vitest (**30 testes unitários** em 8 arquivos cobrindo hipergeométrica, DP multi-tag, HOPT, impacto/polaridade/turno, auto-tag de staples, validação de banlist, modelo de deck/Side Plan/mão teste, YDKE/`.ydk` e limites de segurança em links compartilháveis)

```powershell
cd C:\Users\luand\Documents\Codigos\ygo-hypergeo
npm run dev      # Servidor local em http://localhost:5173
npm test         # Suíte Vitest (30 testes)
npm run build    # tsc --noEmit && vite build
```

---

## 3. Mapa de Arquitetura

| Camada | Arquivos Principais | Responsabilidade |
| --- | --- | --- |
| **Domínio** | `src/types/ygo.ts` | Tipos (`DeckList`, `Category`, `CategoryPolarity`, `TurnScope`, `CombinedScenario`, `SidePlan`, `EdoProSearchFilters`) e helpers (`deckToCardEntries`, `normalizeDeckList`, `getCategoryPolarity`, `getCardCategoryScope`, `applySidePlanToDeck`). |
| **Motor Matemático** | `src/engine/combinatorics.ts`, `hypergeometric.ts`, `deckMetrics.ts`, `impactAnalysis.ts`, `hoptAnalysis.ts`, `stapleTagger.ts`, `summaryCardExport.ts`, `ydke.ts`, `shareLink.ts`, `banlistValidation.ts`, `simulator.ts` | Coeficientes binomiais (`BigInt`/float), hipergeométrica simples, métricas de deck/What-If (`deckMetrics`), DP exata multi-tag por bitmask (`E`/`OU`/`NÃO`, fallback Monte Carlo 100k se >6 categorias), DP exata de duplicatas HOPT com regex PSCT, análise de impacto A→B + diluição + retorno marginal, auto-tag de staples com escopo 1º/2º, exportador de card PNG via Canvas, codec `ydke://`/`.ydk`, link compartilhável comprimido (`#share=...`) com proteção contra decompression bomb, validador de banlist e simulador de mão teste. |
| **Serviços** | `src/services/db.ts`, `ygoprodeck.ts`, `sampleDecks.ts` | Schema Dexie, cliente YGOPRODeck v7 com rate-limiter e filtros estilo EDOPro, decks exemplo (`Mathmech Ignister` e `Mathmech Firewall`). |
| **Estado Global** | `src/store/useDeckStore.ts` | Store Zustand sincronizado com IndexedDB: CRUD de decks, comparação A vs B, `turnOrder` (`first`/`second`), `handSize`, categorias multi-tag + escopo de turno, overrides HOPT, planos de Side Deck (com validação 1:1), cenários combinados editáveis, Drag & Drop por slot, toasts agrupáveis (`groupKey`) e pilha Undo/Redo (`past`/`future`). |
| **UI — Layout, Shared & Modais** | `src/components/layout/TopBar.tsx`, `DeckManagerPopover.tsx`, `src/components/shared/HelpTooltipButton.tsx`, `ToastContainer.tsx`, `BrandLogo.tsx`, `src/components/modals/YdkeModal.tsx`, `CategoryManagerModal.tsx`, `SidePlanModal.tsx` | TopBar 1 linha fixa (48px), Bottom Nav no mobile, popovers de ajuda unificados (clique/toque sem `title` nativo), toasts posicionados acima da Bottom Nav, modal YDKE/Link compartilhável, gerenciamento de categorias e modal de Planos de Side Deck estilo Neuron (seleção exata por slot, barra sticky e regra 1:1). |
| **UI — Deck Builder** | `src/components/builder/DeckBuilderView.tsx`, `DeckGrid.tsx`, `CardInspector.tsx`, `CardSearchPanel.tsx`, `LinkMarkerPicker.tsx` | Layout 3 colunas (desktop) / abas `Deck` + `Buscar` + modal de carta (mobile): Inspetor com chips multi-tag (Main e Side), ciclo `1º/2º → Só 1º → Só 2º` e linha dedicada de toggle HOPT; Grade Main/Extra/Side com Modo Pincel, Drag & Drop (mouse) e *long-press* (~280ms) + arrastar tátil (mobile); Busca live com filtros EDOPro e badges inline de cópias no deck. |
| **UI — Análise & Testar Mão** | `src/components/analytics/AnalyticsView.tsx`, `CategorySidebar.tsx`, `ImpactVerdictPanel.tsx`, `CategoryDetailChart.tsx`, `MarginalReturnChart.tsx`, `CombinedScenariosPanel.tsx`, `HoptDuplicatesPanel.tsx`, `MatchupMatrixPanel.tsx`, `src/components/testhand/TestHandView.tsx` | Comparação contextual A vs B com Diff e veredito Risco × Recompensa, sliders *What-If* com tamanho de deck dinâmico (teto de 60 cartas), curva de consistência/risco de bricks em Recharts, cenários editáveis sem duplicatas (`Starter & 2 HT`, `Starter sem Brick`, `Full Combo`), painel HOPT com switch 1-clique por carta, Matriz de Matchups e Testar Mão (5/6 cartas em linha única mesmo no mobile). |

---

## 4. Invariantes & Regras de Domínio (Não Quebrar)

1. **Ordem exata de slots 1:1 (sem agrupamento automático):**
   - `deck.main`, `deck.extra` e `deck.side` são `number[]` (1 posição = 1 cópia). Importar/exportar YDKE e reorganizar cartas (mouse ou *long-press* mobile) deve preservar a ordem individual dos slots.
   - Tags, escopos de turno e overrides HOPT ficam desacoplados por `cardId` (`cardCategories[cardId]`, `cardCategoryScopes["cardId:catId"]`, `cardHoptOverrides[cardId]`).
2. **Layout do Deck Builder (adaptativo estilo Dueling Book):**
   - Em desktop (`>= 1024px`), `DeckGrid` mede a área útil via `ResizeObserver` (`chromeHeight = 44`) e escala proporcionalmente **Main** (10 cols), **Extra** (15 cols) e **Side** (15 cols) sem scroll vertical; passar o mouse faz preview no `CardInspector` lateral e **clicar fixa (*pin*) a carta** (`pinnedCardId`) para atravessar o grid e editar tags/`1º/2º`/HOPT sem perder a seleção (clicar novamente, botão `×` ou `Esc` solta o pin). Em `< 1024px`, alterna entre abas `Deck` e `Buscar`, abrindo o `CardInspector` em modal ao tocar em uma carta (com o pincel desligado).
   - Monstros de Extra Deck (`Fusion`, `Synchro`, `Xyz`, `Link`) são encaminhados automaticamente para o Extra Deck.
3. **Escopo de Turno por Tag (`TurnScope`) e Planos de Side 1:1:**
   - Cada tag ativa numa carta suporta `'both'` (`1º/2º`), `'first'` (`Só 1º`) e `'second'` (`Só 2º`), aplicável tanto ao Main quanto ao Side Deck.
   - Planos de Side Deck exigem equilíbrio 1:1 (`outIds.length > 0 && outIds.length === inIds.length`) para serem ativados ou analisados; o modal rastreia índices exatos clicados (`outSlotSet` / `inSlotSet`).
4. **What-If Dinâmico (teto de 60 cartas):**
   - Alterar a quantidade simulada de qualquer categoria no `CategorySidebar` recalcula automaticamente o tamanho efetivo do Main Deck (`getEffectiveDeckSize`, limitado a `60` cartas), propagando o novo `N` para probabilidades, Curva de Consistência e gráficos.
5. **Semântica de Cores & Calibração Matemática:**
   - **Verde Esmeralda (`#10B981`) sempre marca a zona alvo:**
     - Categorias desejáveis (`positive`): `Abaixo do Ideal` (Índigo `#6366F1`, $\Delta P \ge 3.5\%/\text{c}$) → `Ideal` (Verde `#10B981`, $1.75\% \le \Delta P < 3.5\%/\text{c}$, **12–15 cópias** em 40c) → `Redundância` (Rose `#F43F5E`, $\Delta P < 1.75\%/\text{c}$, **16+c**). Linha de excesso (`≥ k+1`) em cinza-claro tracejado (`#CBD5E1`).
     - Bricks (`negative`): curva invertida descendo até `0` cópias — `Seguro` (Verde, $\le 25\%$), `Atenção` (Âmbar, $25\%–40\%$), `Alto Risco` (Rose, $> 40\%$).
   - Polaridade inverte automaticamente o sinal de deltas para Bricks e para a métrica `0 (Brick)`. Limiar de ruído: $|\Delta| < 1.0\%$ = Neutro.
6. **YGOPRODeck API v7 & CORS:**
   - Rate limit oficial: 20 req/s (throttle client-side em ~8 req/s + debounce de 320ms na busca).
   - **Não** usar `fetch()` em `images.ygoprodeck.com`. Renderizar `image_url_small` direto via `<img src>` aproveitando cache HTTP do navegador.
7. **Diretrizes de UI/UX (Heurísticas de Nielsen + Visual Obsidian):**
   - TopBar enxuta em 1 linha (`48px`); controles contextuais nas respectivas abas; ajuda `(?)` via `HelpTooltipButton` (popover clicável estruturado, sem `title` nativo).
   - Todos os gráficos Recharts devem usar **Tooltips React customizados de alto contraste** (`bg-[#0B0C10]/95 border-white/15 text-white`).
   - Padronização de termos em PT: `Testar Mão`, `Indo 1º` / `Indo 2º` (sem sufixo `c`), `6 OUT · 6 IN` nos planos de Side.
   - Atalhos ativos: `/` foca busca, `Shift + Clique direito` (ou `Shift + +`) adiciona ao Side Deck, `Clique direito` no deck remove 1 cópia, `Ctrl+Z` / `Ctrl+Y` Undo/Redo, `Esc` fecha modais/popovers, solta o pin do `CardInspector` e desativa Pincel.

---

## 5. Convenções de Git & Documentação

- Commits graduais seguindo **Conventional Commits** (`feat(...)`, `fix(...)`, `style(...)`, `docs`, `chore`).
- `README.md` segue a skill `.agents/skills/readme-writer/SKILL.md`: documenta apenas o **estado atual** (sem histórico/changelog, sem árvore de arquivos e sem versões de sub-pacotes), com mídia real versionada em `docs/media/` (`demo.gif` + 4 PNGs em grade 2×2).
- Sempre rodar `npm test` e `npm run build` após alterações.
