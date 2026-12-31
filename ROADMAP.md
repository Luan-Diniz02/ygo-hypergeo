# Roadmap — YGO HyperGeo Studio

Planejamento das próximas funcionalidades priorizadas com base no uso competitivo e no feedback da comunidade.

---

## Próximas Entregas

### 1. Suporte ao Formato Genesys
- **Seletor de formato:** incluir `Genesys` ao lado de `TCG`, `OCG` e `GOAT` no Deck Builder.
- **Contador de pontos:** somar automaticamente a pontuação das cartas do Main, Extra e Side Deck contra o teto do formato (100 pontos por padrão, com opção de limite customizado) e exibir badge de pontuação por carta.
- **Validação de regras:** sinalizar cartas não permitidas no formato (ex.: monstros Link e Pendulum) diretamente na grade do deck e na busca.

### 2. Interações e Cálculos com Cartas de Draw & Escavação
- **Modelagem probabilística:** calcular o ganho real de consistência considerando cartas de compra e escavação (*Pot of Prosperity*, *Pot of Desires*, *Pot of Extravagance*, *Upstart Goblin*, *Allure of Darkness*, entre outras), incluindo efeitos colaterais (ex.: banir recursos do deck no *Desires*).
- **Integração enxuta na Análise:** integrar o impacto dessas cartas diretamente nas probabilidades por categoria e nos cenários combinados (`E` / `OU` / `NÃO`) com uma UX intuitiva, sem sobrecarregar a interface.

---

## Backlog / Exploração

### 3. Overlay de Banlist "Day-One"
- Integrar os arquivos `.lflist.conf` públicos (`ProjectIgnis/LFLists`) como camada complementar à YGOPRODeck API v7 para refletir novas banlists da Konami poucas horas após o anúncio oficial.
