"""Testes de extração de comprovante PIX."""

from konze_ai.ocr.pix import extract_pix_receipt

FULL_RECEIPT = """
Comprovante de transferência PIX
Valor: R$ 1.150,00
Data: 24/12/2026 09:15
Pagador: Maria Souza
Recebedor: Konze Locação e Comércio de Veículos Ltda
ID da transação: E12345678202612240915ABCDEF123456
"""


def test_extracts_full_receipt() -> None:
    receipt = extract_pix_receipt(FULL_RECEIPT)
    assert receipt.amount_cents == 115000
    assert receipt.paid_at == "2026-12-24"
    assert receipt.end_to_end_id == "E12345678202612240915ABCDEF123456"
    assert receipt.payer == "Maria Souza"
    assert receipt.payee == "Konze Locação e Comércio de Veículos Ltda"
    assert receipt.needs_review is False
    assert receipt.confidence == 1.0


def test_extracts_thousands_separator_and_cents() -> None:
    receipt = extract_pix_receipt("Pix enviado R$ 12.345,67 em 01/01/2027")
    assert receipt.amount_cents == 1234567
    assert receipt.paid_at == "2027-01-01"
    assert receipt.needs_review is True
    assert receipt.end_to_end_id is None


def test_flags_review_when_amount_or_date_missing() -> None:
    receipt = extract_pix_receipt("ID E12345678901234567890")
    assert receipt.amount_cents is None
    assert receipt.paid_at is None
    assert receipt.needs_review is True
    assert any("Valor" in warning for warning in receipt.warnings)


def test_invalid_date_becomes_warning() -> None:
    receipt = extract_pix_receipt("R$ 150,00 em 31/02/2026")
    assert receipt.paid_at is None
    assert any("Data inválida" in warning for warning in receipt.warnings)
