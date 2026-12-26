# ADR 0001 — Monólito modular em TypeScript com pacote npm único

- **Status:** Aceito
- **Data:** 24/12/2026
- **Decisores:** Tech Lead e arquitetura do projeto
- **Relacionados:** [ADR 0002](0002-regras-financeiras-por-contrato.md) · [Arquitetura](../03-arquitetura.md)

## Contexto

O Assistente Inteligente Konze precisa entregar, em cerca de 8 semanas, automação de cobrança e atendimento via WhatsApp, processamento assíncrono (OCR, outbox, jobs agendados) e um painel web, com um time enxuto (líder técnico, um desenvolvedor fullstack e QA parcial). O volume inicial é de até 50 veículos, com pico concentrado no sábado, e pode crescer com veículos extras (R$ 18,00/mês cada).

O domínio é fortemente acoplado: contrato, fatura, caução, quilometragem, fidelidade, atendimento e notificações compartilham as mesmas transações e regras. Além disso, o ambiente de desenvolvimento principal usa o volume `D:` em exFAT, que não suporta links simbólicos nem junctions — o que quebra a instalação de `npm workspaces` (erro `EISDIR`).

Alternativas consideradas:

1. **Microsserviços** (billing, WhatsApp, OCR, web separados).
2. **Monólito tradicional em camadas** (controllers, services, repositories globais).
3. **Low-code/planilhas + automações prontas** (Zapier/Make e afins).
4. **Monorepo com npm workspaces** (pacotes linkados).

## Decisão

Adotar um **monólito modular em TypeScript**, distribuído em **um único pacote npm** com módulos internos:

- `apps/api` (Fastify 5 + Zod 4): HTTP, webhooks, autenticação, casos de uso e adaptadores de integração.
- `apps/worker`: jobs agendados e processamento assíncrono, compartilhando o mesmo código de domínio e banco.
- `apps/web` (React 19 + Vite 8 + React Router 8): SPA do painel, servida atrás do mesmo domínio da API.
- `packages/core`: domínio puro (dinheiro, regras da proposta, planos e `capabilities`), sem I/O e sem dependências de runtime.
- `packages/contracts`: schemas Zod e contratos compartilhados.
- `packages/database`: schema Drizzle, cliente e migrações versionadas.

Cada módulo de negócio na API segue a anatomia `routes.ts` / `service.ts` / `repository.ts` / `*.test.ts`; integrações externas ficam isoladas em `integrations/` atrás de adaptadores substituíveis por fakes. A comunicação entre módulos ocorre por chamadas diretas de serviço na mesma transação quando necessário, e por eventos de domínio persistidos na outbox (`notification_outbox`) para efeitos externos.

**Embalagem do repositório:** um único `package.json` na raiz, sem workspaces. Os pacotes internos são resolvidos por aliases (`@konze/core`, `@konze/contracts`, `@konze/database`) configurados em `tsconfig.json`, Vite e Vitest. A separação de camadas é garantida por revisão de código e, como evolução, por regras de `no-restricted-imports` no ESLint.

## Consequências

**Positivas**

- Simplicidade operacional: um pipeline, um deploy de API/worker/web, um banco e uma fila.
- Transações locais entre módulos (ex.: fatura + outbox na mesma transação), sem saga ou consistência eventual entre serviços.
- Reaproveitamento total do domínio e dos contratos entre API, worker e testes; refatorações atravessam módulos sem contrato de rede.
- Time enxuto entrega mais rápido: sem infraestrutura de service mesh, descoberta, versionamento de APIs internas ou múltiplos bancos.
- O `D:` em exFAT deixa de ser bloqueio, pois não há links simbólicos de workspaces.
- Fronteiras explícitas (`core` puro, adaptadores isolados, módulos por domínio) preservam a opção de extrair um módulo no futuro.

**Negativas**

- Escala independente limitada: um módulo com carga alta (ex.: OCR) compete com o restante pelo mesmo processo/Deploy, mitigado separando o worker e ajustando réplicas.
- Acoplamento pode crescer sem disciplina; depende de revisão de código e, idealmente, de lint de fronteiras.
- Um único repositório e uma única suíte exigem cuidado com tempo de CI quando o código crescer.
- O pacote único não permite publicar versões independentes dos pacotes internos (não é necessário no estágio atual).

**Neutras**

- Mudar para workspaces no futuro é possível em ambiente com suporte a links simbólicos; a organização em `apps/` e `packages/` já está preparada para isso.
- Extrair o worker como imagem independente já é feito hoje (build e execução separados), sem custo arquitetural.

## Alternativas descartadas

1. **Microsserviços:** custo operacional e de coordenação incompatível com o prazo e o time; transações distribuídas para um domínio naturalmente coeso; volume inicial não justifica.
2. **Monólito em camadas globais:** tende a misturar regra de negócio com SQL e HTTP, dificultando testes e a substituição de integrações; o monólito modular mantém casos de uso por domínio e domínio puro isolado.
3. **Low-code/planilhas + automações:** não atende controle de acesso, auditoria, idempotência, LGPD, testes e propriedade do código; a proposta exige sistema sob medida.
4. **Workspaces npm:** inviáveis no volume exFAT atual (`EISDIR` em links simbólicos); os ganhos de versionamento independente não são necessários agora.

## Gatilhos de reavaliação

Reavaliar esta decisão — e, se for o caso, registrar novo ADR — quando ocorrer qualquer um dos cenários:

- necessidade de escalar módulos de forma independente (ex.: OCR consumindo mais recursos que o restante);
- crescimento do time para mais de 6 desenvolvedores atuando em frentes paralelas com conflitos frequentes de entrega;
- volume acima de ~500 contratos ou dezenas de milhares de mensagens por mês, com sinais de que o worker ou o banco precisam de topologia dedicada;
- requisito de isolamento regulatório ou multiempresa (SaaS para vários clientes) que exija segregação por serviço;
- ambiente de desenvolvimento com suporte a links simbólicos e necessidade real de releases independentes.

## Referências

- `docs/03-arquitetura.md`
- `apps/api/src/modules/README.md` e `apps/api/src/integrations/README.md`
- `package.json`, `tsconfig.json`, `apps/web/vite.config.ts`, `vitest.config.ts`
- [ADR 0002 — Regras financeiras por contrato](0002-regras-financeiras-por-contrato.md)
