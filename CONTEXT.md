# CONTEXT.md — YGO HyperGeo Studio

Referência técnica concisa de arquitetura, invariantes de domínio, calibração matemática e convenções para revisão de código.

---

## 1. Visão Geral & Stack

- **Aplicação:** SPA 100% client-side (sem backend, suporte offline via Service Worker em `public/sw.js`).
- **Stack:** React 19 + TypeScript (`strict: true`) + Vite 6 + Tailwind CSS v4 (`@tailwindcss/vite`) + Zustand + Dexie.js (IndexedDB `YgoHyperGeoStudioDB`) + Recharts + Lucide React + Vitest.
- **Idioma:** Bilíngue (`PT-BR` / `EN`) via `src/i18n/translations.ts` e `locale` no store.
- **Sistema Visual:** *Obsidian Tactical Studio* (escala neutra em 5 camadas definida em `src/index.css`).

```bash
npm run dev       # Servidor local
npm run typecheck # tsc --noEmit
npm run lint      # ESLint
npm test          # Suíte Vitest
npm run build     # tsc --noEmit && vite build
```

---

## 2. Mapa de Arquitetura

| Camada | Módulos | Responsabilidade |
| --- | --- | --- |
| **Domínio** | `src/types/ygo.ts` | Tipos (`DeckList`, `Category`, `CategoryPolarity`, `TurnScope`, `CombinedScenario`, `SidePlan`, `EdoProSearchFilters`) e helpers de normalização/escopo. |
| **Motor Matemático** | `src/engine/combinatorics.ts`, `hypergeometric.ts`, `deckMetrics.ts`, `impactAnalysis.ts`, `hoptAnalysis.ts`, `stapleTagger.ts`, `ydke.ts`, `shareLink.ts`, `banlistValidation.ts`, `simulator.ts` | Hipergeométrica simples, DP exata multi-tag por bitmask (`BigInt`, fallback Monte Carlo se >6 categorias), DP exata de duplicatas HOPT via PSCT, retorno marginal e impacto A→B, auto-tag de staples, codecs `ydke://`/`.ydk` e `#share=` comprimido, validação de banlist e simulador de mãos. |
| **Serviços** | `src/services/db.ts`, `ygoprodeck.ts`, `sampleDecks.ts`, `src/engine/summaryCardExport.ts` | Persistência IndexedDB (Dexie), cliente YGOPRODeck v7 com throttle e allowlist de imagens, decks exemplo e exportação de resumo PNG. |
| **Estado Global** | `src/store/useDeckStore.ts` | Store Zustand sincronizado com IndexedDB: CRUD de decks, comparação A vs B, `turnOrder`, `handSize`, categorias + escopos de turno, overrides HOPT, planos de Side (validação 1:1), cenários combinados, Drag & Drop por slot, toasts e Undo/Redo. |
| **UI** | `src/components/{layout,shared,modals,builder,analytics,testhand}/` | TopBar 1 linha (`48px`) com `QuickGuideModal` sob demanda, Bottom Nav mobile, Deck Builder 3 colunas (desktop) / abas (mobile), Análise (Individual + Comparar A vs B + What-If dinâmico + HOPT + Matriz de Matchups) e Testar Mão. |

---

## 3. Invariantes & Regras de Domínio (Não Quebrar)

1. **Ordem exata de slots 1:1:**
   - `deck.main`, `deck.extra` e `deck.side` são `number[]` planos (1 índice = 1 cópia). Importar/exportar YDKE e reordenar (mouse ou *long-press* mobile) deve preservar a ordem individual dos slots.
   - Tags, escopos de turno e overrides HOPT ficam desacoplados por `cardId`.
   - Monstros de Extra Deck (`Fusion`, `Synchro`, `Xyz`, `Link`) sempre vão para `extra`.
2. **Layout adaptativo do Deck Builder:**
   - Desktop (`>= 1024px`): `DeckGrid` mede a área útil via `ResizeObserver` (`chromeHeight = 44`) para escalar Main (`10 cols`), Extra (`15 cols`) e Side (`15 cols`) sem scroll vertical.
   - Mobile (`< 1024px`): abas `Deck` / `Buscar`, modal de inspeção ao tocar na carta (com pincel desligado) e *long-press* (~280ms) + arrastar para reordenar.
3. **Escopo de Turno (`TurnScope`) e Planos de Side 1:1:**
   - Tags suportam `'both'`, `'first'` e `'second'` no Main e no Side.
   - Planos de Side exigem equilíbrio 1:1 (`outIds.length > 0 && outIds.length === inIds.length`) para ativação e análise; o modal rastreia índices exatos de slot (`outSlotSet` / `inSlotSet`).
4. **What-If Dinâmico (teto de 60 cartas):**
   - Alterar `whatIfCount` em qualquer categoria recalcula automaticamente o tamanho efetivo do Main Deck via `getEffectiveDeckSize` (limitado a `60` cartas) em todos os cálculos, gráficos e exportação PNG.
5. **Semântica de Cores & Calibração Matemática:**
   - **Curva de Consistência (`MarginalReturnChart`):**
     - Desejáveis (`positive` / `neutral`): leitura puramente descritiva na cor da própria categoria (barra `K*` atual com destaque `#F8FAFC`), exibindo `+1 cópia (K → K+1)`, `-1 cópia (K → K-1)` e linha tracejada de múltiplas (`≥ k+1`) em `#CBD5E1`, sem rótulos prescritivos de "Redundância".
     - Bricks (`negative`): mantém zonas de risco calibradas — `Seguro` (Verde `#10B981`, $\le 25\%$) → `Atenção` (Âmbar `#F59E0B`, $25\%–40\%$) → `Alto Risco` (Rose `#F43F5E`, $> 40\%$).
   - Polaridade inverte o sinal de deltas para Bricks e para a métrica `0 (Brick)`. Limiar de ruído: $|\Delta| < 1.0\%$ = Neutro.
6. **YGOPRODeck API v7 & Segurança:**
   - Rate limit oficial: 20 req/s (throttle client-side ~8 req/s + debounce 320ms).
   - Não usar `fetch()` em `images.ygoprodeck.com` (sem CORS); renderizar direto via `<img src>` validado por allowlist HTTPS.
   - Manter validação estrita em `#share=` (limites de tamanho, Base64URL, hex, IDs positivos) e zero uso de `dangerouslySetInnerHTML`/`eval`.
7. **Diretrizes de UI/UX:**
   - Todos os gráficos Recharts usam tooltips React customizados de alto contraste (`bg-[#0B0C10]/95 border-white/15 text-white`).
   - Ajuda `(?)` usa `HelpTooltipButton` (popover clicável estruturado, sem `title` nativo).
   - Atalhos ativos: `/` foca busca, `Shift + Clique direito` (ou `Shift + +`) adiciona ao Side, `Clique direito` no deck remove 1 cópia, `Ctrl+Z` / `Ctrl+Y` Undo/Redo, `Esc` fecha modais/popovers e desativa Pincel.

---

## 4. Convenções de Engenharia

- **Git:** Conventional Commits (`feat(...)`, `fix(...)`, `refactor(...)`, `style(...)`, `docs`, `chore`).
- **Qualidade:** rodar `npm run typecheck`, `npm run lint`, `npm test` e `npm run build` antes de commitar.
- **Estado:** usar seletores atômicos ou `useShallow` em componentes conectados ao `useDeckStore`, e renderizar modais sob demanda.
