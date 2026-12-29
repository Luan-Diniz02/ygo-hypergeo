# YGO HyperGeo Studio

[![Acessar Aplicação](https://img.shields.io/badge/Acessar%20Online-ygo--hypergeo.vercel.app-10B981?style=flat-square&logo=vercel&logoColor=white)](https://ygo-hypergeo.vercel.app/)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)

> **Demo ao vivo:** https://ygo-hypergeo.vercel.app/ · Espelho: https://ygo-hypergeo.luan-diniz.workers.dev/

![Demo do YGO HyperGeo Studio](docs/media/demo.gif)

## Sobre o Projeto

Plataforma web para jogadores competitivos de Yu-Gi-Oh! que unifica a montagem de decks e a análise probabilística de consistência em um único fluxo. Conecta a decklist diretamente a cálculos hipergeométricos exatos, comparação entre versões e simulação de mãos iniciais, eliminando a alternância entre simuladores e calculadoras externas.

## Funcionalidades

- **Deck Builder adaptativo integrado à base oficial:** busca em tempo real com filtros inspirados no EDOPro (Categoria, Subtipo contextual, Atributo, Raça, Nível/Rank/Link, Pendulum Scale, ATK/DEF, Banlist TCG/OCG/GOAT e seletor visual 3×3 de Link Markers).
- **Grade proporcional estilo simulador:** Main Deck em 10 colunas e Extra/Side em linhas únicas de 15 colunas que escalam automaticamente à altura e largura da tela, com reorganização por cópia via Drag & Drop, suporte responsivo por abas em telas menores e atalhos rápidos (`/` para busca, `Shift + Clique direito` para o Side, `Ctrl+Z` / `Ctrl+Y` para desfazer/refazer).
- **Validação de Banlist em tempo real:** verifica limites de tamanho (Main `40–60`, Extra/Side `≤ 15`) e cópias acumuladas entre Main, Extra e Side conforme a banlist ativa, destacando cartas irregulares e listando os alertas na barra do deck.
- **Compartilhamento completo por link, YDKE e `.ydk`:** gera URLs compartilháveis que preservam cartas, categorias, escopos de turno, cenários combinados e planos de Side, além de importar e exportar YDKE/`.ydk` compatíveis com EDOPro, Dueling Book, YGOPRODeck e YGO Omega.
- **Categorias multi-tag com escopo de turno:** criação, edição, cores, polaridade (`↑ Desejável`, `↓ Brick`, `• Neutro`), **Modo Pincel** em 1 clique e restrição por turno (`1º/2º`, `Só 1º`, `Só 2º`) para cartas cujo papel muda conforme a ordem do dado.
- **Análise hipergeométrica, Curva de Consistência e Mãos Combinadas:** abertura por categoria (`≥ Alvo`, `≥ 1`, `= 1`, `≥ 2`, `0`), modo *What-If*, cenários `E`/`OU` exatos e simulação de ganho marginal (`Abaixo do Ideal`, `Ideal`, `Redundância`) com leitura invertida para Bricks (`Seguro`, `Atenção`, `Alto Risco`).
- **Comparação A vs B e Planos de Side Deck:** comparação lado a lado com Diff de cartas, veredito de Risco × Recompensa e alerta de diluição, além de **Planos de Side** (Side Out ↔ Side In) por matchup aplicados virtualmente sem duplicar o deck.
- **Testar Mão e interface bilíngue (`PT` / `EN`):** compra de mãos reais (5 ou 6 cartas, Pré-Side ou Pós-Side), compra incremental (`+1`), diagnóstico instantâneo de cenários e alternância de idioma na barra superior.

## Capturas de Tela

<table>
  <tr>
    <td width="50%">
      <img src="docs/media/deck-builder.png" alt="Deck Builder com filtros EDOPro e tags por turno" />
      <p align="center"><strong>Deck Builder &amp; Tags por Turno (1º/2º)</strong></p>
    </td>
    <td width="50%">
      <img src="docs/media/comparacao-ab.png" alt="Comparação A vs B com Diff e análise de Impacto" />
      <p align="center"><strong>Comparação A vs B, Diff &amp; Impacto</strong></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/media/curva-consistencia.png" alt="Distribuição, Curva de Consistência e Mãos Combinadas" />
      <p align="center"><strong>Curva de Consistência &amp; Mãos Combinadas</strong></p>
    </td>
    <td width="50%">
      <img src="docs/media/mao-teste.png" alt="Testar Mão com diagnóstico de cenários" />
      <p align="center"><strong>Testar Mão &amp; Diagnóstico</strong></p>
    </td>
  </tr>
</table>

## Arquitetura e Destaques Técnicos

### Stack Principal

- **React + TypeScript + Vite:** SPA estática tipada com *code-splitting* por aba e chunks dedicados de dependências.
- **Tailwind CSS:** estilização utilitária em tema dark de alto contraste.
- **Zustand + Dexie.js (IndexedDB):** estado reativo e persistência local de decks e cache de cartas sem backend.
- **Recharts:** gráficos interativos de distribuição, consistência e risco com tooltips customizados.
- **Vitest:** suíte automatizada de testes unitários para o motor matemático, validação e codecs.

### Decisões de Engenharia

- **Cálculo multi-tag exato por Programação Dinâmica (Bitmask):** cartas com múltiplas tags são agrupadas por máscara de bits e resolvidas com aritmética `BigInt`, garantindo probabilidade exata sem dupla contagem para expressões `E`/`OU` (com fallback Monte Carlo de 100.000 iterações acima de 6 categorias simultâneas).
- **Motor de impacto semântico e retorno marginal:** combina polaridade, contexto de turno (`first`/`second`) e derivada discreta da hipergeométrica para classificar ganhos, perdas, diluição e faixa ideal escalável a qualquer tamanho de Main Deck.
- **Slots ordenados 1:1 com tags desacopladas por passcode:** Main, Extra e Side são armazenados como arrays planos para preservar layouts verticais e Drag & Drop individual, enquanto categorias e escopos de turno ficam indexados por `cardId`.
- **Links compartilháveis comprimidos no cliente:** serializa YDKE + metadados de tags, escopos de turno e cenários com `CompressionStream('deflate-raw')` em hash de URL (`#share=...`), com fallback Base64URL sem servidor.
- **Integração controlada com a YGOPRODeck API v7:** fila de *throttling* no cliente (abaixo de 20 req/s), consultas em lote por passcode, cache persistente em IndexedDB e *Error Boundary* global para resiliência.
- **Verificação automatizada:** suíte Vitest (20 testes) valida a hipergeométrica simples, confronta a DP multi-tag contra força bruta (`erro < 1e-12`), testa validação de banlist, escopo de turno, polaridade/diluição e round-trip completo de YDKE, `.ydk` e links compartilháveis.

## Como Executar

### Pré-requisitos

- **Node.js** `>= 20` e **npm**

### Instalação e Execução

```bash
git clone https://github.com/Luan-Diniz02/ygo-hypergeo.git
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
