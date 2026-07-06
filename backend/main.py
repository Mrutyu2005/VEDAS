"""
main.py
-------
FastAPI application entry-point for the CPP Anomaly Detection system.

Startup order:
  1. Load ML artefacts via predictor.load()
  2. Initialise the SQLite database via init_db()
     (creates tables and seeds admin/operator users automatically)
  3. Record app_start_time

Middleware execution order (outermost → innermost):
  access_log_middleware  — DB audit trail (every request)
  log_requests           — console timing log
"""

from __future__ import annotations

import asyncio
import io
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone, timedelta
from typing import Annotated, Any
import time


import aiosqlite
import pandas as pd
from fastapi import (
    BackgroundTasks,
    Depends,
    FastAPI,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    UploadFile,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse

from alerts import trigger_alerts
from auth import (
    ACCESS_TOKEN_EXPIRE_HOURS,
    authenticate_user,
    create_access_token,
    decode_token_silent,
    get_current_user,
    require_admin,
)
from database import (
    DB_PATH,
    export_access_logs_csv,
    export_to_csv,
    get_access_logs,
    get_recent_predictions,
    get_summary_stats,
    init_db,
    log_access,
    log_prediction,
)
from predictor import predictor
from schemas import (
    AccessLogEntry,
    BatchRequest,
    BatchResponse,
    CSVBatchResponse,
    HealthResponse,
    LoginRequest,
    ModelInfo,
    PredictionResponse,
    SensorReading,
    TokenResponse,
)

# ---------------------------------------------------------------------------
# Logging configuration
# ---------------------------------------------------------------------------

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%dT%H:%M:%S",
)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Application start time (set during lifespan startup)
# ---------------------------------------------------------------------------

app_start_time: datetime = datetime.now(timezone.utc)

# ---------------------------------------------------------------------------
# Path → action mapping for the audit log
# ---------------------------------------------------------------------------

_PATH_ACTION: dict[str, str] = {
    "/auth/login":          "LOGIN",
    "/health":              "HEALTH_CHECK",
    "/predict":             "SINGLE_PREDICT",
    "/predict/batch":       "BATCH_PREDICT",
    "/predict/csv":         "CSV_PREDICT",
    "/history":             "VIEW_HISTORY",
    "/history/export":      "EXPORT_HISTORY",
    "/stats":               "VIEW_STATS",
    "/model/info":          "VIEW_MODEL_INFO",
    "/access-logs":         "VIEW_ACCESS_LOGS",
    "/access-logs/export":  "EXPORT_ACCESS_LOGS",
}


def _path_to_action(path: str) -> str:
    return _PATH_ACTION.get(path, "OTHER")


# ---------------------------------------------------------------------------
# Lifespan
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    global app_start_time

    logger.info("Starting CPP Anomaly Detection API …")

    predictor.load("models")
    logger.info("Model artefacts loaded successfully.")

    await init_db()
    logger.info("Database ready.")

    app_start_time = datetime.now(timezone.utc)
    logger.info("Application startup complete.")

    yield

    logger.info("CPP Anomaly Detection API shutting down.")


# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------

