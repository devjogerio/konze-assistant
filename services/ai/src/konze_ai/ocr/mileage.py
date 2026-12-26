"""Leitura assistida do painel: extrai km total e bateria (%) de texto de OCR ou digitação."""

from __future__ import annotations

import re
import unicodedata

from konze_ai.schemas import MileageReading

MAX_KM = 2_000_000
_KM_LABELED = re.compile(
    r"(?:km|quil[oô]metros?|od[oô]metro|hod[oô]metro)\D{0,12}"
    r"(\d{1,3}(?:[.\s]\d{3})+|\d{4,7})",
    re.IGNORECASE,
)
_KM_SUFFIX = re.compile(
    r"(\d{1,3}(?:[.\s]\d{3})+|\d{4,7})\s*(?:km|quil[oô]metros?)\b",
    re.IGNORECASE,
)
_BATTERY_PERCENT = re.compile(r"(\d{1,3})\s*%")
_BATTERY_LABELED = re.compile(
    r"(?:bateria|carga)\D{0,12}(\d{1,3})(?!\s*%)",
    re.IGNORECASE,
)


def _normalize(text: str) -> str:
    return unicodedata.normalize("NFKC", text)


def _to_int(raw: str) -> int:
    return int(re.sub(r"\D", "", raw))


def _find_km(text: str) -> tuple[int | None, str | None, list[str]]:
    """Prioriza km com rótulo explícito; só aceita número solto se tiver 5+ dígitos."""
    warnings: list[str] = []
    for pattern in (_KM_LABELED, _KM_SUFFIX):
        match = pattern.search(text)
        if match:
            km = _to_int(match.group(1))
            if 0 <= km <= MAX_KM:
                return km, match.group(0), warnings
            warnings.append("Quilometragem fora da faixa plausível; leitura descartada.")
            return None, match.group(0), warnings
    return None, None, warnings


def _find_battery(text: str) -> tuple[int | None, str | None, list[str]]:
    """Aceita '85%' ou 'bateria 85'; ignora valores fora de 0 a 100 (ex.: 'tomada 220V')."""
    warnings: list[str] = []
    for pattern in (_BATTERY_PERCENT, _BATTERY_LABELED):
        for match in pattern.finditer(text):
            battery = int(match.group(1))
            if 0 <= battery <= 100:
                return battery, match.group(0), warnings
            warnings.append(f"Valor ignorado para bateria: {match.group(0)!r}.")
    return None, None, warnings


def extract_mileage(raw_text: str) -> MileageReading:
    """Extrai km e bateria e sinaliza revisão humana quando faltar algum campo confiável."""
    text = _normalize(raw_text)
    km, km_evidence, km_warnings = _find_km(text)
    battery, battery_evidence, battery_warnings = _find_battery(text)

    evidence = [item for item in (km_evidence, battery_evidence) if item]
    warnings = [*km_warnings, *battery_warnings]
    if km is None:
        warnings.append("Quilometragem não identificada no texto.")
    if battery is None:
        warnings.append("Bateria não identificada no texto.")

    if km is not None and battery is not None:
        confidence = 0.9
    elif km is not None:
        confidence = 0.65
    else:
        confidence = 0.2

    return MileageReading(
        km=km,
        battery_percent=battery,
        confidence=confidence,
        needs_review=km is None or battery is None or confidence < 0.8,
        evidence=evidence,
        warnings=warnings,
    )
