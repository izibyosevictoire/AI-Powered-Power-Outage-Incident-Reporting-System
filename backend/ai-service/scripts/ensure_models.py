"""Train ML models if artifacts are missing."""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT / "data" / "models"
REQUIRED = ("text_classifier.joblib", "eta_model.joblib", "sla_model.joblib")


def main() -> int:
    missing = [name for name in REQUIRED if not (MODEL_DIR / name).exists()]
    if not missing:
        print("AI models already present:", ", ".join(REQUIRED))
        return 0
    print("Missing models:", ", ".join(missing))
    print("Running train_models.py ...")
    completed = subprocess.run(
        [sys.executable, str(ROOT / "scripts" / "train_models.py")],
        cwd=str(ROOT),
    )
    if completed.returncode != 0:
        return completed.returncode
    still_missing = [name for name in REQUIRED if not (MODEL_DIR / name).exists()]
    if still_missing:
        print("Training finished but models still missing:", still_missing, file=sys.stderr)
        return 1
    print("All models ready in", MODEL_DIR)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
