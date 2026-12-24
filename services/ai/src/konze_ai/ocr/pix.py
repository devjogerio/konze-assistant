"""Leitura assistida de comprovante PIX: valor em centavos, data, E2E e partes envolvidas."""

from __future__ import annotations

import re
import unicodedata
from datetime import date
from decimal import Decimal, InvalidOperation

from konze_ai.schemas import PixReceipt

_BRL_AMOUNT = re.compile(r"R\$\s*(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})")
_E2E_ID = re.compile(r"\bE[A-Za-z0-9]{16,40}\b")
_DATE = re.compile(r"\b(\d{2})/(\d{2})/(\d{4})\b")
_LABELED_PARTY = re.compile(
    r"^\s*(pagador|benefici[aá]rio|recebedor|destinat[aá]rio)\s*[:\-]\s*(.+?)\s*$",
    re.IGNORECASE | re.MULTILINE,
)


def _normalize(text: str) -> str:
    return unicodedata.normalize("NFKC", text)


def _extract_amount_cents(text: str) -> int | None:
    """Converte o primeiro valor em reais para centavos inteiros, sem ponto flutuante."""
    match = _BRL_AMOUNT.search(text)
    if not match:
        return None
    normalized = f"{match.group(1).replace('.', '')}.{match.group(2)}"
    try:
        amount = Decimal(normalized)
    except InvalidOperation:
        return None
    return int(amount * 100)


def _extract_paid_at(text: str) -> tuple[str | None, list[str]]:
    match = _DATE.search(text)
    if not match:
        return None, ["Data de pagamento não identificada."]
    day, month, year = (int(part) for part in match.groups())
    try:
        return date(year, month, day).isoformat(), []
    except ValueError:
        return None, ["Data inválida encontrada no comprovante."]


def _extract_parties(text: str) -> tuple[str | None, str | None]:
    payer: str | None = None
    payee: str | None = None
    for match in _LABELED_PARTY.finditer(text):
        label = match.group(1).lower()
        value = match.group(2).strip()[:80]
        if label == "pagador":
            payer = payer or value
        else:
            payee = payee or value
    return payer, payee


def extract_pix_receipt(raw_text: str) -> PixReceipt:
    """Extrai os campos do comprovante; valor ausente ou E2E ausente exige revisão."""
    text = _normalize(raw_text)
    amount_cents = _extract_amount_cents(text)
    paid_at, date_warnings = _extract_paid_at(text)
    e2e_match = _E2E_ID.search(text)
    payer, payee = _extract_parties(text)

    warnings = list(date_warnings)
    if amount_cents is None:
        warnings.append("Valor não identificado no comprovante.")
    if not e2e_match:
        warnings.append("Identificador E2E não encontrado; conferir no extrato.")

    confidence = 0.0
    if amount_cents is not None:
        confidence += 0.5
    if paid_at is not None:
        confidence += 0.2
    if e2e_match:
        confidence += 0.25
    if payer or payee:
        confidence += 0.05

    return PixReceipt(
        amount_cents=amount_cents,
        paid_at=paid_at,
        end_to_end_id=e2e_match.group(0) if e2e_match else None,
        payer=payer,
        payee=payee,
        confidence=min(round(confidence, 2), 1.0),
        needs_review=amount_cents is None or e2e_match is None or paid_at is None,
        warnings=warnings,
    )
