# YGO HyperGeo Studio

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)

![Demo do YGO HyperGeo Studio](docs/media/demo.gif)

## Sobre o Projeto

Plataforma web que unifica a montagem de decks de Yu-Gi-Oh! e a análise probabilística de consistência em um único fluxo. Elimina a necessidade de alternar entre simuladores de deck e calculadoras hipergeométricas externas ao conectar a decklist diretamente a métricas de abertura, cenários combinados, análise de impacto entre versões e testes de mão inicial.

## Funcionalidades

- **Deck Builder integrado à base oficial:** busca em tempo real com filtros inspirados no EDOPro (Categoria, Subtipo contextual, Atributo, Raça, Nível/Rank/Link, Pendulum Scale, ATK/DEF, Banlist TCG/OCG/GOAT e seletor visual 3×3 de Link Markers).
- **Organização fiel ao simulador:** grade fixa de 10 cartas por linha no Main Deck, linhas únicas de 15 cartas para Extra e Side, reorganização de cópias individuais via Drag & Drop (inclusive entre Main/Extra ↔ Side) e atalhos rápidos (`/` para busca, `Shift + Clique direito` para enviar ao Side, `Ctrl+Z` / `Ctrl+Y` para desfazer/refazer).
- **Importação e exportação YDKE / `.ydk`:** compatível com EDOPro, Dueling Book, YGOPRODeck e YGO Omega, preservando a ordem exata das cartas.
- **Categorias dinâmicas multi-tag com escopo de turno:** criação, edição inline, cores, polaridade (`↑ Desejável`, `↓ Brick`, `• Neutro`) e exclusão de categorias por deck, **Modo Pincel** para marcação em 1 clique e restrição por turno (`1º/2º`, `Só 1º`, `Só 2º`) para cartas que mudam de papel conforme o dado (ex.: *Mulcharmy Fuwalos* como Handtrap no 2º turno e Brick no 1º).
- **Análise hipergeométrica e mãos combinadas:** abertura por categoria (`≥ Alvo`, `≥ 1`, `= 1`, `≥ 2`, `0`), gráfico de distribuição de cópias, modo *What-If* reversível e construtor visual de mãos combinadas com lógica `E` / `OU`.
- **Curva de Consistência & Risco de Bricks:** simula adicionar ou remover cópias (`Manter N fixo` ou `Aumentar o deck (+N)`) destacando zonas de *Abaixo do Ideal*, *Ideal* (12–15 cópias em 40c), *Redundância* e excesso de cópias (`≥ k+1`), com leitura invertida para Bricks (*Seguro*, *Atenção*, *Alto Risco*).
- **Comparação A vs B com análise de Impacto:** comparação lado a lado entre decks (ou variações clonadas) com Diff de cartas adicionadas/removidas, veredito de Risco × Recompensa por cor e alerta automático de diluição quando o tamanho do deck aumenta.
- **Simulador de Mão Teste:** compra de mãos reais (5 ou 6 cartas), compra incremental (`+1`) e diagnóstico instantâneo das categorias e cenários atingidos para o turno selecionado.

## Capturas de Tela

<table>
  <tr>
    <td width="50%">
      <img src="docs/media/deck-builder.png" alt="Deck Builder com filtros EDOPro e tags por turno" />
      <p align="center"><strong>Deck Builder & Tags por Turno (1º/2º)</strong></p>
    </td>
    <td width="50%">
      <img src="docs/media/comparacao-ab.png" alt="Comparação A vs B com Diff e análise de Impacto" />
      <p align="center"><strong>Comparação A vs B, Diff & Impacto</strong></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/media/curva-consistencia.png" alt="Distribuição, Curva de Consistência e Mãos Combinadas" />
      <p align="center"><strong>Curva de Consistência & Mãos Combinadas</strong></p>
    </td>
    <td width="50%">
      <img src="docs/media/mao-teste.png" alt="Simulador de Mão Teste com diagnóstico de cenários" />
      <p align="center"><strong>Simulador de Mão Teste & Diagnóstico</strong></p>
    </td>
  </tr>
</table>

## Arquitetura e Destaques Técnicos

### Stack Principal

- **React + TypeScript + Vite:** interface SPA tipada com build e HMR rápidos.
- **Tailwind CSS:** estilização utilitária em tema dark de alto contraste (WCAG AA).
- **Zustand:** gerenciamento de estado reativo dos decks, comparação, turno ativo e histórico de edição.
- **Dexie.js (IndexedDB):** persistência local de decks e cache de metadados de cartas sem dependência de backend.
- **Recharts:** gráficos de distribuição, curva de consistência e risco de excesso com tooltips customizados.
- **Vitest:** suíte de testes unitários do motor matemático, análise de impacto e codecs.

### Decisões de Engenharia

- **Cálculo multi-tag exato por Programação Dinâmica (Bitmask):** cartas com múltiplas tags são agrupadas em classes de equivalência por máscara de bits e resolvidas com aritmética `BigInt`, garantindo probabilidade exata sem dupla contagem para expressões `E` / `OU`. Cenários extremos (>6 categorias simultâneas) acionam fallback determinístico de Monte Carlo (100.000 iterações).
- **Motor de impacto semântico e retorno marginal:** combina polaridade da categoria, contexto de turno (`first` / `second`) e derivada discreta da hipergeométrica para classificar ganhos, perdas, diluição por aumento de deck e zona ideal escalável a qualquer tamanho de Main Deck.
- **Slots ordenados 1:1 com tags desacopladas por passcode:** Main, Extra e Side são armazenados como arrays planos de passcodes para preservar layouts verticais importados via YDKE e permitir Drag & Drop por cópia, enquanto o mapeamento de categorias e escopos de turno por `cardId` evita tagueamento repetitivo.
- **Integração controlada com a YGOPRODeck API v7:** fila de *throttling* no cliente (abaixo do limite de 20 req/s), consultas em lote por passcode na importação de decks e cache persistente em IndexedDB.
- **Verificação matemática automatizada:** suíte Vitest valida a hipergeométrica simples contra referências conhecidas, confronta a DP multi-tag contra força bruta (`erro < 1e-12`), testa escopo de turno, polaridade/diluição e round-trip completo de YDKE e `.ydk`.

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
