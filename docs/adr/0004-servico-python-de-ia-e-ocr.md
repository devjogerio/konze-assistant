# ADR 0004 — Serviço Python de IA e OCR assistido

- **Status:** Aceito
- **Data:** 24/12/2026
- **Decisores:** Tech Lead, arquitetura e PO
- **Relacionados:** [ADR 0001](0001-monolito-modular-em-typescript.md) · [ADR 0002](0002-regras-financeiras-por-contrato.md) · [ADR 0003](0003-whatsapp-wppconnect-como-provedor-nao-oficial.md) · [Arquitetura](../03-arquitetura.md)

## Contexto

O sistema precisa de duas capacidades de IA na Fase 2: (a) **OCR assistido** da foto do painel (quilometragem e bateria) e do comprovante PIX (valor, data, identificador, pagador/recebedor), sempre com revisão humana; e (b) **atendimento por FAQ** com resposta rastreável (fonte, confiança, sugestões) e handoff para atendente quando a dúvida foge da base.

O plano de ação (`A12`, `A13`, `A15`) e o backlog (`KZ-502`, `KZ-601`, `KZ-801`, `KZ-802`) deixam claro que: nenhuma cobrança pode ocorrer sem confirmação humana (V-04 para carregador; mesma lógica para painel e PIX); respostas não podem inventar regras, valores ou promessas de isenção; e o provedor de modelos generativos e o teto de custo ainda serão definidos com o gestor na Semana 0. O monólito principal é TypeScript (ADR 0001).

O ecossistema de OCR, visão computacional e NLP é mais maduro em Python, e isolar essas capacidades em um serviço próprio permite evoluir o motor (OCR real, modelos) sem misturar regra de negócio nem expor banco/segredos à camada de IA.

## Decisão

1. **Serviço separado `services/ai`.** Aplicação FastAPI (pacote `konze_ai`, Python ≥ 3.11; container `python:3.13-slim`), sem estado e sem acesso ao banco, Redis ou storage. Expõe:
   - `GET /health` — liveness com nome e versão;
   - `POST /v1/ocr/mileage` — extrai quilometragem e bateria de um texto já transcrito, devolvendo campos, confiança e necessidade de revisão;
   - `POST /v1/ocr/pix` — extrai valor em centavos, data, identificador E2E, pagador e recebedor de um comprovante textual, com confiança;
   - `POST /v1/assistant/answer` — responde à pergunta com `matched_id`, `source` (artigo/versão da base), `confidence`, `handoff`, `suggestions`;
   - `GET /v1/assistant/faq` — lista os tópicos publicados (opcionalmente filtrados por `topic`).
2. **A API Node é a única porta de entrada.** `apps/api` conversa com o serviço via `integrations/ai/client.ts` (timeout por chamada, validação Zod dos contratos em `packages/contracts/src/ai.ts`, erro `AI_UNAVAILABLE` → HTTP 503). O painel e o webhook nunca chamam o serviço Python diretamente. A URL vem de `AI_SERVICE_URL`; vazio = IA desabilitada.
3. **Determinístico primeiro, generativo depois.** Nesta etapa o OCR é um parser assistido sobre texto (sem modelo de visão) e o FAQ é um recuperador lexical sobre uma base curada, com respostas fechadas por artigo e fallback para handoff. **Não há geração livre de texto.** A escolha de provedor de OCR de imagem e de LLM (com orçamento, guardrails e avaliação de 30 perguntas) entra nas histórias KZ-502/KZ-601/KZ-801/KZ-802, atrás dos mesmos endpoints.
4. **Revisão humana é obrigatória.** `confidence` e `needs_review` são parte do contrato de saída. O serviço nunca grava baixa, nunca altera fatura, nunca confirma pagamento e nunca decide cobrança; ele apenas extrai dados e sugere vínculos. As regras financeiras continuam em `@konze/core` (ADR 0002).
5. **Rastreabilidade e guardrails no atendimento.** Toda resposta traz `matched_id` e `source`; sem correspondência acima do limiar, `handoff: true` com mensagem de encaminhamento. O FAQ não promete isenção, desconto ou valor fora da base. Entradas são normalizadas e limitadas (pergunta de 2 a 1000 caracteres) e não há execução de instruções embutidas no texto do usuário.
6. **Base de conhecimento versionada no próprio serviço nesta fase.** Os artigos ficam em `services/ai/src/konze_ai/assistant/knowledge.py` com id, título, tags, conteúdo e fonte. Na KZ-801 a base migra para a tabela `knowledge_articles` (rascunho/aprovado/publicado, versão, vigência), mantendo o contrato de resposta.
7. **Operação e desenvolvimento.** Local: `npm run ai:setup` (cria `.venv` e instala `.[dev]`), `npm run ai:dev` (uvicorn em `127.0.0.1:8000`), `npm run ai:check` (ruff lint + format, mypy strict, pytest). Docker: `npm run ai:docker` (perfil `ai` no `infra/docker-compose.yml`). A API sobe sem o Python; apenas as rotas `/ai/*` respondem 503 quando o serviço está fora.
8. **Qualidade como porta.** `pyproject.toml` fixa dependências e ferramentas (ruff com regras E/F/I/UP/B/SIM/RUF, mypy strict, pytest). Testes usam `TestClient` sem rede; o CI roda o job Python em paralelo ao job Node.

