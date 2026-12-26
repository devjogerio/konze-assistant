"""Ponto de entrada do serviço: `uvicorn konze_ai.main:app --host 127.0.0.1 --port 8000`."""

from __future__ import annotations

from typing import Annotated

from fastapi import FastAPI, Query

from konze_ai import __version__
from konze_ai.assistant.retriever import answer_question, list_topics
from konze_ai.ocr.mileage import extract_mileage
from konze_ai.ocr.pix import extract_pix_receipt
from konze_ai.schemas import (
    AssistantAnswer,
    AssistantQuestion,
    FaqItem,
    HealthResponse,
    MileageReading,
    PixReceipt,
    TextPayload,
)

SERVICE_NAME = "konze-ai"


def create_app() -> FastAPI:
    """Monta a aplicação sem efeitos colaterais, permitindo testes com TestClient."""
    app = FastAPI(
        title="Konze AI",
        version=__version__,
        description="OCR assistido (painel e PIX) e atendimento por FAQ rastreável.",
    )

    @app.get("/health", response_model=HealthResponse)
    def health() -> HealthResponse:
        return HealthResponse(status="ok", service=SERVICE_NAME, version=__version__)

    @app.post("/v1/ocr/mileage", response_model=MileageReading)
    def ocr_mileage(payload: TextPayload) -> MileageReading:
        return extract_mileage(payload.text)

    @app.post("/v1/ocr/pix", response_model=PixReceipt)
    def ocr_pix(payload: TextPayload) -> PixReceipt:
        return extract_pix_receipt(payload.text)

    @app.post("/v1/assistant/answer", response_model=AssistantAnswer)
    def assistant_answer(payload: AssistantQuestion) -> AssistantAnswer:
        return answer_question(payload.question)

    @app.get("/v1/assistant/faq", response_model=list[FaqItem])
    def assistant_faq(
        topic: Annotated[str | None, Query(max_length=60)] = None,
    ) -> list[FaqItem]:
        return list_topics(topic)

    return app


app = create_app()
