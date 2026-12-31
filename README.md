# YGO HyperGeo Studio

[![Acessar Aplicação](https://img.shields.io/badge/Acessar%20Online-ygo--hypergeo.vercel.app-10B981?style=flat-square&logo=vercel&logoColor=white)](https://ygo-hypergeo.vercel.app/)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
[![Licença MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=flat-square)](LICENSE)

> **Demo ao vivo:** https://ygo-hypergeo.vercel.app/

![Demo do YGO HyperGeo Studio](docs/media/demo.gif)

## Sobre o Projeto

Plataforma web para jogadores competitivos de Yu-Gi-Oh! que unifica a montagem de decks e a análise probabilística de consistência em um único fluxo. Conecta a decklist diretamente a cálculos hipergeométricos exatos, risco de duplicatas HOPT, comparação entre versões, planos de Side Deck e simulação de mãos iniciais, sem necessidade de conta ou servidor.

## Funcionalidades

- **Deck Builder adaptativo integrado à base oficial:** busca em tempo real com filtros inspirados no EDOPro (Categoria, Subtipo contextual, Atributo, Raça, Nível/Rank/Link, Pendulum Scale, ATK/DEF, Banlist TCG/OCG/GOAT e seletor visual 3×3 de Link Markers) e badges inline de cópias já presentes no deck.
- **Grade proporcional estilo simulador (desktop e mobile):** Main Deck em 10 colunas e Extra/Side em linhas únicas de 15 colunas escaláveis à viewport, reorganização por cópia via Drag & Drop (mouse) ou *long-press* + arrastar (toque no mobile), modal de inspeção rápida e atalhos (`/` para busca, `Shift + Clique direito` para o Side, `Ctrl+Z` / `Ctrl+Y` para desfazer/refazer).
- **Validação de Banlist em tempo real:** verifica limites de tamanho (Main `40–60`, Extra/Side `≤ 15`) e cópias acumuladas entre Main, Extra e Side conforme a banlist ativa, destacando irregularidades diretamente na grade.
- **Categorias multi-tag, Auto-Tag e escopo de turno:** criação, edição, polaridade (`↑ Desejável`, `↓ Brick`, `• Neutro`), **Auto-Tag em 1 clique** para 80+ staples conhecidas (Handtraps, Boardbreakers, Going 1st e Bricks), **Modo Pincel** no Main e no Side, e restrição por turno (`1º/2º`, `Só 1º`, `Só 2º`).
- **Análise hipergeométrica, Curva de Consistência e Mãos Combinadas:** abertura por categoria (`≥ Alvo`, `≥ 1`, `= 1`, `≥ 2`, `0`), *What-If* dinâmico com ajuste automático do tamanho do deck (teto de 60 cartas), cenários editáveis com operadores `E`, `OU` e negação explícita `NÃO (0)` (incluindo presets como `Starter & 2 HT`, `Starter sem Brick` e `Full Combo`) e curva descritiva de retorno marginal (`+1`/`-1` cópia e chance de múltiplas `≥ k+1`) com zonas de risco para Bricks (`Seguro`, `Atenção`, `Alto Risco`).
- **Análise de HOPT / Duplicatas Mortas:** detecta automaticamente cartas *Hard Once Per Turn* pelo texto oficial (PSCT), calcula o risco exato de abrir 2+ cópias da mesma carta e permite ativar ou desativar qualquer carta individualmente por switch.
- **Comparação A vs B, Planos de Side Deck e Matriz de Matchups:** comparação lado a lado com Diff, veredito de Risco × Recompensa e alerta de diluição; **Planos de Side** 1:1 (Side Out ↔ Side In) com seleção exata por cópia, validação de equilíbrio e **Matriz de Matchups** comparando o deck base contra todos os planos cadastrados.
- **Testar Mão, exportação PNG, compartilhamento e PWA:** compra de mãos reais (5 ou 6 cartas, Pré-Side ou Pós-Side) com compra incremental (`+1`) e diagnóstico de cenários; exportação de card resumo em PNG; compartilhamento por link comprimido, YDKE e `.ydk`; interface bilíngue (`PT` / `EN`) e suporte offline via Service Worker.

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
- **Tailwind CSS:** design system próprio em tema dark (*Obsidian Tactical Studio*) com tokens semânticos e tipografia tabular.
- **Zustand + Dexie.js (IndexedDB):** estado reativo, Undo/Redo e persistência local de decks e cache de cartas sem backend.
- **Recharts:** gráficos interativos de distribuição, consistência e risco com tooltips customizados de alto contraste.
- **Vitest:** suíte automatizada de testes unitários para motores matemáticos, validação, auto-tag e codecs.

### Decisões de Engenharia

- **Motores probabilísticos exatos em `BigInt`:** Programação Dinâmica por bitmask resolve cenários multi-tag (`E`, `OU`, `NÃO`) sem dupla contagem (fallback Monte Carlo de 25k acima de 6 categorias), enquanto uma segunda DP exata calcula o risco agregado de duplicatas mortas (HOPT) a partir do PSCT das cartas.
- **Análise de impacto semântico e *What-If* dinâmico:** combina polaridade, contexto de turno (`first`/`second`), derivada discreta da hipergeométrica e ajuste dinâmico do tamanho do deck (respeitando o teto de 60 cartas) para quantificar ganhos marginais (`+1`/`-1` cópia), diluição e risco de Bricks.
- **Slots ordenados 1:1 com tags desacopladas por passcode:** Main, Extra e Side são armazenados como arrays planos para preservar layouts verticais, Drag & Drop por mouse e *long-press* tátil, enquanto categorias, escopos de turno e overrides HOPT ficam indexados por `cardId`.
- **Links compartilháveis comprimidos no cliente e modo offline:** serializa YDKE + metadados completos (categorias, turnos, cenários e planos de Side) com `CompressionStream('deflate-raw')` em hash de URL (`#share=...`), acompanhado de Service Worker em produção para cache de assets e uso offline.
- **Integração controlada com a YGOPRODeck API v7:** fila de *throttling* no cliente (abaixo de 20 req/s), consultas em lote por passcode, cache persistente em IndexedDB e *Error Boundary* global.
- **Verificação automatizada:** suíte Vitest (32 testes) cobrindo hipergeométrica, DP multi-tag vs força bruta (`erro < 1e-12`), HOPT, impacto/polaridade/turno, auto-tag de staples (incluindo `Going 1st`), validação de banlist (`Forbidden`/`Limited`/`Semi-Limited`), modelo de deck/Side Plan/mão teste e round-trip seguro de YDKE, `.ydk` e links compartilháveis.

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

## Licença

Distribuído sob a licença **MIT**. Veja [LICENSE](LICENSE) para mais detalhes.

> Yu-Gi-Oh! e todas as marcas, imagens e dados de cartas associados pertencem aos seus respectivos detentores de direitos (Konami / Studio Dice / Shueisha / TV Tokyo) e são consumidos via [YGOPRODeck API](https://ygoprodeck.com/api-guide/).
