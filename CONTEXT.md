# CONTEXT.md — YGO HyperGeo Studio

Documento de contexto técnico e de produto para iniciar novas conversas com alinhamento imediato sobre arquitetura, regras de negócio, decisões de design e invariantes do projeto.

---

## 1. Visão Geral

- **Projeto:** YGO HyperGeo Studio
- **Diretório:** `C:\Users\luand\Documents\Codigos\ygo-hypergeo`
- **Objetivo:** Plataforma web SPA (100% client-side, sem backend) que unifica montagem de decks de Yu-Gi-Oh! (inspirada em EDOPro e Dueling Book, integrada à YGOPRODeck API v7 e YDKE/`.ydk`) com análise hipergeométrica multi-tag exata, análise comparativa A vs B (Risco × Recompensa + Diff), curva de consistência e simulador de Mão Teste.
- **Idioma da interface:** Bilíngue (`PT-BR` / `EN`) com seletor persistido na `TopBar`.

---

## 2. Stack & Comandos

- **Runtime:** Node.js `>= 20` + npm
- **Frontend:** React 19 + TypeScript (`strict: true`) + Vite 6 + Tailwind CSS v4 (`@tailwindcss/vite`)
- **Estado & Persistência:** Zustand + Dexie.js (IndexedDB `YgoHyperGeoStudioDB`, tabelas `cards`, `imageBlobs`, `decks`)
- **Gráficos & Ícones:** Recharts + Lucide React
- **Testes:** Vitest (20 testes unitários cobrindo hipergeométrica, DP multi-tag, impacto/polaridade/turno, validação de banlist, YDKE/`.ydk` e links compartilháveis)

```powershell
cd C:\Users\luand\Documents\Codigos\ygo-hypergeo
npm run dev      # Servidor local em http://localhost:5173
npm test         # Suíte Vitest (16 testes)
npm run build    # tsc --noEmit && vite build
```

---

## 3. Mapa de Arquitetura

| Camada | Arquivos Principais | Responsabilidade |
| --- | --- | --- |
| **Domínio** | `src/types/ygo.ts` | Tipos (`DeckList`, `Category`, `CategoryPolarity`, `TurnScope`, `CombinedScenario`, `EdoProSearchFilters`) e helpers (`deckToCardEntries`, `normalizeDeckList`, `getCategoryPolarity`, `getCardCategoryScope`). |
| **Motor Matemático** | `src/engine/combinatorics.ts`, `hypergeometric.ts`, `impactAnalysis.ts`, `ydke.ts`, `shareLink.ts`, `banlistValidation.ts`, `simulator.ts` | Coeficientes binomiais (`BigInt`/float), hipergeométrica simples, DP exata multi-tag por bitmask (fallback Monte Carlo 100k se >6 categorias), análise de impacto A→B + diluição + retorno marginal, codec `ydke://`/`.ydk`, link compartilhável comprimido (`#share=...`), validador de banlist e simulador de mão. |
| **Serviços** | `src/services/db.ts`, `ygoprodeck.ts`, `sampleDecks.ts` | Schema Dexie, cliente YGOPRODeck v7 com rate-limiter e filtros estilo EDOPro, decks exemplo (`Mathmech Ignister` e `Mathmech Firewall`). |
| **Estado Global** | `src/store/useDeckStore.ts` | Store Zustand sincronizado com IndexedDB: CRUD de decks, comparação A vs B, `turnOrder` (`first`/`second`), `handSize`, categorias multi-tag + escopo de turno, cenários combinados, Drag & Drop por slot e pilha Undo/Redo (`past`/`future`). |
| **UI — Layout & Modais** | `src/components/layout/TopBar.tsx`, `DeckManagerPopover.tsx`, `src/components/modals/YdkeModal.tsx`, `CategoryManagerModal.tsx` | TopBar em 1 linha fixa (48px), popover "Meus Decks" (trocar, criar, renomear inline, duplicar, excluir), modal YDKE/`.ydk` com pré-validação, modal de gerenciamento de categorias (nome, cor, alvo `k≥`, polaridade). |
| **UI — Deck Builder** | `src/components/builder/DeckBuilderView.tsx`, `DeckGrid.tsx`, `CardInspector.tsx`, `CardSearchPanel.tsx`, `LinkMarkerPicker.tsx` | Layout 3 colunas: Inspetor (metadados EDOPro + chips multi-tag com ciclo `1º/2º → Só 1º → Só 2º`), Grade Main/Extra/Side com Modo Pincel e Drag & Drop, Busca live com filtros EDOPro e seletor 3×3 de Link Markers. |
| **UI — Análise & Mão Teste** | `src/components/analytics/AnalyticsView.tsx`, `CategorySidebar.tsx`, `ImpactVerdictPanel.tsx`, `CategoryDetailChart.tsx`, `MarginalReturnChart.tsx`, `CombinedScenariosPanel.tsx`, `src/components/testhand/TestHandView.tsx` | Comparação contextual A vs B com Diff e veredito Risco × Recompensa, sliders *What-If*, distribuição e curva de consistência/risco de bricks em Recharts, cenários `E`/`OU` exatos e simulador de Mão Teste. |

