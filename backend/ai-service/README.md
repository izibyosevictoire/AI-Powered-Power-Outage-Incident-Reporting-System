# AI Service (Phase 1)

This service provides production-oriented AI endpoints for the PowerGrid platform:

- Incident classification intelligence
- Predictive outage analytics
- Training and ingestion utilities

## Run locally

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8090
```

## API endpoints

- `GET /api/v1/ai/health`
- `GET /api/v1/ai/models/status`
- `POST /api/v1/ai/classification/analyze`
- `POST /api/v1/ai/predictive/analyze`
- `POST /api/v1/ai/assistant/summary`
- `POST /api/v1/ai/train` (utility endpoint)

## Training

```bash
python scripts/train_models.py
```

## REG ingestion

```bash
python scripts/ingest_reg_data.py
```

Outputs are stored in:

- `data/external/` for crawled REG data
- `data/models/` for trained model artifacts