app = FastAPI(
    title="CPP Anomaly Detection API",
    description=(
        "Energy Anomaly Detection and Predictive Maintenance system "
        "for the Coal-Based Captive Power Plant at "
        "Hindalco Hirakud Smelter and Power Plant, Sambalpur."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Middleware 1 — Console request timing log
# ---------------------------------------------------------------------------


@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    duration_ms = round((time.perf_counter() - start) * 1000, 2)
    logger.info(
        "%s %s → %d  [%.1f ms]",
        request.method,
        request.url.path,
        response.status_code,
        duration_ms,
    )
    return response


# ---------------------------------------------------------------------------
# Middleware 2 — DB audit trail (access_logs table)
# ---------------------------------------------------------------------------


@app.middleware("http")
async def access_log_middleware(request: Request, call_next):
    """
    Log every request to the access_logs table after the response is sent.
    Never adds latency — DB write is fire-and-forget via asyncio.create_task.
    """
    response = await call_next(request)

    # Resolve client IP
    ip = request.client.host if request.client else "unknown"

    # Decode identity from the Authorization header (never raise)
    username = "anonymous"
    role = "none"
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        payload = decode_token_silent(auth_header[7:])
        if payload:
            username = payload.get("sub", "anonymous")
            role = payload.get("role", "none")

    action = _path_to_action(request.url.path)

    # Fire-and-forget — do not await so the response is never delayed
    asyncio.create_task(
        log_access(
            username=username,
            role=role,
            action=action,
            endpoint=request.url.path,
            method=request.method,
            status_code=response.status_code,
            ip_address=ip,
        )
    )

    return response


# ---------------------------------------------------------------------------
# Exception handlers
# ---------------------------------------------------------------------------


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(
        "Unhandled exception on %s %s: %s", request.method, request.url.path, exc
    )
    return JSONResponse(
        status_code=500,
        content={"error": "Internal server error", "detail": str(exc)},
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": exc.detail},
    )


# ---------------------------------------------------------------------------
# Helper — build BatchResponse dict from prediction list
# ---------------------------------------------------------------------------


def _build_batch_response(predictions: list[dict]) -> dict[str, Any]:
    total = len(predictions)
    anomaly_count = sum(1 for p in predictions if p["prediction"] == 1)
    alert_count = sum(1 for p in predictions if p["severity"] == "Alert")
    watch_count = sum(1 for p in predictions if p["severity"] == "Watch")
    return {
        "total": total,
        "anomaly_count": anomaly_count,
        "normal_count": total - anomaly_count,
        "anomaly_rate": round(anomaly_count / total, 4) if total else 0.0,
        "alert_count": alert_count,
        "watch_count": watch_count,
        "predictions": predictions,
    }


# ===========================================================================
# Routes
# ===========================================================================

# ---------------------------------------------------------------------------
# Root
# ---------------------------------------------------------------------------


@app.get("/", tags=["Root"])
async def root() -> dict:
    return {
        "name": "CPP Anomaly Detection API",
        "version": "1.0.0",
        "plant": "Hindalco Hirakud CPP",
        "docs": "/docs",
    }


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------


@app.get("/health", response_model=HealthResponse, tags=["Health"])
async def health() -> HealthResponse:
    uptime = (datetime.now(timezone.utc) - app_start_time).total_seconds()
    db_ok = True
    try:
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("SELECT 1")
    except Exception:
        db_ok = False

    return HealthResponse(
        status="ok",
        model_loaded=predictor.is_loaded(),
        uptime_seconds=round(uptime, 2),
        database_connected=db_ok,
    )


# ---------------------------------------------------------------------------
# Auth — login
# ---------------------------------------------------------------------------


@app.post("/auth/login", response_model=TokenResponse, tags=["Auth"])
async def login(
    body: LoginRequest,
    request: Request,
    background_tasks: BackgroundTasks,
) -> TokenResponse:
    ip = request.client.host if request.client else "unknown"
    user = await authenticate_user(body.username, body.password)

    if user is None:
        # Await directly — BackgroundTasks don't run when HTTPException is raised
        await log_access(
            username=body.username,
            role="none",
            action="LOGIN_FAILED",
            endpoint="/auth/login",
            method="POST",
            status_code=401,
            ip_address=ip,
            details="Bad credentials",
        )
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password.",
        )

    token = create_access_token({"sub": user["username"], "role": user["role"]})

    background_tasks.add_task(
        log_access,
        user["username"], user["role"], "LOGIN_SUCCESS",
        "/auth/login", "POST", 200, ip, f"Role: {user['role']}",
    )

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        role=user["role"],
        full_name=user["full_name"],
        expires_in=ACCESS_TOKEN_EXPIRE_HOURS * 3600,
    )


# ---------------------------------------------------------------------------
# Single prediction
# ---------------------------------------------------------------------------


@app.post("/predict", response_model=PredictionResponse, tags=["Prediction"])
async def predict_single(
    reading: SensorReading,
    background_tasks: BackgroundTasks,
    current_user: Annotated[dict, Depends(get_current_user)],
) -> PredictionResponse:
    raw = reading.model_dump()
    result = await predictor.predict_single(raw)

    background_tasks.add_task(log_prediction, result, raw, "single")

    if result["severity"] in ("Alert", "Watch"):
        background_tasks.add_task(trigger_alerts, result, raw)

    return PredictionResponse(**result)


# ---------------------------------------------------------------------------
# Batch prediction
# ---------------------------------------------------------------------------


@app.post("/predict/batch", response_model=BatchResponse, tags=["Prediction"])
async def predict_batch(
    body: BatchRequest,
    background_tasks: BackgroundTasks,
    current_user: Annotated[dict, Depends(get_current_user)],
) -> BatchResponse:
    records = [r.model_dump() for r in body.readings]
    predictions = await predictor.predict_batch(records)

    for result, raw in zip(predictions, records):
        background_tasks.add_task(log_prediction, result, raw, "batch")
        if result["severity"] in ("Alert", "Watch"):
            background_tasks.add_task(trigger_alerts, result, raw)

    return BatchResponse(**_build_batch_response(predictions))