---

## 4. Invariantes & Regras de Domínio (Não Quebrar)

1. **Ordem exata de slots 1:1 (sem agrupamento automático):**
   - `deck.main`, `deck.extra` e `deck.side` são `number[]` (1 posição = 1 cópia). Jogadores empilham cópias em colunas verticais; importar/exportar YDKE e arrastar cartas no Drag & Drop deve preservar a ordem individual dos slots.
   - Tags e escopos de turno ficam desacoplados por `cardId` (`cardCategories[cardId]` e `cardCategoryScopes["cardId:catId"]`), evitando tagueamento repetitivo por cópia.
2. **Layout do Deck Builder (adaptativo estilo Dueling Book):**
   - Em desktop (`>= 1024px`), `DeckGrid` mede a área útil via `ResizeObserver` e escala proporcionalmente a largura das grades por altura + largura, garantindo que **Main Deck** (10 colunas, 4–6 linhas), **Extra Deck** (15 colunas, 1 linha) e **Side Deck** (15 colunas, 1 linha) caibam juntos na viewport sem scroll vertical; em `< 1024px`, alterna para abas (`Deck` / `Buscar` / `Inspetor`).
   - Monstros de Extra Deck (`Fusion`, `Synchro`, `Xyz`, `Link`) são encaminhados automaticamente para o Extra Deck (tanto ao adicionar quanto ao importar YDKE ou arrastar do Side).
3. **Escopo de Turno por Tag (`TurnScope`):**
   - Cada tag ativa numa carta suporta `'both'` (`1º/2º`), `'first'` (`Só 1º`) e `'second'` (`Só 2º`).
   - Alternar `1º (5c)` ↔ `2º (6c)` atualiza `turnOrder` + `handSize` e recalcula instantaneamente Análise, Comparação A vs B, Curva de Consistência, Mãos Combinadas e Mão Teste.
4. **Semântica de Cores & Calibração Matemática:**
   - **Verde Esmeralda (`#10B981`) sempre marca a zona alvo:**
     - Categorias desejáveis (`positive`): `Abaixo do Ideal` (Índigo `#6366F1`, $\Delta P \ge 3.5\%/\text{c}$) → `Ideal` (Verde `#10B981`, $1.75\% \le \Delta P < 3.5\%/\text{c}$, cai em **12–15 cópias** em 40c) → `Redundância` (Rose `#F43F5E`, $\Delta P < 1.75\%/\text{c}$, **16+c** em 40c). Linha de excesso (`≥ k+1`) em cinza-claro tracejado (`#CBD5E1`).
     - Bricks (`negative`): curva invertida descendo até `0` cópias — `Seguro` (Verde, $\le 25\%$, 0–2 bricks em 40c), `Atenção` (Âmbar, $25\%–40\%$, 3 bricks), `Alto Risco` (Rose, $> 40\%$, 4+ bricks).
   - Polaridade inverte automaticamente o sinal de deltas para Bricks e para a métrica `0 (Brick)`. Limiar de ruído: $|\Delta| < 1.0\%$ = Neutro.
5. **YGOPRODeck API v7 & CORS:**
   - Rate limit oficial: 20 req/s (throttle client-side em ~8 req/s + debounce de 320ms na busca).
   - **Não** usar `fetch()` em `images.ygoprodeck.com` (o domínio não envia `Access-Control-Allow-Origin`). Renderizar `image_url_small` direto via `<img src>` aproveitando cache HTTP do navegador.
6. **Diretrizes de UI/UX (Heurísticas de Nielsen + Visual Slim):**
   - Manter a TopBar enxuta em 1 linha; controles de comparação e mão inicial ficam contextualmente na aba **Análise** (e mão inicial na **Mão Teste**).
   - Todos os gráficos Recharts devem usar **Tooltips React customizados de alto contraste** (`bg-[#0F172A]/95 border-slate-600 text-white`) — nunca o tooltip padrão do Recharts.
   - Evitar rótulos verbosos/compostos na UI (ex.: usar `Ideal`, `Redundância`, `Riscos`, `Impacto`, `Mãos Combinadas`, `Aumentar o deck (+N)`).
   - Atalhos ativos: `/` foca busca, `Shift + Clique direito` (ou `Shift + +`) adiciona ao Side Deck, `Clique direito` no deck remove 1 cópia, `Ctrl+Z` / `Ctrl+Y` Undo/Redo, `Esc` fecha modais e desativa Pincel.

---

## 5. Convenções de Git & Documentação

- Commits graduais seguindo **Conventional Commits** (`feat(...)`, `fix(...)`, `style(...)`, `docs`, `chore`).
- `README.md` documenta apenas o **estado atual** (sem histórico/changelog, sem árvore de arquivos e sem versões de sub-pacotes), com mídia real versionada em `docs/media/` (`demo.gif` + 4 PNGs em grade 2×2).
- Sempre rodar `npm test` e `npm run build` após alterações.
