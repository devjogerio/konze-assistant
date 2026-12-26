"""Base de conhecimento versionada do atendimento.

Cada resposta tem fonte declarada e deriva da proposta/regras documentadas em docs/04-modulos-e-regras.md.
Itens dependentes de validação humana evitam afirmar cobranças automáticas (ex.: carregador, V-04).
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class FaqEntry:
    id: str
    topic: str
    question: str
    answer: str
    source: str
    tags: tuple[str, ...]


FAQ_ENTRIES: tuple[FaqEntry, ...] = (
    FaqEntry(
        id="fechamento-semanal",
        topic="Cobrança",
        question="Como funciona o fechamento semanal?",
        answer=(
            "A cobrança é semanal: o assistente envia o lembrete na quinta-feira e o fechamento "
            "ocorre no sábado, com o valor semanal de R$ 1.150,00 previsto no contrato. "
            "Pagamentos em atraso ficam destacados na fatura."
        ),
        source="Proposta Comercial, Opção 1 — cobrança semanal",
        tags=(
            "fechamento",
            "cobrança",
            "sábado",
            "quinta",
            "fatura",
            "semanal",
            "lembrete",
            "pagar",
        ),
    ),
    FaqEntry(
        id="comprovante-pix",
        topic="Pagamento",
        question="Como envio o comprovante do PIX?",
        answer=(
            "Envie a foto ou o arquivo do comprovante PIX pelo WhatsApp. O assistente faz a leitura "
            "assistida dos dados e a equipe da Konze confere antes de dar a baixa. Guarde o "
            "comprovante até a confirmação do pagamento."
        ),
        source="Proposta Comercial, Opção 2 — comprovantes PIX",
        tags=("pix", "comprovante", "transferência", "pagamento", "baixa", "envio"),
    ),
    FaqEntry(
        id="caucao",
        topic="Caução",
        question="Como funciona a caução?",
        answer=(
            "A caução é controlada em 9 parcelas de R$ 150,00 junto ao fechamento semanal. "
            "A devolução ou qualquer uso da caução segue o contrato e é analisada pela equipe Konze."
        ),
        source="Proposta Comercial, Opção 1 — caução (revisão do contrato pendente)",
        tags=("caução", "depósito", "parcelas", "devolução", "garantia"),
    ),
    FaqEntry(
        id="franquia-km",
        topic="Quilometragem",
        question="Qual é a franquia de quilometragem?",
        answer=(
            "A franquia prevista é de 1.800 km, com excedente de R$ 0,88 por km. A leitura vem da "
            "foto do painel e a equipe Konze confere antes de lançar qualquer cobrança de excedente."
        ),
        source="Proposta Comercial, Opção 1 — franquia de 1.800 km e km excedente",
        tags=("franquia", "quilometragem", "km", "excedente", "limite", "rodagem", "km extra"),
    ),
    FaqEntry(
        id="foto-painel",
        topic="Quilometragem",
        question="Como envio a foto do painel?",
        answer=(
            "Todo sábado o assistente pede uma foto nítida do painel com o carro ligado, mostrando "
            "quilometragem total e bateria. Se a leitura ficar duvidosa, a equipe solicita outra foto."
        ),
        source="Proposta Comercial, Opção 1 — foto do painel",
        tags=("foto", "painel", "odômetro", "quilometragem", "bateria", "sábado", "envio"),
    ),
    FaqEntry(
        id="semana-gratis",
        topic="Fidelidade",
        question="Como funciona a 26ª semana grátis?",
        answer=(
            "Ao completar 25 semanas consecutivas com pagamentos em dia, o motorista ganha a 26ª "
            "semana grátis. O placar de semanas é enviado periodicamente pelo WhatsApp."
        ),
        source="Proposta Comercial, Opção 1 — placar da 26ª semana",
        tags=("fidelidade", "semana", "grátis", "26", "placar", "consecutivas", "benefício"),
    ),
    FaqEntry(
        id="carregador",
        topic="Carregador",
        question="Como recarregar o carro com segurança?",
        answer=(
            "Use apenas a tomada 220V e o carregador fornecido, sem extensões ou adaptadores. "
            "O checklist fotográfico de entrega e devolução registra o estado do carregador; "
            "uma eventual reposição de R$ 1.500,00 é avaliada pela equipe Konze e não é cobrança automática."
        ),
        source="Proposta Comercial — carregador 220V e controle de reposição (validação jurídica pendente)",
        tags=(
            "carregador",
            "recarga",
            "tomada",
            "220v",
            "bateria",
            "cabo",
            "extensão",
            "reposição",
        ),
    ),
    FaqEntry(
        id="sinistro",
        topic="Sinistros",
        question="Sofri um sinistro, o que devo fazer?",
        answer=(
            "Acione imediatamente a Universo pelo 0800 222 8000, informe a matrícula 1641362 e "
            "avise a Konze pelo WhatsApp com localização (GPS) e fotos do ocorrido. "
            "Em caso de risco à vida, chame primeiro as autoridades."
        ),
        source="Proposta Comercial, Opção 2 — sinistros (Universo 0800 222 8000 / matrícula 1641362)",
        tags=(
            "sinistro",
            "acidente",
            "batida",
            "colisão",
            "universo",
            "seguro",
            "0800",
            "gps",
            "foto",
            "roubo",
        ),
    ),
    FaqEntry(
        id="multas",
        topic="Multas",
        question="Recebi uma multa, como funciona?",
        answer=(
            "As multas são vinculadas ao veículo, ao condutor e ao contrato. Ao receber a notificação, "
            "o assistente avisa o responsável e a equipe Konze confirma prazo e indicação do condutor."
        ),
        source="Proposta Comercial, Opção 2 — controle de multas",
        tags=("multa", "notificação", "condutor", "infração", "prazo", "recurso"),
    ),
    FaqEntry(
        id="revisao",
        topic="Revisões",
        question="Quando o veículo precisa de revisão?",
        answer=(
            "As revisões preventivas são controladas pela quilometragem informada nas fotos do painel. "
            "Quando o veículo se aproxima do gatilho de revisão, a Konze avisa o motorista e agenda com a oficina."
        ),
        source="Proposta Comercial, Opção 2 — revisões por quilometragem",
        tags=("revisão", "oficina", "manutenção", "óleo", "troca", "quilometragem", "preventiva"),
    ),
    FaqEntry(
        id="duvidas-contrato",
        topic="Atendimento",
        question="Com quem falo se minha dúvida não estiver aqui?",
        answer=(
            "Pergunte por aqui sobre fechamento, PIX, caução, quilometragem, carregador, revisões, "
            "multas ou sinistros. Se a resposta não estiver na base, o atendimento é transferido para "
            "uma pessoa da equipe Konze."
        ),
        source="Proposta Comercial, Opção 1 — dúvidas do contrato pelo WhatsApp",
        tags=(
            "atendente",
            "humano",
            "contrato",
            "dúvida",
            "ajuda",
            "falar",
            "suporte",
            "transferir",
        ),
    ),
)