# ---------------------------------------------------------------------------
# CSV prediction — admin only
# ---------------------------------------------------------------------------


@app.post("/predict/csv", response_model=CSVBatchResponse, tags=["Prediction"])
async def predict_csv(
    background_tasks: BackgroundTasks,
    current_user: Annotated[dict, Depends(require_admin)],
    file: UploadFile = File(...),
) -> CSVBatchResponse:
    filename = file.filename or ""
    contents = await file.read()

    if filename.endswith((".xlsx", ".xls")):
        try:
            df = pd.read_excel(io.BytesIO(contents))
        except Exception as e:
            raise HTTPException(
                status_code=422,
                detail={"error": "Cannot read Excel file", "detail": str(e)},
            )
    elif filename.endswith(".csv"):
        try:
            df = pd.read_csv(io.BytesIO(contents))
        except Exception as e:
            raise HTTPException(
                status_code=422,
                detail={"error": "Cannot read CSV file", "detail": str(e)},
            )
    else:
        raise HTTPException(
            status_code=422,
            detail={"error": "Unsupported file type", "detail": "Only CSV and Excel files accepted"},
        )

    missing = [col for col in predictor.feature_columns if col not in df.columns]
    if missing:
        raise HTTPException(
            status_code=422,
            detail={"error": "Missing columns", "missing": missing},
        )

    records = df.to_dict(orient="records")
    predictions = await predictor.predict_batch(records)

    for result, raw in zip(predictions, records):
        background_tasks.add_task(log_prediction, result, raw, "csv")
        if result["severity"] in ("Alert", "Watch"):
            background_tasks.add_task(trigger_alerts, result, raw)

    batch = _build_batch_response(predictions)
    batch["filename"] = filename or "upload.csv"
    batch["processed_at"] = datetime.now(timezone.utc).isoformat()

    return CSVBatchResponse(**batch)


# ---------------------------------------------------------------------------
# History
# ---------------------------------------------------------------------------


@app.get("/history", tags=["History"])
async def history(
    current_user: Annotated[dict, Depends(get_current_user)],
    limit: int = Query(default=100, ge=1, le=1000),
    severity: str | None = Query(default=None),
    start_date: str | None = Query(default=None, description="YYYY-MM-DD"),
    end_date: str | None = Query(default=None, description="YYYY-MM-DD"),
) -> list[dict]:
    return await get_recent_predictions(
        limit=limit,
        severity=severity,
        start_date=start_date,
        end_date=end_date,
    )


# ---------------------------------------------------------------------------
# Stats
# ---------------------------------------------------------------------------


@app.get("/stats", tags=["Statistics"])
async def stats(
    current_user: Annotated[dict, Depends(get_current_user)],
) -> dict:
    return await get_summary_stats()


# ---------------------------------------------------------------------------
# Prediction history CSV export — admin only
# ---------------------------------------------------------------------------


