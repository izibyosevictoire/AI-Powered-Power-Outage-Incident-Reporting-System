# AI Service

FastAPI service for PowerGrid intelligence: classification, predictive analytics, assistant summary, and root cause analysis.

## Modes

| Mode | When | Behavior |
|------|------|----------|
| `trained-models` | `data/models/*.joblib` exist | Uses ML classifiers/regressors |
| `heuristic-fallback` | No model files | Rule-based scoring (still functional) |

## Setup

```bash
pip install -r requirements.txt
python scripts/ensure_models.py   # trains if models missing
uvicorn app.main:app --reload --port 8090
```

Dataset: `../../PowerGrid-FRONTEND/data/ml/synthetic_reg_powergrid_training.csv`

## API

- `GET /api/v1/ai/health`
- `GET /api/v1/ai/models/status`
- `POST /api/v1/ai/classification/analyze`
- `POST /api/v1/ai/predictive/analyze`
- `POST /api/v1/ai/assistant/summary`
- `POST /api/v1/ai/rca/analyze`
- `POST /api/v1/ai/train` — runs `scripts/train_models.py` (optional `datasetPath` in body)

## Integration

`incident-service` calls this service when `AI_ENABLED=true` and `AI_SERVICE_URL` is reachable. The React app uses `/api/v1/operations/*` on the gateway, not direct `/api/v1/ai` calls.

## Docker

Built from `backend/ai-service/` context. Include trained models by running `ensure_models.py` before `docker compose build`.
