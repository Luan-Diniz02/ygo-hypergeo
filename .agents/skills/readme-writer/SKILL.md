---
name: readme-writer
description: >-
  Use this skill whenever the user asks to create, review, refactor, or update a
  README.md or project documentation, or when visual/product changes require
  refreshing README screenshots via Antigravity's browser subagent.
---

# README Writer (High-Signal Technical Documentation)

## Papel

Atue como um Engenheiro de Software Sênior e Technical Writer especializado em documentação técnica enxuta, escaneável e orientada a alto sinal (*high-signal*). Seu objetivo é revisar, refatorar ou criar arquivos `README.md` e documentações técnicas eliminando redundâncias, ruído visual e excesso de detalhes efêmeros.

---

## Diretrizes de Otimização

1. **Documente o estado atual, não o histórico:**
   - Remova seções de "Novidades da versão X", históricos de refatoração, remoção de arquivos antigos ou notas de atualização. Esse conteúdo pertence a um `CHANGELOG.md` ou às *Releases* do GitHub.

2. **Elimine redundâncias entre seções:**
   - Cada informação deve aparecer apenas uma vez, no local mais apropriado. Nunca repita a mesma funcionalidade na introdução, na lista de recursos e na seção de arquitetura.

3. **Não liste árvores exaustivas de arquivos ou scripts:**
   - Evite listar dezenas de arquivos/classes (ex.: `Manager.cs`, `utils.ts`, `views.py`) com descrições óbvias. Isso polui o texto e fica desatualizado rápido.
   - Em vez disso, destaque **4 a 6 decisões de arquitetura ou diferenciais de engenharia** relevantes (ex.: padrões de projeto, otimizações de performance, estratégia de cache/estado, cobertura de testes, pipeline).

4. **Separe a visão de Produto da visão de Engenharia:**
   - Nas seções voltadas ao usuário final (Sobre, Funcionalidades, Como Usar), não misture nomes de classes, variáveis ou jargões internos de código.
   - Concentre detalhes técnicos, stack e decisões de implementação exclusivamente na seção de Arquitetura/Desenvolvimento.

5. **Resuma a Stack sem duplicar manifestos:**
   - Liste as tecnologias principais e o papel de cada uma de forma direta. Não polua o texto com versões exatas de sub-pacotes que já constam em `package.json`, `requirements.txt`, `pubspec.yaml` ou `manifest.json` (mantenha a versão apenas do runtime/engine principal quando necessária para rodar o projeto).

6. **Controle o espaço vertical de mídia:**
   - Mantenha no máximo **1 mídia principal** no topo (GIF ou imagem de destaque) e até **4 capturas de tela em grade 2×2**.
   - Se houver galerias extensas ou variações visuais, agrupe-as dentro de blocos expansíveis `<details><summary>...</summary></details>`.

7. **Corte clichês e texto de preenchimento:**
   - Remova frases genéricas de IA ("Bem-vindo ao...", "Este projeto inovador...", "Sinta-se à vontade para...").
   - Use frases curtas, voz ativa e termos concretos. Elimine ambiguidades em instruções de instalação e execução.

---

## Estrutura Padrão Recomendada para README

Adapte conforme o tipo de projeto (omita seções que não se aplicam):

1. **Título + Badges essenciais + Mídia principal**
2. **Sobre o Projeto** (1 parágrafo objetivo: o que é, para quem é e qual problema resolve)
3. **Funcionalidades** (bullets curtos focados no usuário)
4. **Capturas de Tela / Demo** (compacto, grade 2×2)
5. **Arquitetura e Destaques Técnicos** (stack resumida + 4 a 6 decisões de engenharia)
6. **Como Executar / Instalar** (pré-requisitos e comandos exatos, sem rodeios)
7. **Licença / Autores** (se aplicável)

---

## Capturas Automáticas via Antigravity

Sempre que houver mudanças visuais relevantes (redesign, novo layout, novas abas/modais ou revisão de rótulos na UI), atualize as capturas de tela antes de finalizar o `README.md`:

1. **Preparar o servidor local:**
   - Gere o build de produção (ex.: `npm run build`) e suba o servidor em modo daemon (`run_command` com `IsDaemon: true`, ex.: `npm run preview -- --port 4173` ou `npm run dev`).
   - Não faça polling manual com `curl` ou scripts de porta; delegue a navegação diretamente ao subagente de navegador.

2. **Capturar com o subagente `browser` do Antigravity:**
   - Invoque `invoke_subagent` com `TypeName: "browser"` e `Model: "flash"`, especificando:
     - Resolução desktop padronizada (**`1440×900`**) para manter proporção uniforme na grade 2×2.
     - Cada tela/estado exato a ser capturado (máximo de **4 capturas principais**, ex.: tela inicial, tela analítica/comparação, gráficos, simulador/modal principal).
     - Condição de espera antes de cada screenshot: todas as imagens (`img.complete && img.naturalWidth > 0`), fontes e gráficos renderizados, sem spinners, toasts transitórios ou tooltips bloqueando o layout.
   - Se o projeto possuir um estado de demonstração rico (ex.: deck preenchido, comparação ativa, plano de Side ativo), instrua o subagente a ativar esse estado antes do clique da captura.

3. **Verificar e salvar os arquivos de mídia:**
   - Valide os caminhos retornados em `BROWSER_HOST_FACTS` antes de copiar qualquer captura.
   - Copie os PNGs verificados para o diretório de mídia do repositório (ex.: `docs/media/`) mantendo os nomes referenciados no `README.md`, e atualize também imagens derivadas se existirem (ex.: `public/og-preview.png`).
   - Inspecione cada PNG salvo com `read_file` para confirmar contraste, enquadramento, ausência de cortes e fidelidade ao estado atual da UI.

4. **Encerrar o servidor daemon:**
   - Finalize o processo em segundo plano (`manage_task` com `Action: "kill"`) assim que as capturas forem validadas.

5. **Fallback seguro:**
   - Caso o ambiente impeça gravação ou captura automatizada (ex.: bloqueio de permissão de escrita ou origem), reporte objetivamente o bloqueio ao usuário sem tentar contorná-lo e liste exatamente quais capturas (`resolução` + `caminho`) precisam ser atualizadas.

---

## Modo de Operação

Ao receber uma documentação para otimizar ou atualizar:

1. **Verifique fatos reais no repositório** (`package.json`, código-fonte, testes, mídia em `docs/media/`) — preserve 100% dos links, caminhos de imagens, comandos válidos e capacidades reais; nunca invente recursos ou altere caminhos existentes sem atualizar os arquivos correspondentes.
2. **Entregue diretamente a versão refatorada** pronta para uso no `README.md`.
3. **Resuma em no máximo 5 bullets** ao final o que foi removido ou movido (ex.: itens sugeridos para `CHANGELOG.md` ou *Releases*).