@app.get("/history/export", tags=["History"])
async def export_history(
    current_user: Annotated[dict, Depends(require_admin)],
    start_date: str | None = Query(default=None, description="YYYY-MM-DD"),
    end_date: str | None = Query(default=None, description="YYYY-MM-DD"),
) -> StreamingResponse:
    csv_content = await export_to_csv(start_date=start_date, end_date=end_date)
    return StreamingResponse(
        iter([csv_content]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=predictions_export.csv"},
    )


# ---------------------------------------------------------------------------
# Model info — admin only
# ---------------------------------------------------------------------------


@app.get("/model/info", response_model=ModelInfo, tags=["Model"])
async def model_info(
    current_user: Annotated[dict, Depends(require_admin)],
) -> ModelInfo:
    model = predictor.model
    return ModelInfo(
        model_name=type(model).__name__,
        model_type="LightGBM",
        n_features=len(predictor.feature_columns) if predictor.feature_columns is not None else 0,
        feature_names=list(predictor.feature_columns) if predictor.feature_columns is not None else [],
        classes=[0, 1],
        class_labels={"0": "Normal", "1": "Anomaly"},
        test_f1=0.9997,
        test_roc_auc=1.0,
        trained_on="40000 rows, balanced dataset",
        loaded_at=predictor.loaded_at.isoformat() if predictor.loaded_at else "",
        artefacts={
            "model": predictor.model is not None,
            "scaler": predictor.scaler is not None,
            "label_encoder": predictor.label_encoder is not None,
            "feature_columns": predictor.feature_columns is not None,
        },
    )


# ---------------------------------------------------------------------------
# Access logs — admin only
# ---------------------------------------------------------------------------


@app.get("/access-logs", response_model=list[AccessLogEntry], tags=["Audit"])
async def access_logs(
    current_user: Annotated[dict, Depends(require_admin)],
    limit: int = Query(default=200, ge=1, le=1000),
    username: str | None = Query(default=None),
    start_date: str | None = Query(default=None, description="YYYY-MM-DD"),
    end_date: str | None = Query(default=None, description="YYYY-MM-DD"),
) -> list[dict]:
    return await get_access_logs(
        limit=limit,
        username=username,
        start_date=start_date,
        end_date=end_date,
    )


# ---------------------------------------------------------------------------
# Access logs CSV export — admin only
# ---------------------------------------------------------------------------


@app.get("/access-logs/export", tags=["Audit"])
async def export_access_logs(
    current_user: Annotated[dict, Depends(require_admin)],
    start_date: str | None = Query(default=None, description="YYYY-MM-DD"),
    end_date: str | None = Query(default=None, description="YYYY-MM-DD"),
) -> StreamingResponse:
    csv_content = await export_access_logs_csv(
        start_date=start_date, end_date=end_date
    )
    return StreamingResponse(
        iter([csv_content]),
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=access_logs_export.csv"
        },
    )


# ---------------------------------------------------------------------------
# Data Resampling — admin only
# ---------------------------------------------------------------------------


@app.post("/data/resample", tags=["Data"])
async def resample_data(
    current_user: Annotated[dict, Depends(require_admin)],
    file: UploadFile = File(...),
    frequency: str = Form("1H"),
) -> dict:
    import numpy as np
    filename = file.filename or ""
    contents = await file.read()

    if filename.endswith((".xlsx", ".xls")):
        try:
            df = pd.read_excel(io.BytesIO(contents))
        except Exception as e:
            raise HTTPException(
                status_code=422,
                detail={"error": "Unsupported file type", "detail": f"Failed to read Excel: {e}"},
            )
    elif filename.endswith(".csv"):
        try:
            df = pd.read_csv(io.BytesIO(contents))
        except Exception as e:
            raise HTTPException(
                status_code=422,
                detail={"error": "Unsupported file type", "detail": f"Failed to read CSV: {e}"},
            )
    else:
        raise HTTPException(
            status_code=422,
            detail={"error": "Unsupported file type", "detail": "Only CSV and Excel files accepted"},
        )

    ts_col = None
    for col in df.columns:
        if str(col).lower() == "timestamp":
            ts_col = col
            break

    if not ts_col:
        raise HTTPException(
            status_code=422,
            detail={"error": "Cannot parse timestamp column"},
        )

    original_rows = len(df)

    try:
        df[ts_col] = pd.to_datetime(df[ts_col])
    except Exception:
        raise HTTPException(
            status_code=422,
            detail={"error": "Cannot parse timestamp column"},
        )

    sensor_cols = [
        "net_load_mw", "steam_temp_c", "steam_pressure_mpa", "coal_flow_th",
        "flue_gas_temp_c", "boiler_eff_pct", "boiler_oxygen_pct"
    ]
    present_sensors = [col for col in sensor_cols if col in df.columns]

    df = df.set_index(ts_col)

    try:
        df_sensors = df[present_sensors]
        resampled_df = df_sensors.resample(frequency).mean()
    except Exception as e:
        raise HTTPException(
            status_code=422,
            detail={"error": "Resampling failed", "detail": str(e)},
        )

    if present_sensors:
        resampled_df = resampled_df.dropna(subset=present_sensors, how="all")

    resampled_df = resampled_df.reset_index()
    resampled_df = resampled_df.rename(columns={ts_col: "timestamp"})
    resampled_df["timestamp"] = resampled_df["timestamp"].dt.strftime("%Y-%m-%d %H:%M:%S")

    for col in resampled_df.select_dtypes(include=["float"]).columns:
        resampled_df[col] = resampled_df[col].round(4)

    # Fill NaNs with None for JSON compatibility
    resampled_df = resampled_df.replace({np.nan: None})

    res_rows = len(resampled_df)
    interval_text = "hourly" if frequency == "1H" else "daily"

    return {
        "frequency": frequency,
        "original_rows": original_rows,
        "resampled_rows": res_rows,
        "columns": list(resampled_df.columns),
        "preview": resampled_df.head(10).to_dict(orient="records"),
        "message": f"Data resampled to {interval_text} intervals. {res_rows} rows returned."
    }


