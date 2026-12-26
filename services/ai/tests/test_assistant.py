"""Testes do atendimento por FAQ rastreável."""

from konze_ai.assistant.retriever import answer_question


def test_answers_with_source_for_pix_question() -> None:
    answer = answer_question("Como envio o comprovante do PIX?")
    assert answer.handoff is False
    assert answer.matched_id == "comprovante-pix"
    assert answer.source is not None
    assert "Proposta Comercial" in answer.source
    assert answer.confidence > 0


def test_matches_plural_and_accent_variations() -> None:
    answer = answer_question("Tomei uma multa, e agora?")
    assert answer.matched_id == "multas"
    assert answer.handoff is False


def test_carregador_answer_does_not_claim_automatic_charge() -> None:
    answer = answer_question("Posso usar extensão na recarga do carregador 220v?")
    assert answer.matched_id == "carregador"
    assert "não é cobrança automática" in answer.answer


def test_sinistro_includes_universo_phone() -> None:
    answer = answer_question("Bati o carro, o que fazer em um sinistro?")
    assert answer.matched_id == "sinistro"
    assert "0800 222 8000" in answer.answer


def test_hands_off_when_no_entry_matches() -> None:
    answer = answer_question("Qual é a capital da França?")
    assert answer.handoff is True
    assert answer.matched_id is None
    assert answer.confidence == 0.0
    assert answer.suggestions


def test_empty_question_hands_off() -> None:
    answer = answer_question("???")
    assert answer.handoff is True
