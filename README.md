# YGO HyperGeo Studio

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)

## Sobre o Projeto

Plataforma web que unifica a montagem de decks de Yu-Gi-Oh! e a análise probabilística de consistência em um único fluxo. Elimina a necessidade de alternar entre simuladores de deck e calculadoras hipergeométricas externas ao conectar a decklist diretamente a métricas de abertura, cenários combinados e testes de mão inicial.

## Funcionalidades

- **Deck Builder integrado à base oficial:** busca em tempo real com filtros inspirados no EDOPro (Categoria, Subtipo contextual, Atributo, Raça, Nível/Rank/Link, Pendulum Scale, ATK/DEF, Banlist TCG/OCG/GOAT e seletor visual 3×3 de Link Markers).
- **Organização fiel ao simulador:** grade fixa de 10 cartas por linha no Main Deck, linhas únicas de 15 cartas para Extra e Side, reorganização de cópias individuais via Drag & Drop (inclusive entre Main/Extra ↔ Side) e atalhos rápidos (`/` para busca, `Shift + Clique direito` para enviar ao Side, `Ctrl+Z` / `Ctrl+Y` para desfazer/refazer).
- **Importação e exportação YDKE / `.ydk`:** compatível com EDOPro, Dueling Book, YGOPRODeck e YGO Omega, preservando a ordem exata das cartas.
- **Categorias dinâmicas multi-tag:** criação, edição inline, cores customizáveis e exclusão de categorias por deck, com **Modo Pincel** para marcar cartas em um clique e suporte a múltiplas categorias simultâneas por carta.
- **Análise hipergeométrica e cenários combinados:** cálculo de abertura por categoria (`≥ Alvo`, `≥ 1`, `= 1`, `≥ 2`, `0`), gráfico de distribuição de cópias, modo *What-If* reversível e construtor visual de mãos combinadas com lógica `E` / `OU` (ex.: `Starter ≥ 1 E Handtrap ≥ 1 E Brick = 0`).
- **Comparação A vs B com Diff:** comparação lado a lado entre dois decks (ou variações clonadas) com deltas percentuais, gráficos comparativos e resumo automático das cartas adicionadas e removidas.
- **Simulador de Mão Teste:** compra de mãos reais (5 ou 6 cartas), compra incremental (`+1`) e diagnóstico instantâneo de quais categorias e cenários combinados abriram.

## Arquitetura e Destaques Técnicos

### Stack Principal

- **React + TypeScript + Vite:** interface SPA tipada com build e HMR rápidos.
- **Tailwind CSS:** estilização utilitária em tema dark de alta densidade informacional.
- **Zustand:** gerenciamento de estado reativo dos decks, comparação e histórico de edição.
- **Dexie.js (IndexedDB):** persistência local de decks e cache de metadados de cartas sem dependência de backend.
- **Recharts:** renderização dos gráficos de distribuição de probabilidade.
- **Vitest:** suíte de testes unitários do motor matemático e dos codecs.

### Decisões de Engenharia

- **Cálculo multi-tag exato por Programação Dinâmica (Bitmask):** cartas que acumulam papéis (ex.: *Starter* e *Extender*) são agrupadas em classes de equivalência por máscara de bits e resolvidas com aritmética `BigInt`, garantindo probabilidade exata sem dupla contagem para expressões `E` / `OU`. Cenários extremos com mais de 6 categorias simultâneas acionam automaticamente um fallback determinístico de Monte Carlo (100.000 iterações).
- **Slots ordenados 1:1 com tags desacopladas por passcode:** Main, Extra e Side são armazenados como arrays planos de passcodes para preservar layouts verticais importados via YDKE e permitir Drag & Drop por cópia, enquanto o mapeamento de categorias por `cardId` evita tagueamento repetitivo por cópia.
- **Integração controlada com a YGOPRODeck API v7:** fila de *throttling* no cliente (abaixo do limite de 20 req/s), consultas em lote por passcode na importação de decks e cache local em IndexedDB para reduzir chamadas repetidas.
- **Prevenção de erros e controle de estado:** validação em tempo real de limites de cópias e banlist, encaminhamento automático de monstros de Extra Deck para a zona correta e pilha de Undo/Redo isolada por deck ativo.
- **Verificação matemática automatizada:** testes unitários validam a distribuição hipergeométrica simples contra valores de referência, confrontam a DP multi-tag contra enumeração por força bruta (`erro < 1e-12`) e testam round-trip completo de YDKE e `.ydk`.

## Como Executar

### Pré-requisitos

- **Node.js** `>= 20` e **npm**

### Instalação e Execução

```bash
git clone <url-do-repositorio>
cd ygo-hypergeo
npm install
npm run dev
```

A aplicação ficará disponível em `http://localhost:5173`.

### Scripts Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento local |
| `npm run build` | Executa a checagem de tipos TypeScript e gera o bundle de produção |
| `npm run preview` | Serve localmente o build de produção gerado em `dist/` |
| `npm test` | Executa a suíte de testes unitários com Vitest |