## Consequências

**Positivas**

- Separação de responsabilidades: domínio financeiro em TypeScript, capacidade cognitiva em Python, contrato tipado entre os dois.
- Sem custo de modelo e sem risco de alucinação nesta fase; respostas sempre citam a fonte.
- Caminho pronto para plugar OCR de imagem (Tesseract/PaddleOCR/visão) e LLM com guardrails sem tocar no domínio.
- Fácil de escalar horizontalmente (serviço stateless) e de desligar (`AI_SERVICE_URL` vazio).

**Negativas**

- Mais um runtime e um pipeline no CI/Deploy (Python + venv + imagem Docker).
- O parser textual depende de uma etapa anterior de transcrição de imagem (OCR bruto ou digitação pelo atendente); a extração de imagem real é trabalho da KZ-502/KZ-601.
- A base de artigos no código exige novo deploy para cada ajuste de conteúdo até a migração para `knowledge_articles`.
- Latência e disponibilidade do Python passam a influenciar duas rotas da API (mitigado por timeout, 503 e fallback de handoff).

**Neutras**

- Se o gestor optar por um provedor SaaS de OCR/IA, ele pode ser encapsulado dentro de `services/ai` mantendo os endpoints e contratos atuais.
- Um modelo generativo, quando aprovado, entra como um segundo estágio do FAQ (geração ancorada nos trechos recuperados), nunca como fonte de regra.

## Alternativas descartadas

1. **OCR/IA só em TypeScript (Tesseract.js, SDKs de nuvem):** evita o segundo runtime, mas tem ecossistema mais pobre para OCR/visão e prenderia o domínio a SDKs externos; ficou como fallback de borda, não como centro da capacidade.
2. **Chamar um LLM direto da API Node para tudo (FAQ + OCR):** mais simples no início, porém com custo por conversa, risco de invenção e sem separação entre extração e regra; contraria o requisito de respostas rastreáveis e o teto de custo ainda não definido.
3. **Monólito só em Python:** descartaria a base TypeScript já existente (ADR 0001) e misturaria domínio financeiro com IA.
4. **FAQ como LLM com busca vetorial já nesta fase:** adiciona banco vetorial, embeddings e custo sem necessidade para o volume inicial (≈50 contratos); a busca lexical sobre base curada atende e mantém zero invenção.

## Referências

- `services/ai/pyproject.toml`, `services/ai/Dockerfile`, `services/ai/src/konze_ai/main.py`, `schemas.py`
- `services/ai/src/konze_ai/ocr/{mileage,pix}.py`, `services/ai/src/konze_ai/assistant/{knowledge,retriever}.py`
- `services/ai/tests/` (20 testes: API, painel, PIX e assistente)
- `apps/api/src/integrations/ai/client.ts`, `apps/api/src/routes/ai.ts`, `packages/contracts/src/ai.ts`
- `scripts/run-ai.mjs`, `infra/docker-compose.yml` (perfil `ai`), `package.json` (`ai:*`)
