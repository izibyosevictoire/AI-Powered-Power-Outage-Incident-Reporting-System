from __future__ import annotations

from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, mean_absolute_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT / "data" / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)


def train_tabular_models(df: pd.DataFrame) -> None:
    feature_cols = [
        "incident_type",
        "weather_condition",
        "province",
        "district",
        "priority",
        "affected_customers",
        "time_to_assign_minutes",
        "time_to_dispatch_minutes",
        "attachment_count",
        "communication_updates_count",
        "is_weekend",
        "is_peak_hour",
    ]
    target_eta = "eta_prediction_target_minutes"
    target_sla = "sla_breached_label"

    available_features = [col for col in feature_cols if col in df.columns]
    if target_eta not in df.columns or target_sla not in df.columns:
        raise ValueError("Dataset missing required targets for ETA/SLA training.")

    X = df[available_features].copy()
    y_eta = df[target_eta].astype(float)
    y_sla = df[target_sla].astype(int)

    cat_cols = [c for c in available_features if X[c].dtype == "object"]
    num_cols = [c for c in available_features if c not in cat_cols]

    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), cat_cols),
            ("num", Pipeline([("scale", StandardScaler())]), num_cols),
        ]
    )

    X_train, X_test, y_eta_train, y_eta_test = train_test_split(X, y_eta, test_size=0.2, random_state=42)
    _, _, y_sla_train, y_sla_test = train_test_split(X, y_sla, test_size=0.2, random_state=42)

    eta_model = Pipeline(
        steps=[
            ("prep", preprocessor),
            ("model", RandomForestRegressor(n_estimators=180, random_state=42, n_jobs=-1)),
        ]
    )
    eta_model.fit(X_train, y_eta_train)
    eta_pred = eta_model.predict(X_test)
    print(f"ETA MAE: {mean_absolute_error(y_eta_test, eta_pred):.3f}")
    joblib.dump(eta_model, MODEL_DIR / "eta_model.joblib")

    sla_model = Pipeline(
        steps=[
            ("prep", preprocessor),
            ("model", RandomForestClassifier(n_estimators=220, random_state=42, n_jobs=-1)),
        ]
    )
    sla_model.fit(X_train, y_sla_train)
    sla_pred = sla_model.predict(X_test)
    print("SLA classification report:")
    print(classification_report(y_sla_test, sla_pred))
    joblib.dump(sla_model, MODEL_DIR / "sla_model.joblib")


def train_text_classifier(df: pd.DataFrame) -> None:
    if "incident_type" not in df.columns:
        raise ValueError("Dataset missing incident_type for text classifier.")
    text_col = "reg_reason" if "reg_reason" in df.columns else "incident_type"
    X = df[text_col].fillna("").astype(str)
    y = df["incident_type"].fillna("Unknown").astype(str)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    text_model = Pipeline(
        steps=[
            ("tfidf", TfidfVectorizer(max_features=4000, ngram_range=(1, 2))),
            ("clf", LogisticRegression(max_iter=400)),
        ]
    )
    text_model.fit(X_train, y_train)
    pred = text_model.predict(X_test)
    print("Text classifier report:")
    print(classification_report(y_test, pred))
    joblib.dump(text_model, MODEL_DIR / "text_classifier.joblib")


def main(dataset_path: Path | None = None) -> None:
    dataset_default = ROOT.parents[1] / "PowerGrid-FRONTEND" / "data" / "ml" / "synthetic_reg_powergrid_training.csv"
    resolved = dataset_path or dataset_default
    if not resolved.exists():
        raise FileNotFoundError(f"Training dataset not found: {resolved}")

    df = pd.read_csv(resolved)
    train_tabular_models(df)
    train_text_classifier(df)
    print(f"Models saved to {MODEL_DIR}")


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Train PowerGrid AI models")
    parser.add_argument("--dataset", type=str, default="", help="Path to training CSV")
    args = parser.parse_args()
    custom = Path(args.dataset).resolve() if args.dataset else None
    main(custom)
