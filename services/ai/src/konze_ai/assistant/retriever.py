"""Recuperação lexical determinística sobre a base de FAQ, com fonte e fallback para humano."""

from __future__ import annotations

import unicodedata
from dataclasses import dataclass

from konze_ai.assistant.knowledge import FAQ_ENTRIES, FaqEntry
from konze_ai.schemas import AssistantAnswer, FaqItem

HANDOFF_MESSAGE = (
    "Não encontrei essa resposta na base do contrato. Vou encaminhar sua mensagem para um "
    "atendente da Konze; se preferir, pergunte sobre fechamento, PIX, caução, quilometragem, "
    "carregador, revisões, multas ou sinistros."
)

STOPWORDS = frozenset(
    {
        "a",
        "o",
        "e",
        "de",
        "da",
        "do",
        "das",
        "dos",
        "em",
        "no",
        "na",
        "nos",
        "nas",
        "um",
        "uma",
        "para",
        "pra",
        "por",
        "com",
        "sem",
        "que",
        "qual",
        "quais",
        "como",
        "quando",
        "onde",
        "quem",
        "meu",
        "minha",
        "meus",
        "minhas",
        "eu",
        "voce",
        "você",
        "se",
        "ao",
        "aos",
        "as",
        "os",
        "sobre",
        "foi",
        "ser",
        "esta",
        "está",
        "esse",
        "essa",
        "isso",
        "pode",
        "posso",
        "preciso",
        "fazer",
        "funciona",
        "funcionar",
        "tem",
        "ter",
        "mais",
    }
)

MIN_SCORE = 2.0
FIELD_WEIGHTS: tuple[tuple[str, float], ...] = (
    ("tags", 3.0),
    ("topic", 2.0),
    ("question", 1.5),
)


@dataclass(frozen=True)
class _Scored:
    entry: FaqEntry
    score: float


def _normalize_text(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text)
    without_accents = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    return without_accents.lower()


def _tokenize(text: str) -> set[str]:
    cleaned = "".join(ch if ch.isalnum() else " " for ch in _normalize_text(text))
    return {token for token in cleaned.split() if len(token) >= 2 and token not in STOPWORDS}


def _tokens_match(query_token: str, target_token: str) -> bool:
    if query_token == target_token:
        return True
    return len(query_token) >= 4 and query_token.startswith(target_token)


def _entry_score(entry: FaqEntry, query_tokens: set[str]) -> float:
    total = 0.0
    for field_name, weight in FIELD_WEIGHTS:
        if field_name == "tags":
            field_tokens = [token for tag in entry.tags for token in _tokenize(tag)]
        else:
            field_tokens = list(_tokenize(getattr(entry, field_name)))
        for query_token in query_tokens:
            if any(_tokens_match(query_token, target) for target in field_tokens):
                total += weight
    return total


def _rank(question: str) -> list[_Scored]:
    query_tokens = _tokenize(question)
    if not query_tokens:
        return []
    scored = [_Scored(entry, _entry_score(entry, query_tokens)) for entry in FAQ_ENTRIES]
    return sorted(scored, key=lambda item: item.score, reverse=True)


def answer_question(question: str) -> AssistantAnswer:
    """Responde somente quando há evidência lexical suficiente; caso contrário, transfere."""
    ranked = _rank(question)
    top = ranked[0] if ranked else None
    if top is None or top.score < MIN_SCORE:
        suggestions = [entry.question for entry in FAQ_ENTRIES[:3]]
        return AssistantAnswer(
            answer=HANDOFF_MESSAGE,
            matched_id=None,
            source=None,
            confidence=0.0,
            handoff=True,
            suggestions=suggestions,
        )

    suggestions = [item.entry.question for item in ranked[1:4] if item.score > 0]
    return AssistantAnswer(
        answer=top.entry.answer,
        matched_id=top.entry.id,
        source=top.entry.source,
        confidence=round(min(top.score / 9.0, 0.98), 2),
        handoff=False,
        suggestions=suggestions,
    )


def list_topics(topic: str | None = None) -> list[FaqItem]:
    """Lista os itens da base, opcionalmente filtrando por tópico."""
    entries = FAQ_ENTRIES
    if topic:
        wanted = _normalize_text(topic)
        entries = tuple(entry for entry in entries if wanted in _normalize_text(entry.topic))
    return [
        FaqItem(id=entry.id, topic=entry.topic, question=entry.question, source=entry.source)
        for entry in entries
    ]
