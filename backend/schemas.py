"""
schemas.py
----------
Pydantic v2 models for all request / response shapes.
All 46 feature fields are defined with explicit validation constraints.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Input — sensor reading (46 fields, unchanged)
# ---------------------------------------------------------------------------


class SensorReading(BaseModel):
    """
    Single sensor reading — 46 fields exactly matching the training feature set.
    Raw sensor values must be strictly positive (> 0).
    """

    # -- Raw sensor readings ------------------------------------------------
    net_load_mw: float = Field(..., gt=0, description="Net load in MW")
    steam_temp_c: float = Field(..., gt=0, description="Steam temperature °C")
    steam_pressure_mpa: float = Field(..., gt=0, description="Steam pressure MPa")
    coal_flow_th: float = Field(..., gt=0, description="Coal flow t/h")
    flue_gas_temp_c: float = Field(..., gt=0, description="Flue gas temperature °C")
    boiler_eff_pct: float = Field(..., gt=0, description="Boiler efficiency %")
    boiler_oxygen_pct: float = Field(..., gt=0, description="Boiler oxygen %")

    # -- Time features -------------------------------------------------------
    hour: int = Field(..., ge=0, le=23, description="Hour of day (0–23)")
    day: int = Field(..., ge=1, le=31, description="Day of month (1–31)")
    month: int = Field(..., ge=1, le=12, description="Month (1–12)")
    weekday: int = Field(..., ge=0, le=6, description="Weekday (0=Mon … 6=Sun)")

    # -- Shift ---------------------------------------------------------------
    shift: Literal["A", "B", "C"] = Field(..., description="Operational shift")

    # -- Engineered features — rolling / moving statistics ------------------
    steam_temp_c_rolling_mean: float
    steam_temp_c_rolling_std: float
    steam_temp_c_moving_avg: float
    steam_temp_c_moving_std: float

    steam_pressure_mpa_rolling_mean: float
    steam_pressure_mpa_rolling_std: float
    steam_pressure_mpa_moving_avg: float
    steam_pressure_mpa_moving_std: float

    net_load_mw_rolling_mean: float
    net_load_mw_rolling_std: float
    net_load_mw_moving_avg: float
    net_load_mw_moving_std: float

    boiler_eff_pct_rolling_mean: float
    boiler_eff_pct_rolling_std: float
    boiler_eff_pct_moving_avg: float
    boiler_eff_pct_moving_std: float

    # -- Engineered features — delta / ratio --------------------------------
    temperature_change: float
    pressure_change: float
    load_change: float
    energy_per_ton_coal: float
    boiler_efficiency_ratio: float
    pressure_to_temp_ratio: float

    # -- Engineered features — z-scores & deltas ----------------------------
    steam_temp_c_zscore: float
    steam_temp_c_rolling_zscore: float
    steam_temp_c_delta_from_rolling_mean: float

    steam_pressure_mpa_zscore: float
    steam_pressure_mpa_rolling_zscore: float
    steam_pressure_mpa_delta_from_rolling_mean: float

    boiler_eff_pct_zscore: float
    boiler_eff_pct_rolling_zscore: float
    boiler_eff_pct_delta_from_rolling_mean: float

    boiler_oxygen_pct_zscore: float
    boiler_oxygen_pct_rolling_zscore: float
    boiler_oxygen_pct_delta_from_rolling_mean: float

    model_config = {"json_schema_extra": {"example": {
        "net_load_mw": 120.5,
        "steam_temp_c": 535.0,
        "steam_pressure_mpa": 12.7,
        "coal_flow_th": 45.2,
        "flue_gas_temp_c": 148.0,
        "boiler_eff_pct": 88.3,
        "boiler_oxygen_pct": 3.1,
        "hour": 14,
        "day": 15,
        "month": 6,
        "weekday": 2,
        "shift": "B",
        "steam_temp_c_rolling_mean": 534.0,
        "steam_temp_c_rolling_std": 2.1,
        "steam_temp_c_moving_avg": 533.5,
        "steam_temp_c_moving_std": 1.9,
        "steam_pressure_mpa_rolling_mean": 12.6,
        "steam_pressure_mpa_rolling_std": 0.15,
        "steam_pressure_mpa_moving_avg": 12.65,
        "steam_pressure_mpa_moving_std": 0.12,
        "net_load_mw_rolling_mean": 119.8,
        "net_load_mw_rolling_std": 3.2,
        "net_load_mw_moving_avg": 120.0,
        "net_load_mw_moving_std": 2.8,
        "boiler_eff_pct_rolling_mean": 88.1,
        "boiler_eff_pct_rolling_std": 0.4,
        "boiler_eff_pct_moving_avg": 88.0,
        "boiler_eff_pct_moving_std": 0.5,
        "temperature_change": 0.8,
        "pressure_change": 0.05,
        "load_change": 0.3,
        "energy_per_ton_coal": 2.67,
        "boiler_efficiency_ratio": 1.0,
        "pressure_to_temp_ratio": 0.0237,
        "steam_temp_c_zscore": 0.24,
        "steam_temp_c_rolling_zscore": 0.48,
        "steam_temp_c_delta_from_rolling_mean": 1.0,
        "steam_pressure_mpa_zscore": 0.67,
        "steam_pressure_mpa_rolling_zscore": 0.45,
        "steam_pressure_mpa_delta_from_rolling_mean": 0.1,
        "boiler_eff_pct_zscore": 0.5,
        "boiler_eff_pct_rolling_zscore": 0.5,
        "boiler_eff_pct_delta_from_rolling_mean": 0.2,
        "boiler_oxygen_pct_zscore": -0.3,
        "boiler_oxygen_pct_rolling_zscore": -0.1,
        "boiler_oxygen_pct_delta_from_rolling_mean": -0.05,
    }}}


# ---------------------------------------------------------------------------
# Batch request
# ---------------------------------------------------------------------------


class BatchRequest(BaseModel):
    readings: list[SensorReading] = Field(..., max_length=1000)


# ---------------------------------------------------------------------------
# Prediction responses (unchanged)
# ---------------------------------------------------------------------------


class PredictionResponse(BaseModel):
    prediction: int
    label: str
    anomaly_probability: float
    normal_probability: float
    severity: str
    confidence: str
    timestamp: str


class BatchResponse(BaseModel):
    total: int
    anomaly_count: int
    normal_count: int
    anomaly_rate: float
    alert_count: int
    watch_count: int
    predictions: list[PredictionResponse]


class CSVBatchResponse(BatchResponse):
    filename: str
    processed_at: str


# ---------------------------------------------------------------------------
# Model metadata (unchanged)
# ---------------------------------------------------------------------------


class ModelInfo(BaseModel):
    model_name: str
    model_type: str
    n_features: int
    feature_names: list[str]
    classes: list[int]
    class_labels: dict[str, str]
    test_f1: float
    test_roc_auc: float
    trained_on: str
    loaded_at: str
    artefacts: dict[str, bool]


# ---------------------------------------------------------------------------
# Health (unchanged)
# ---------------------------------------------------------------------------


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    uptime_seconds: float
    database_connected: bool


# ---------------------------------------------------------------------------
# Auth — updated to include full_name in TokenResponse
# ---------------------------------------------------------------------------


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    full_name: str
    expires_in: int


# ---------------------------------------------------------------------------
# Access logs (new)
# ---------------------------------------------------------------------------


class AccessLogEntry(BaseModel):
    id: int
    timestamp: str
    username: str
    role: str
    action: str
    endpoint: str
    method: str
    status_code: int
    ip_address: str | None
    details: str | None
