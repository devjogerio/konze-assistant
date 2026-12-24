"""Contratos HTTP do serviço de IA/OCR (espelham os schemas Zod em @konze/contracts)."""

from __future__ import annotations

from pydantic import BaseModel, Field


class TextPayload(BaseModel):
    """Texto plano recebido de um motor de OCR ou digitado pelo atendente."""

    text: str = Field(min_length=1, max_length=10_000)


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str


class MileageReading(BaseModel):
    """Leitura do painel: quilometragem total e bateria, sempre sujeitas a revisão humana."""

    km: int | None
    battery_percent: int | None
    confidence: float = Field(ge=0, le=1)
    needs_review: bool
    evidence: list[str]
    warnings: list[str]


class PixReceipt(BaseModel):
    """Campos extraídos de um comprovante PIX; a baixa só ocorre após conciliação humana."""

    amount_cents: int | None
    paid_at: str | None
    end_to_end_id: str | None
    payer: str | None
    payee: str | None
    confidence: float = Field(ge=0, le=1)
    needs_review: bool
    warnings: list[str]


class AssistantQuestion(BaseModel):
    question: str = Field(min_length=2, max_length=1_000)


class AssistantAnswer(BaseModel):
    answer: str
    matched_id: str | None
    source: str | None
    confidence: float = Field(ge=0, le=1)
    handoff: bool
    suggestions: list[str]


class FaqItem(BaseModel):
    id: str
    topic: str
    question: str
    source: str