# ---------------------------------------------------------------------------
# Sample Dataset Download — any authenticated user
# ---------------------------------------------------------------------------


@app.get("/data/sample", tags=["Data"])
async def get_sample_data(
    current_user: Annotated[dict, Depends(get_current_user)],
) -> StreamingResponse:
    import os
    if os.path.exists("custom_sample.csv"):
        def iterfile():
            with open("custom_sample.csv", mode="rb") as file_like:
                yield from file_like
        return StreamingResponse(
            iterfile(),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=custom_sample.csv"},
        )

    import numpy as np
    rng = np.random.default_rng(42)

    timestamps = pd.date_range(start="2024-01-01 00:00:00", periods=100, freq="h")

    net_load_mw = rng.normal(loc=280.0, scale=6.0, size=100)
    net_load_mw = np.clip(net_load_mw, 255.0, 295.0)

    steam_temp_c = rng.normal(loc=567.0, scale=2.5, size=100)
    steam_temp_c = np.clip(steam_temp_c, 553.0, 575.0)

    steam_pressure_mpa = rng.normal(loc=14.5, scale=0.36, size=100)
    steam_pressure_mpa = np.clip(steam_pressure_mpa, 12.7, 15.7)

    coal_flow_th = rng.normal(loc=172.0, scale=6.0, size=100)
    coal_flow_th = np.clip(coal_flow_th, 137.0, 191.0)

    flue_gas_temp_c = rng.normal(loc=125.0, scale=5.0, size=100)
    flue_gas_temp_c = np.clip(flue_gas_temp_c, 112.0, 149.0)

    boiler_eff_pct = rng.normal(loc=92.8, scale=1.0, size=100)
    boiler_eff_pct = np.clip(boiler_eff_pct, 88.9, 93.9)

    boiler_oxygen_pct = rng.normal(loc=4.95, scale=0.63, size=100)
    boiler_oxygen_pct = np.clip(boiler_oxygen_pct, 2.1, 7.4)

    shifts = ["A", "B", "C"]
    shift_col = [shifts[i % 3] for i in range(100)]

    df = pd.DataFrame({
        "timestamp": timestamps.strftime("%Y-%m-%d %H:%M:%S"),
        "net_load_mw": net_load_mw,
        "steam_temp_c": steam_temp_c,
        "steam_pressure_mpa": steam_pressure_mpa,
        "coal_flow_th": coal_flow_th,
        "flue_gas_temp_c": flue_gas_temp_c,
        "boiler_eff_pct": boiler_eff_pct,
        "boiler_oxygen_pct": boiler_oxygen_pct,
        "shift": shift_col,
        "hour": timestamps.hour,
        "day": timestamps.day,
        "month": timestamps.month,
        "weekday": timestamps.weekday
    })

    # Compute engineered features
    for col in ["steam_temp_c", "steam_pressure_mpa", "net_load_mw", "boiler_eff_pct"]:
        mean_val = df[col].mean()
        std_val = df[col].std() or 1.0

        df[f"{col}_rolling_mean"] = df[col].rolling(3).mean().fillna(mean_val)
        df[f"{col}_rolling_std"] = df[col].rolling(3).std().fillna(df[col].rolling(3).std().mean() or std_val)
        df[f"{col}_moving_avg"] = df[col].rolling(5).mean().fillna(mean_val)
        df[f"{col}_moving_std"] = df[col].rolling(5).std().fillna(df[col].rolling(5).std().mean() or std_val)

    df["temperature_change"] = df["steam_temp_c"] - df["steam_temp_c_rolling_mean"]
    df["pressure_change"] = df["steam_pressure_mpa"] - df["steam_pressure_mpa_rolling_mean"]
    df["load_change"] = df["net_load_mw"] - df["net_load_mw_rolling_mean"]
    df["energy_per_ton_coal"] = df["net_load_mw"] / df["coal_flow_th"]
    df["boiler_efficiency_ratio"] = df["boiler_eff_pct"] / df["boiler_eff_pct_rolling_mean"]
    df["pressure_to_temp_ratio"] = df["steam_pressure_mpa"] / df["steam_temp_c"]

    for col in ["steam_temp_c", "steam_pressure_mpa", "boiler_eff_pct"]:
        mean_val = df[col].mean()
        std_val = df[col].std() or 1.0
        df[f"{col}_zscore"] = (df[col] - mean_val) / std_val
        df[f"{col}_rolling_zscore"] = (df[col] - df[f"{col}_rolling_mean"]) / df[f"{col}_rolling_std"].replace(0, 1.0)
        df[f"{col}_delta_from_rolling_mean"] = df[col] - df[f"{col}_rolling_mean"]

    # Boiler oxygen zscores
    oxy_mean = df["boiler_oxygen_pct"].mean()
    oxy_std = df["boiler_oxygen_pct"].std() or 1.0
    oxy_rolling_mean = df["boiler_oxygen_pct"].rolling(3).mean().fillna(oxy_mean)
    oxy_rolling_std = df["boiler_oxygen_pct"].rolling(3).std().fillna(df["boiler_oxygen_pct"].rolling(3).std().mean() or oxy_std)
    df["boiler_oxygen_pct_zscore"] = (df["boiler_oxygen_pct"] - oxy_mean) / oxy_std
    df["boiler_oxygen_pct_rolling_zscore"] = (df["boiler_oxygen_pct"] - oxy_rolling_mean) / oxy_rolling_std.replace(0, 1.0)
    df["boiler_oxygen_pct_delta_from_rolling_mean"] = df["boiler_oxygen_pct"] - oxy_rolling_mean

    csv_data = df.to_csv(index=False)
    return StreamingResponse(
        iter([csv_data]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=sample_plant_data.csv"},
    )

@app.post("/data/sample/upload", tags=["Data"])
async def upload_sample_data(
    file: UploadFile = File(...),
    current_user: Annotated[dict, Depends(get_current_user)] = None,
):
    if current_user and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    content = await file.read()
    with open("custom_sample.csv", "wb") as f:
        f.write(content)
    return {"message": "Custom sample dataset uploaded successfully."}


# ---------------------------------------------------------------------------
# Alert Settings — admin only
# ---------------------------------------------------------------------------


@app.get("/settings", tags=["Settings"])
async def get_settings(
    current_user: Annotated[dict, Depends(require_admin)],
) -> dict:
    from database import get_all_settings
    return await get_all_settings()


from pydantic import BaseModel
class UpdateSettingsRequest(BaseModel):
    alert_threshold: str | None = None
    watch_threshold: str | None = None
    email_alerts_enabled: str | None = None
    slack_alerts_enabled: str | None = None


@app.put("/settings", tags=["Settings"])
async def update_settings(
    body: UpdateSettingsRequest,
    current_user: Annotated[dict, Depends(require_admin)],
) -> dict:
    from database import update_setting, get_all_settings
    import alerts

    settings_dict = body.model_dump(exclude_unset=True)
    for key, val in settings_dict.items():
        if val is not None:
            await update_setting(key, str(val), current_user["username"])

    updated = await get_all_settings()

    if "alert_threshold" in updated:
        try:
            alerts.ALERT_THRESHOLD = float(updated["alert_threshold"])
        except ValueError:
            pass

    return updated


# ---------------------------------------------------------------------------
# In-app notifications polling — any authenticated user
# ---------------------------------------------------------------------------


@app.get("/alerts/recent", tags=["Alerts"])
async def get_recent_alerts_polling(
    current_user: Annotated[dict, Depends(get_current_user)],
) -> dict:
    from database import DB_PATH
    import aiosqlite
    from datetime import datetime, timedelta

    since_60m = (datetime.utcnow() - timedelta(minutes=60)).isoformat()

    try:
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            async with db.execute(
                """
                SELECT * FROM predictions
                WHERE timestamp >= ? AND severity IN ('Alert', 'Watch')
                ORDER BY timestamp DESC LIMIT 20
                """,
                (since_60m,)
            ) as cur:
                rows = await cur.fetchall()
                alerts_list = [dict(row) for row in rows]
    except Exception as e:
        logger.error("Failed to query recent alerts: %s", e)
        alerts_list = []

    count = len(alerts_list)
    return {
        "count": count,
        "unread": count,
        "alerts": alerts_list
    }


# ---------------------------------------------------------------------------
# Report export — admin only
# ---------------------------------------------------------------------------


@app.get("/reports/excel", tags=["Reports"])
async def get_excel_report(
    current_user: Annotated[dict, Depends(require_admin)],
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
) -> StreamingResponse:
    from database import DB_PATH
    import aiosqlite
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill
    from openpyxl.utils import get_column_letter

    query = "SELECT * FROM predictions WHERE 1=1"
    params = []
    if start_date:
        query += " AND timestamp >= ?"
        params.append(start_date)
    if end_date:
        end_dt = (datetime.fromisoformat(end_date) + timedelta(days=1)).isoformat()
        query += " AND timestamp < ?"
        params.append(end_dt)
    query += " ORDER BY id ASC"

    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(query, params) as cur:
            rows = await cur.fetchall()
            predictions = [dict(row) for row in rows]

    wb = Workbook()

    # Sheet 1: Predictions
    ws1 = wb.active
    ws1.title = "Predictions"

    if predictions:
        headers = list(predictions[0].keys())
    else:
        headers = ["id", "timestamp", "prediction", "label", "severity", "confidence", "anomaly_probability", "normal_probability"]

    ws1.append(headers)
    for pred in predictions:
        ws1.append([pred.get(h) for h in headers])

    # Style header row
    header_font = Font(bold=True)
    header_fill = PatternFill(start_color="DDEEFF", end_color="DDEEFF", fill_type="solid")
    for col_num in range(1, len(headers) + 1):
        cell = ws1.cell(row=1, column=col_num)
        cell.font = header_font
        cell.fill = header_fill

    # Auto-fit columns
    for col in ws1.columns:
        max_len = max(len(str(cell.value or '')) for cell in col)
        col_letter = get_column_letter(col[0].column)
        ws1.column_dimensions[col_letter].width = max(max_len + 3, 10)

    # Sheet 2: Summary
    ws2 = wb.create_sheet(title="Summary")
    ws2.column_dimensions["A"].width = 25
    ws2.column_dimensions["B"].width = 30

    total = len(predictions)
    anomalies = sum(1 for p in predictions if p.get("prediction") == 1)
    alerts_cnt = sum(1 for p in predictions if p.get("severity") == "Alert")
    watches_cnt = sum(1 for p in predictions if p.get("severity") == "Watch")
    normals = total - anomalies
    rate = f"{(anomalies / total * 100):.2f}%" if total > 0 else "0.00%"

    date_range_str = f"{start_date} to {end_date}" if (start_date and end_date) else (f"Since {start_date}" if start_date else (f"Until {end_date}" if end_date else "All time"))

    ws2.append(["CPP Anomaly Detection Report"])
    ws2.cell(row=1, column=1).font = Font(bold=True, size=14)
    ws2.append([])
    ws2.append(["Plant", "Hindalco Hirakud CPP"])
    ws2.append(["Generated", datetime.now().strftime("%Y-%m-%d %H:%M:%S")])
    ws2.append(["Date Range", date_range_str])
    ws2.append([])
    ws2.append(["Total Predictions", total])
    ws2.append(["Anomaly Count", anomalies])
    ws2.append(["Alert Count", alerts_cnt])
    ws2.append(["Watch Count", watches_cnt])
    ws2.append(["Normal Count", normals])
    ws2.append(["Anomaly Rate", rate])

    for row_idx in range(3, 13):
        if row_idx != 6:
            ws2.cell(row=row_idx, column=1).font = Font(bold=True)

    out = io.BytesIO()
    wb.save(out)
    out.seek(0)

    filename_date = datetime.now().strftime("%Y%m%d_%H%M%S")
    return StreamingResponse(
        out,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=cpp_report_{filename_date}.xlsx"}
    )


@app.get("/reports/pdf", tags=["Reports"])
async def get_pdf_report(
    current_user: Annotated[dict, Depends(require_admin)],
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
) -> StreamingResponse:
    from database import DB_PATH
    import aiosqlite
    from reportlab.lib.pagesizes import letter
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib import colors
    from reportlab.pdfgen import canvas

    query = "SELECT * FROM predictions WHERE 1=1"
    params = []
    if start_date:
        query += " AND timestamp >= ?"
        params.append(start_date)
    if end_date:
        end_dt = (datetime.fromisoformat(end_date) + timedelta(days=1)).isoformat()
        query += " AND timestamp < ?"
        params.append(end_dt)
    query += " ORDER BY id ASC"

    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(query, params) as cur:
            rows = await cur.fetchall()
            predictions = [dict(row) for row in rows]

    total = len(predictions)
    anomalies = sum(1 for p in predictions if p.get("prediction") == 1)
    alerts_cnt = sum(1 for p in predictions if p.get("severity") == "Alert")
    watches_cnt = sum(1 for p in predictions if p.get("severity") == "Watch")
    normals = total - anomalies
    rate = f"{(anomalies / total * 100):.2f}%" if total > 0 else "0.00%"
    date_range_str = f"{start_date} to {end_date}" if (start_date and end_date) else (f"Since {start_date}" if start_date else (f"Until {end_date}" if end_date else "All time"))

    class NumberedCanvas(canvas.Canvas):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            self._saved_page_states = []

        def showPage(self):
            self._saved_page_states.append(dict(self.__dict__))
            self._startPage()

        def save(self):
            num_pages = len(self._saved_page_states)
            for state in self._saved_page_states:
                self.__dict__.update(state)
                self.draw_page_number(num_pages)
                super().showPage()
            super().save()

        def draw_page_number(self, page_count):
            self.saveState()
            self.setFont("Helvetica", 9)
            self.setFillColor(colors.HexColor("#555555"))
            self.drawString(54, 750, "CPP Anomaly Detection System — Hindalco Hirakud")
            self.setStrokeColor(colors.HexColor("#DDDDDD"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)

            page_text = f"Page {self._pageNumber} of {page_count}"
            self.drawRightString(558, 40, page_text)
            self.drawString(54, 40, "CONFIDENTIAL — FOR INTERNAL USE ONLY")
            self.line(54, 52, 558, 52)
            self.restoreState()

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=72,
        bottomMargin=72
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=24,
        leading=28,
        textColor=colors.HexColor("#1F429C"),
        spaceAfter=15
    )
    subtitle_style = ParagraphStyle(
        "DocSub",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#555555"),
        spaceAfter=25
    )
    section_title = ParagraphStyle(
        "SecTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=14,
        leading=18,
        textColor=colors.HexColor("#AC1618"),
        spaceAfter=10,
        spaceBefore=15
    )

    story = []

    story.append(Paragraph("CPP Anomaly Detection Report", title_style))
    story.append(Paragraph("Plant: Hindalco Hirakud CPP", subtitle_style))
    story.append(Spacer(1, 15))

    summary_data = [
        ["Metric", "Value"],
        ["Generated At", datetime.now().strftime("%Y-%m-%d %H:%M:%S")],
        ["Date Range", date_range_str],
        ["Total Predictions", str(total)],
        ["Normal Count", str(normals)],
        ["Anomaly Count", str(anomalies)],
        ["Alert Count", str(alerts_cnt)],
        ["Watch Count", str(watches_cnt)],
        ["Anomaly Rate", rate]
    ]

    summary_table = Table(summary_data, colWidths=[200, 300])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (1, 0), colors.HexColor("#DDEEFF")),
        ('TEXTCOLOR', (0, 0), (1, 0), colors.HexColor("#1F429C")),
        ('FONTNAME', (0, 0), (1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (1, 0), 11),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#DDDDDD")),
        ('FONTNAME', (0, 1), (0, -1), 'Helvetica-Bold'),
        ('ALIGN', (1, 1), (1, -1), 'LEFT'),
    ]))

    story.append(Paragraph("Executive Summary", section_title))
    story.append(summary_table)

    story.append(PageBreak())

    story.append(Paragraph("Detailed Predictions Log", section_title))

    table_headers = ["Timestamp", "Label", "Severity", "Anomaly Prob", "Boiler Eff", "Shift"]
    table_rows = [table_headers]

    for pred in predictions:
        eff_val = f"{pred.get('boiler_eff_pct'):.2f}%" if pred.get('boiler_eff_pct') is not None else "N/A"
        prob_val = f"{(pred.get('anomaly_probability', 0.0) * 100):.2f}%"
        table_rows.append([
            str(pred.get("timestamp"))[:19],
            str(pred.get("label")),
            str(pred.get("severity")),
            prob_val,
            eff_val,
            str(pred.get("shift") or "N/A")
        ])

    t_style = [
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#DDEEFF")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor("#1F429C")),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#EEEEEE")),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
    ]

    for r_idx in range(1, len(table_rows)):
        bg_color = colors.HexColor("#FFFFFF") if r_idx % 2 == 1 else colors.HexColor("#F9F9F9")
        t_style.append(('BACKGROUND', (0, r_idx), (-1, r_idx), bg_color))

    pred_table = Table(table_rows, colWidths=[130, 70, 70, 90, 80, 60], repeatRows=1)
    pred_table.setStyle(TableStyle(t_style))
    story.append(pred_table)

    doc.build(story, canvasmaker=NumberedCanvas)
    buffer.seek(0)

    filename_date = datetime.now().strftime("%Y%m%d_%H%M%S")
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=cpp_report_{filename_date}.pdf"}
    )

