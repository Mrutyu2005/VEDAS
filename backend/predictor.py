"""
predictor.py
------------
Loads the four model artefacts once at application startup and exposes
predict_single / predict_batch methods that implement the mandatory
7-step inference sequence exactly as specified.
"""

import logging
import joblib
import pandas as pd
import numpy as np
from datetime import datetime

logger = logging.getLogger(__name__)


class AnomalyPredictor:
    """
    Wraps the LightGBM classifier and all supporting artefacts.

    Inference sequence (mandatory, must not be reordered):
      1. Build DataFrame from raw dict(s)
      2. Label-encode the shift column (A/B/C -> 0/1/2)
      3. Reindex to exact feature_columns order
      4. Scale with StandardScaler.transform()
      5. Wrap scaled array back into a named DataFrame
      6. Call predict_proba() with the named DataFrame
      7. Build result dict from probability array
    """

    def __init__(self) -> None:
        self.model = None
        self.scaler = None
        self.label_encoder = None
        self.feature_columns: list[str] | None = None
        self.loaded_at: datetime | None = None

    # ------------------------------------------------------------------
    # Startup loading
    # ------------------------------------------------------------------

    def load(self, model_dir: str = "models") -> None:
        """Load all four artefacts from *model_dir*. Raises RuntimeError on missing file."""
        required: dict[str, str] = {
            "my_perfect_model.pkl": "model",
            "my_scaler.pkl": "scaler",
            "my_label_encoder.pkl": "label_encoder",
            "my_feature_columns.pkl": "feature_columns",
        }
        for filename, attr in required.items():
            path = f"{model_dir}/{filename}"
            try:
                setattr(self, attr, joblib.load(path))
                logger.info("Loaded artefact '%s' from '%s'", attr, path)
            except FileNotFoundError:
                raise RuntimeError(f"Required model file not found: {path}")
        self.loaded_at = datetime.utcnow()
        logger.info(
            "All artefacts loaded. Model: %s | Features: %d",
            type(self.model).__name__,
            len(self.feature_columns),
        )

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _prepare(self, data: list[dict]) -> pd.DataFrame:
        """
        Steps 1-5 of the mandatory inference sequence.

        Returns a *named* DataFrame ready for predict_proba().
        """
        # Step 1 — build DataFrame
        df = pd.DataFrame(data)

        # Step 2 — encode shift before any other transformation
        if "shift" in df.columns:
            df["shift"] = self.label_encoder.transform(df["shift"].astype(str))

        # Step 3 — reindex to exact training order (fills missing with NaN)
        df = df.reindex(columns=self.feature_columns)

        # Step 4 — scale
        scaled = self.scaler.transform(df)

        # Step 5 — wrap back into a named DataFrame (required for LightGBM)
        return pd.DataFrame(scaled, columns=self.feature_columns)

    def _build_result_sync(self, prob: np.ndarray, alert_thresh: float, watch_thresh: float) -> dict:
        """Step 7 — convert a probability pair into a structured result dict."""
        anomaly_prob = round(float(prob[1]), 4)
        normal_prob = round(float(prob[0]), 4)
        pred = int(anomaly_prob >= 0.5)

        if anomaly_prob >= alert_thresh:
            severity = "Alert"
        elif anomaly_prob >= watch_thresh:
            severity = "Watch"
        else:
            severity = "Normal"

        max_prob = max(anomaly_prob, normal_prob)
        if max_prob >= 0.90:
            confidence = "High"
        elif max_prob >= 0.75:
            confidence = "Medium"
        else:
            confidence = "Low"

        return {
            "prediction": pred,
            "label": "Anomaly" if pred == 1 else "Normal",
            "anomaly_probability": anomaly_prob,
            "normal_probability": normal_prob,
            "severity": severity,
            "confidence": confidence,
            "timestamp": datetime.utcnow().isoformat(),
        }

    def _build_result(self, prob: np.ndarray) -> dict:
        # Fallback sync version using defaults
        return self._build_result_sync(prob, 0.85, 0.60)

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    async def predict_single(self, data: dict) -> dict:
        """Run inference on one sensor reading dict."""
        from database import get_all_settings
        settings = await get_all_settings()
        alert_thresh = float(settings.get("alert_threshold", 0.85))
        watch_thresh = float(settings.get("watch_threshold", 0.60))

        df = self._prepare([data])
        prob = self.model.predict_proba(df)[0]
        return self._build_result_sync(prob, alert_thresh, watch_thresh)

    async def predict_batch(self, records: list[dict]) -> list[dict]:
        """Run inference on a list of sensor reading dicts."""
        from database import get_all_settings
        settings = await get_all_settings()
        alert_thresh = float(settings.get("alert_threshold", 0.85))
        watch_thresh = float(settings.get("watch_threshold", 0.60))

        df = self._prepare(records)
        probs = self.model.predict_proba(df)
        return [self._build_result_sync(p, alert_thresh, watch_thresh) for p in probs]

    def is_loaded(self) -> bool:
        """Return True only when all four artefacts are in memory."""
        return all(
            [
                self.model is not None,
                self.scaler is not None,
                self.label_encoder is not None,
                self.feature_columns is not None,
            ]
        )


# Module-level singleton — imported by main.py
predictor = AnomalyPredictor()
