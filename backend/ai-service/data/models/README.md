# Trained model artifacts

Run from `backend/ai-service`:

```bash
pip install -r requirements.txt
python scripts/ensure_models.py
```

This creates:

- `text_classifier.joblib`
- `eta_model.joblib`
- `sla_model.joblib`

Without these files, the AI service uses heuristic fallback (still works).
