from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

MODEL_DIR = Path(__file__).resolve().parents[1] / "data" / "models"

_text_classifier: Any | None = None
_eta_model: Any | None = None
_sla_model: Any | None = None
_loaded = False


def _load_models() -> None:
    global _text_classifier, _eta_model, _sla_model, _loaded
    if _loaded:
        return
    text_path = MODEL_DIR / "text_classifier.joblib"
    eta_path = MODEL_DIR / "eta_model.joblib"
    sla_path = MODEL_DIR / "sla_model.joblib"
    if text_path.exists():
        _text_classifier = joblib.load(text_path)
    if eta_path.exists():
        _eta_model = joblib.load(eta_path)
    if sla_path.exists():
        _sla_model = joblib.load(sla_path)
    _loaded = True


def has_trained_models() -> bool:
    _load_models()
    return _text_classifier is not None or _eta_model is not None or _sla_model is not None


def _parse_occurred(occurred_at: str | None) -> datetime:
    if not occurred_at:
        return datetime.now(timezone.utc)
    try:
        return datetime.fromisoformat(occurred_at.replace("Z", "+00:00"))
    except Exception:
        return datetime.now(timezone.utc)


def _incident_text(incident: Any) -> str:
    return f"{getattr(incident, 'incidentType', None) or ''} {getattr(incident, 'description', None) or ''}".strip()


def _tabular_frame(incident: Any) -> pd.DataFrame:
    occurred = _parse_occurred(getattr(incident, "occurredAt", None))
    priority = (getattr(incident, "priority", None) or "MEDIUM").upper()
    return pd.DataFrame(
        [
            {
                "incident_type": getattr(incident, "incidentType", None) or "Power Outage",
                "weather_condition": "Unknown",
                "province": "Unknown",
                "district": (getattr(incident, "district", None) or "Unknown").strip() or "Unknown",
                "priority": priority,
                "affected_customers": int(getattr(incident, "affectedCustomers", None) or 0),
                "time_to_assign_minutes": 15,
                "time_to_dispatch_minutes": 20,
                "attachment_count": 0,
                "communication_updates_count": 0,
                "is_weekend": 1 if occurred.weekday() >= 5 else 0,
                "is_peak_hour": 1 if 7 <= occurred.hour <= 20 else 0,
            }
        ]
    )


def predict_incident_type(incident: Any, heuristic_fn: Any) -> str:
    _load_models()
    if _text_classifier is None:
        return heuristic_fn(incident)
    text = _incident_text(incident) or (getattr(incident, "incidentType", None) or "Incident")
    try:
        predicted = _text_classifier.predict([text])[0]
        return str(predicted)
    except Exception:
        return heuristic_fn(incident)


def predict_eta_minutes(incident: Any, heuristic_fn: Any) -> int:
    _load_models()
    if _eta_model is None:
        return heuristic_fn(incident)
    try:
        raw = _eta_model.predict(_tabular_frame(incident))[0]
        return int(max(30, min(720, round(float(raw)))))
    except Exception:
        return heuristic_fn(incident)


def predict_sla_breach_pct(incident: Any, eta_minutes: int, heuristic_fn: Any) -> int:
    _load_models()
    if _sla_model is None:
        return heuristic_fn(incident, eta_minutes)
    try:
        breached = int(_sla_model.predict(_tabular_frame(incident))[0])
        return 88 if breached == 1 else max(8, heuristic_fn(incident, eta_minutes) // 2)
    except Exception:
        return heuristic_fn(incident, eta_minutes)


def model_confidence(incident: Any, predicted: str, heuristic_fn: Any) -> float:
    base = heuristic_fn(incident, predicted)
    if has_trained_models():
        return min(0.99, base + 0.08)
    return base
