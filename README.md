# English Skills Ireland

Guia de estudo mobile-first de inglês técnico para cozinha, manutenção elétrica e HealthCare. Reúne
vocabulário, pronúncia, frases de trabalho, diálogos por função, níveis de dificuldade, progresso
local e quizzes — tudo em uma única página estática, rápida e sem backend.

O conteúdo original foi migrado de um arquivo HTML único para uma estrutura Vite com CSS e
JavaScript modulares, pronta para deploy na Netlify.

## Stack

- [Vite 8](https://vite.dev/) — build e dev server
- JavaScript puro (ES modules), sem framework
- CSS organizado em tokens, base, layout, componentes e estilos de impressão
- ESLint 10 + Prettier 3
- Kokoro TTS no navegador para pronúncia em English (UK/US), com vozes femininas e masculinas

## Começando

Requisitos: **Node.js 22.12+** (o arquivo `.nvmrc` usa a versão 22).

```bash
npm install
npm run dev
```

O site abre em `http://localhost:5173`.

## Scripts

| Script                 | O que faz                                           |
| ---------------------- | --------------------------------------------------- |
| `npm run dev`          | Servidor de desenvolvimento com hot reload          |
| `npm run build`        | Gera a versão de produção em `dist/`                |
| `npm run preview`      | Serve o build local em `http://localhost:4173`      |
| `npm run lint`         | Verifica o JavaScript com ESLint                    |
| `npm run lint:fix`     | Corrige problemas de lint automaticamente           |
| `npm run format`       | Formata o projeto com Prettier                      |
| `npm run format:check` | Verifica a formatação sem alterar arquivos          |
| `npm run verify`       | Lint + checagem de formatação + build (usado no CI) |

## Estrutura

```text
.
├── index.html                  # Conteúdo das aulas e estrutura da página
├── public/                     # Ícones, manifest e robots.txt (copiados como estão)
├── src/
│   ├── data/
│   │   └── quiz-questions.js   # Banco com 20 perguntas do quiz
│   ├── js/
│   │   ├── main.js             # Ponto de entrada: inicializa os módulos
│   │   ├── modules/            # busca, quiz, checklist, navegação, voz, etc.
│   │   └── utils/              # helpers de DOM e localStorage
│   └── styles/
│       ├── main.css            # Importa todos os estilos
│       ├── tokens.css          # Cores, espaçamentos, tipografia
│       ├── base.css            # Reset, foco, acessibilidade
│       ├── layout.css          # Estrutura geral
│       ├── print.css           # Estilos de impressão
│       └── components/         # header, nav, botões, aulas, quiz, footer
├── netlify.toml                # Build, headers e CSP da Netlify
├── vite.config.js
└── eslint.config.js
```

## Conteúdo

O conteúdo das aulas fica em `index.html`, dentro de `<section class="lesson">`. Cada seção é um
`<details>` com título em inglês e português, então continua legível mesmo sem JavaScript.

- **Palavras** usam `<li class="word">` com `.en` e `.pt`.
- **Frases** usam `<div class="phrase">` com `.phrase__text`, e os diálogos recebem
  `phrase--chef` / `phrase--you`.
- O botão de áudio é gerado com `<button class="speak" data-say="texto em inglês">`.

Para adicionar ou editar perguntas do quiz, altere `src/data/quiz-questions.js`. Cada rodada sorteia
10 perguntas do banco, embaralha as alternativas e mostra a explicação após cada resposta.

## Funcionalidades

- Layout mobile-first com áreas seguras (notch) e alvos de toque de no mínimo 44 px
- Navegação fixa com scrollspy e rolagem horizontal no celular
- Busca instantânea por palavra ou frase, com normalização de acentos
- Seções expansíveis, além de “Expandir tudo” e “Recolher tudo”
- Checklist das 20 palavras essenciais com progresso salvo no dispositivo
- Quiz com 10 perguntas sorteadas, feedback imediato, explicações e melhor pontuação salva
- Trilhas de manutenção elétrica e HealthCare com vocabulário por nível, diálogos por função,
  progresso independente e melhor pontuação do quiz por nível
- Pronúncia local via Kokoro TTS; o modelo de cerca de 90 MB é baixado na primeira visita e fica
  no cache do navegador quando disponível
- Deep links (`/#s10`, `/#quiz`) abrem automaticamente a seção correspondente
- Suporte a `prefers-reduced-motion`, `prefers-contrast: more` e impressão
- Funciona sem JavaScript para leitura do conteúdo (áudio, busca e quiz exigem JS)

O progresso é salvo em `localStorage` sob as chaves `kitchen-english.learned-words.v1` e
`kitchen-english.quiz-best.v1`.

## Deploy na Netlify

O projeto já inclui `netlify.toml` com:

- comando de build `npm run build` e publicação da pasta `dist`
- Node 22 no ambiente de build
- headers de segurança e Content-Security-Policy restritiva
- cache longo para os assets com hash em `/assets/*`

### Via Git (recomendado)

1. Envie o repositório para GitHub, GitLab ou Bitbucket.
2. Na Netlify, escolha **Add new site → Import an existing project**.
3. Selecione o repositório. As configurações de build são lidas do `netlify.toml`.
4. Confirme o deploy.

### Via CLI

```bash
npm install -g netlify-cli
netlify login
npm run build
netlify deploy --prod --dir=dist
```

### Arrastar e soltar

Rode `npm run build` e arraste a pasta `dist` para o painel da Netlify. Nesse modo os headers do
`netlify.toml` não são aplicados — prefira Git ou CLI para manter a CSP ativa.

## Notas

- O primeiro acesso às vozes exige conexão para baixar o modelo do Hugging Face; depois, a síntese
  ocorre localmente no navegador e a disponibilidade do cache depende das configurações do navegador.
- O guia é material de estudo. No trabalho, siga sempre os procedimentos de segurança alimentar do
  seu empregador.
- Projeto privado, sem licença definida.
