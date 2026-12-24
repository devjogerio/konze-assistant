# ADR 0002 — Regras financeiras em centavos e snapshot por contrato

- **Status:** Aceito
- **Data:** 24/12/2026
- **Decisores:** Tech Lead, arquitetura e PO
- **Relacionados:** [ADR 0001](0001-monolito-modular-em-typescript.md) · [Módulos e Regras](../04-modulos-e-regras.md) · [Arquitetura](../03-arquitetura.md)

## Contexto

A proposta comercial define valores que estruturam toda a cobrança: R$ 1.150,00 por semana, caução em 9 parcelas de R$ 150,00, franquia de 1.800 km, R$ 0,88 por km excedente, 25 semanas em dia para a 26ª semana grátis e risco de reposição do carregador de R$ 1.500,00. Há também pontos que a proposta não fecha (franquia semanal, mensal ou por ciclo; critério de “em dia”; feriados; devolução da caução; momento de cobrança do excedente), registrados como `[V]` em `docs/04-modulos-e-regras.md`.

Esses valores e critérios podem mudar ao longo do tempo (reajustes, negociações por contrato, decisões do gestor sobre as pendências), e a operação precisa de histórico e auditabilidade: uma fatura emitida em janeiro não pode mudar de valor porque a tabela de preços mudou em março. Além disso, dinheiro em ponto flutuante introduz erros de arredondamento inaceitáveis em cobrança.

## Decisão

1. **Dinheiro em centavos inteiros.** Todos os valores monetários são armazenados e calculados como inteiros em centavos, com sufixo `Cents` em colunas (`weekly_rent_cents`, `excess_mileage_cents_per_km`, `amount_cents` etc.) e funções de `@konze/core` (`money.ts`). Valores em reais existem apenas na borda de apresentação/entrada, convertidos com helpers testados. `float`/`double` é proibido em regra financeira; a conversão para reais só ocorre na exibição.
2. **`PROPOSAL_RENTAL_RULES` é apenas default.** O objeto em `packages/core/src/domain/contract-rules.ts` contém os valores da proposta (22/12/2026) e serve para inicializar novos contratos e testes. Nenhum cálculo de contrato existente lê esse objeto diretamente.
3. **Snapshot por contrato.** `rental_contracts` guarda as colunas das regras vigentes no momento da contratação (faturamento semanal, dia de vencimento, caução, quilometragem, fidelidade e carregador). As funções de cálculo em `@konze/core` recebem um objeto `RentalContractRules` (o snapshot) e nunca leem configuração global ou relógio. Contratos diferentes podem ter regras diferentes simultaneamente.
4. **Imutabilidade do snapshot.** Depois de criado, o snapshot não é alterado por mudança de defaults ou de plano. Correções ou reajustes exigem fluxo explícito (cancelamento e novo contrato na primeira versão; aditivo versionado se o gestor precisar de reajuste sem trocar o contrato), sempre com `audit_logs`. O upgrade de plano (Opção 1/2 → 3) muda `capabilities` e limite de veículos, não os valores financeiros do contrato.
5. **Faturas congelam o valor.** `weekly_invoices.amount_cents`, `security_deposit_installments.amount_cents` e `payments.amount_cents` registram o valor devido/confirmado no momento do fato. Recálculos posteriores (ex.: correção de leitura de km) geram ajuste ou nova fatura com trilha de auditoria, nunca sobrescrita silenciosa de fatura paga.
6. **Pendências `[V]` viram parâmetro, não exceção.** Onde a regra ainda não foi validada, a função de domínio recebe o critério explícito (ex.: periodicidade da franquia, política de feriado) com hipótese padrão documentada e testada. Quando o gestor decidir, altera-se o valor padrão/parâmetro e os testes — sem espalhar `if` pelo código.
7. **Calendário e arredondamento.** Datas de negócio são tratadas em `America/Sao_Paulo` e persistidas como `date` (vencimentos/competências) ou `timestamptz` (eventos). Multiplicações por quilometragem inteira permanecem exatas em centavos; se alguma regra futura exigir divisão, o arredondamento é feito uma única vez no resultado final, para o centavo mais próximo (meio para cima), com teste dedicado.
8. **Localização no código.** Cálculos puros (fatura semanal, cronograma de caução, excedente de quilometragem, sequência de fidelidade) ficam em `@konze/core`, com testes de limites e de cenários; persistência, transações e efeitos externos ficam nos serviços da API/worker.

## Consequências

**Positivas**

- Histórico fiel: contratos antigos mantêm os valores acordados mesmo após reajustes ou mudanças de proposta.
- Cálculos determinísticos e testáveis: as funções de domínio não dependem de banco, relógio ou rede.
- Um único lugar para entender “quanto e quando cobrar”, facilitando auditoria e explicação ao gestor/motorista.
- Segurança contra erro de arredondamento e contra alteração retroativa de faturas.
- Regras diferentes por contrato (piloto, promoção, renegociação) sem duplicar código.

**Negativas**

- Colunas duplicadas entre a definição padrão e cada contrato; novos campos de regra exigem migração em `rental_contracts` e atualização dos helpers.
- Mudanças de regra que valham para toda a frota exigem decisão de negócio sobre contratos vigentes (aditivo ou aplicação futura), o que é correto, mas dá mais trabalho do que alterar um parâmetro global.
- A primeira versão não modela histórico de versões dentro do mesmo contrato; reajustes no meio do contrato dependem de aditivo (evolução prevista).
- A responsabilidade de manter o snapshot coerente com o contrato assinado é do processo (importação/cadastro), não do banco.

**Neutras**

- Uma tabela versionada de regras (`rental_rule_versions`) poderia substituir as colunas por uma FK; foi descartada agora por adicionar junção e complexidade sem ganho de negócio no porte atual. Se surgirem muitas variações ou promoções, migrar para esse modelo mantendo as colunas como cache ou removendo-as com migração.
- Itens discriminados da fatura (`weekly_invoice_items`) e custos por veículo (`vehicle_costs`) entram como migrações incrementais nas histórias KZ-503 e KZ-1003.

## Alternativas descartadas

1. **Ler valores de uma tabela global de parâmetros na hora da cobrança:** mudaria faturas de contratos existentes e quebraria a fidelidade ao contrato assinado, além de dificultar a auditoria.
2. **Guardar as regras em um único JSONB no contrato:** menos colunas, porém sem tipagem/constraints no banco, mais difícil de consultar e de evoluir com segurança.
3. **Dinheiro em `float`/`double` ou `numeric` em reais:** ponto flutuante gera erro de arredondamento; `numeric` em reais é viável, mas centavos inteiros são mais simples, rápidos e consistentes com a stack e com os testes já existentes.
4. **Recalcular o valor da fatura a cada leitura na exibição:** perde o congelamento do valor devido, mistura cálculo com apresentação e dificulta conciliação.

## Referências

- `packages/core/src/domain/contract-rules.ts`, `packages/core/src/domain/money.ts`, `packages/core/src/domain/plans.ts`
- `packages/database/src/schema/fleet.ts`, `billing.ts`, `operations.ts`
- `docs/04-modulos-e-regras.md` (regras `[P]` e pendências `[V]`)
- Testes: `contract-rules.test.ts`, `money.test.ts`, `plans.test.ts`
