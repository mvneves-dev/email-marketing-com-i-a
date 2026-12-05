# Email Marketing

> **Aplicação online:** [https://mvneves-dev.github.io/email-marketing-com-i-a/](https://mvneves-dev.github.io/email-marketing-com-i-a/)

Gerencie listas com consentimento, segmente destinatários, redija e revise campanhas com nota de entregue e controle a fila diária de envios localmente.

[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6.3-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.19-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-CDN-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

## O problema e a solução

Operações de e-mail marketing em pequenos negócios frequentemente pecam pela falta de higiene de lista e controle operacional: envios para contatos sem aceite formal, ausência de controle de teto diário (prejudicando a reputação do domínio) e textos com expressões propensas a cair em spam.

Esta aplicação centraliza o fluxo em uma arquitetura local-first. O cadastro registra origem e data do consentimento (com suporte a descadastro e exclusão LGPD), a segmentação ordena contatos engajados e a criação de campanha em 4 passos inclui redação determinística local ou via API compatível com `/v1/chat/completions`, avaliação heurística de entregabilidade (`notaEntrega`) e fluxo explícito de aprovação antes de liberar a fila. O disparo é manual na ferramenta de e-mail externa ou via `mailto:` com cópia oculta, respeitando o teto diário configurado.

## Arquitetura e decisões técnicas

- **Local-first com sincronização entre abas:** contatos, campanhas, ofertas e ajustes são armazenados no `localStorage` pelo módulo `src/nucleo.ts` sob o prefixo `app:email-marketing:`. Alterações em outra aba da mesma origem disparam `StorageEvent` via `db.observar` em `src/lib/dados.ts`, mantendo os dados atualizados.
- **Domínio isolado da interface:** regras de segmentação e elegibilidade (`src/lib/dados.ts`), redação determinística e cálculo de nota de entregabilidade (`src/lib/redator.ts`), validação de resposta da IA (`src/lib/ia.ts`) e tipagem estrita (`src/lib/tipos.ts`) são desacoplados dos componentes visuais em `src/telas/` e `src/components/`.
- **Redação agnóstica de LLM:** em `src/telas/Assistente.tsx`, a redação pode usar `escrever()` localmente sem rede ou chamar `redigirEmail()` (`src/lib/ia.ts`), que usa o adaptador `chamarChatCompletions()` em `src/nucleo.ts` compatível com OpenAI, Groq, OpenRouter ou Ollama. A configuração fica no `localStorage`, com fallback para `VITE_OPENAI_*`. Sem chave configurada, a interface exibe instrução clara e preserva o texto atual.
- **Governança de envio e proteção de reputação:** aprovação de campanha bloqueada se `dominio_verificado` estiver desmarcado em Ajustes; `envios_registrados` impede reenvio duplicado para os mesmos contatos e controla o teto diário; rodapé obrigatório com motivo e instrução de descadastro é adicionado automaticamente ao texto exportado.
- **Limites reais desta versão:** não há envio automático por SMTP/Brevo, consulta real de DNS (SPF/DKIM/DMARC) ou recebimento de webhooks de abertura e clique; aberturas e cliques exibidos em campanhas enviadas vêm de registros/exemplos persistidos localmente. Credenciais digitadas na tela ficam armazenadas em texto no `localStorage` e variáveis `VITE_*` vão para o bundle — para produção multiusuário, recomenda-se um backend dedicado.

```mermaid
flowchart LR
    UI[Interface React] --> FormContato[Contatos e consentimento LGPD]
    UI --> Config[Ajustes de marca, teto e API]
    UI --> Assistente[Assistente de campanha em 4 passos]
    FormContato --> Store[(localStorage)]
    Config --> Store
    Store -->|StorageEvent| Hook[useDados em outras abas]
    Assistente -->|geração local| Redator[redator.ts: escrever e notaEntrega]
    Assistente -->|opcional| IA[ia.ts -> nucleo.ts]
    IA -->|POST /v1/chat/completions| LLM[OpenAI / Groq / OpenRouter / Ollama]
    Assistente --> Fila[Fila de envio controlada por teto]
    Fila -->|copiar / mailto| EmailExt[Cliente ou ferramenta externa de e-mail]
    Fila --> Store
```

## Funcionalidades e fluxos principais

| Módulo | O que entrega na prática |
| --- | --- |
| **Início (`Painel.tsx`)** | Simula o tamanho do público elegível por segmento, exibe fila de aprovação/envio, métricas consolidadas, gráfico de aberturas/cliques (Recharts) e lista de contatos com cliques recentes e atalho para WhatsApp. |
| **Contatos (`Contatos.tsx`, `FormContato.tsx`)** | Cadastro com validação de e-mail único e registro opcional de consentimento, busca, filtro por status (`ativo`, `descadastrado`, `pendente_confirmacao`, etc.), descadastro rápido, exclusão LGPD e exportação CSV. |
| **Campanhas (`Campanhas.tsx`, `Assistente.tsx`, `Fila.tsx`)** | Wizard em 4 etapas (objetivo/público, redação local ou via IA, prévia mobile/desktop com nota de entrega e aprovação nominal). A fila calcula quantos destinatários cabem no teto restante do dia, copia endereços/texto ou abre `mailto:` com `bcc` e registra o envio manualmente. |
| **Ajustes (`Config.tsx`)** | Configuração da marca (tom de voz, palavras proibidas, e-mail de contato), confirmação manual de DNS, teto diário, CRUD de ofertas e configuração da integração de API (`apiKey`, `baseUrl`, `model`). |

## Stack tecnológica

| Tecnologia | Versão / papel | Justificativa técnica |
| --- | --- | --- |
| React | 18.3.1 | Construção da interface declarativa e gerenciamento de estado das telas e modais. |
| TypeScript | 5.6.3 | Tipagem estrita das entidades (`Contato`, `Campanha`, `Oferta`, `Ajustes`) e validação de payloads da API. |
| Vite | 5.4.19 | Bundler rápido com suporte nativo a variáveis de ambiente `VITE_*` e build de produção otimizado. |
| Tailwind CSS | CDN | Estilização utilitária responsiva carregada via `index.html`. |
| Recharts | 2.15.4 | Visualização comparativa de aberturas e cliques por campanha no painel. |
| lucide-react | 0.462.0 | Ícones consistentes para ações de lista, revisão e navegação. |
| localStorage / StorageEvent | Navegador | Persistência client-side com detecção de conflitos de leitura e atualização entre abas. |
| Fetch API | Navegador | Comunicação HTTP direta com endpoints compatíveis com OpenAI `/v1/chat/completions`. |

## Estrutura do projeto

```text
src/
├── components/
│   └── Ui.tsx            # Primitivos de interface (Cartao, Modal, Confirmar, Selo, Vazio)
├── lib/
│   ├── dados.ts          # Instâncias de coleção, segmentação e hook reativo useDados
│   ├── exemplo.ts        # Dados de demonstração (Empório Vitta) e limpeza seletiva
│   ├── ia.ts             # Chamada à API de chat completions e validação estrutural do JSON
│   ├── redator.ts        # Gerador determinístico de textos, rodapé e score de entregabilidade
│   └── tipos.ts          # Contratos TypeScript de domínio e constantes de status/segmentos
├── telas/
│   ├── Assistente.tsx    # Wizard de criação, prévia mobile/desktop e aprovação de campanha
│   ├── Campanhas.tsx     # Listagem, aprovação rápida e visualização da fila ou detalhes
│   ├── Config.tsx        # Configurações de marca, teto, ofertas e Integrações / API
│   ├── Contatos.tsx      # Listagem, filtros, descadastro, exclusão LGPD e exportação CSV
│   ├── Fila.tsx          # Controle de cota diária, cópia/mailto e registro manual de envios
│   ├── FormContato.tsx   # Modal de cadastro de contato com registro de aceite
│   └── Painel.tsx        # Visão geral, simulador de público, gráfico e contatos quentes
├── App.tsx               # Shell responsivo (sidebar/bottom nav) e banner de dados de exemplo
├── main.tsx              # Ponto de entrada da aplicação React
├── nucleo.ts             # Camada de persistência localStorage, FileReader e cliente HTTP LLM
└── vite-env.d.ts         # Declarações TypeScript para variáveis import.meta.env
```

## Como executar localmente

Requisitos: Node.js (v18+) e npm.

```powershell
git clone <URL_DO_REPOSITORIO>
Set-Location email-marketing-com-i-a
npm install
npm run dev
```

Para gerar o build de produção e validar a tipagem:

```powershell
npm run build
npx tsc --noEmit
```

### Configurar provedor de IA (opcional)

A geração local pelo botão **Reescrever** funciona sem configuração externa. Para habilitar o botão **Gerar com IA**, configure sua chave, URL base e modelo em **Ajustes → Integrações / API** ou copie `.env.example` para `.env`:

```powershell
Copy-Item .env.example .env
```

Provedores compatíveis com o padrão `/v1/chat/completions`:

| Provedor | `VITE_OPENAI_BASE_URL` | Exemplo de `VITE_OPENAI_MODEL` |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `gpt-4.1-mini` |
| Groq | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Ollama (local) | `http://localhost:11434/v1` | `llama3.2` (chave pode ser `ollama`) |

## Roadmap

1. **Testes unitários com Vitest:** cobrir `destinatarios()`, `notaEntrega()`, controle de teto diário e validação de saída JSON em `redigirEmail()`.
2. **Backend e provedor de envio transacional:** mover a camada `db` de `src/nucleo.ts` para PostgreSQL/Supabase e integrar um serviço real de disparo (ex.: Brevo/Resend/SES) com proxy seguro de API keys.
3. **Webhooks e rastreamento real:** receber eventos de entrega, bounce, descadastro automático e cliques via endpoints autenticados.
4. **Importação de contatos com pré-validação:** adicionar upload de CSV com detecção de duplicidades, validação de sintaxe de e-mail e exigência de coluna de origem do aceite.
