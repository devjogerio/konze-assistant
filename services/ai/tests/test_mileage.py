"""Testes de extração de painel (km + bateria)."""

from konze_ai.ocr.mileage import extract_mileage


def test_extracts_labeled_odometer_and_battery() -> None:
    reading = extract_mileage("Hodômetro: 123.456 km\nCarga da bateria: 67%")
    assert reading.km == 123456
    assert reading.battery_percent == 67
    assert reading.confidence >= 0.9
    assert reading.needs_review is False


def test_extracts_suffix_km_and_battery_without_percent_sign() -> None:
    reading = extract_mileage("Painel: 45320 Km | Bateria 64")
    assert reading.km == 45320
    assert reading.battery_percent == 64


def test_battery_ignores_charger_voltage() -> None:
    reading = extract_mileage("Odômetro 012345 km\nTomada 220V\nBateria 85%")
    assert reading.km == 12345
    assert reading.battery_percent == 85


def test_flags_review_when_mileage_is_missing() -> None:
    reading = extract_mileage("Bateria 90%")
    assert reading.km is None
    assert reading.battery_percent == 90
    assert reading.needs_review is True
    assert any("Quilometragem" in warning for warning in reading.warnings)


def test_rejects_implausible_odometer() -> None:
    reading = extract_mileage("Odômetro 999999999 km")
    assert reading.km is None
    assert reading.needs_review is True
