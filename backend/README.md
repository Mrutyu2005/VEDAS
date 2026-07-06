# CPP Anomaly Detection API

**Energy Anomaly Detection and Predictive Maintenance**  
Hindalco Hirakud Smelter and Power Plant, Sambalpur  
Coal-Based Captive Power Plant (CPP) — Internship Project

---

## Project Structure

```
backend/
├── main.py                  # FastAPI app (routes, middleware, lifespan)
├── schemas.py               # Pydantic v2 request / response models (46 fields)
├── predictor.py             # ML inference engine (mandatory 7-step sequence)
├── database.py              # Async SQLite layer (aiosqlite)
├── alerts.py                # Email + Slack alerting
├── auth.py                  # JWT authentication, bcrypt passwords, RBAC
├── models/
│   ├── my_perfect_model.pkl # LightGBM classifier
│   ├── my_scaler.pkl        # StandardScaler (fitted on training data)
│   ├── my_label_encoder.pkl # LabelEncoder (shift: A/B/C → 0/1/2)
│   └── my_feature_columns.pkl # Ordered list of 46 feature names
├── predictions.db           # SQLite database (auto-created on startup)
├── .env                     # Environment variables (never commit to git)
├── requirements.txt
└── README.md
```

---

## Setup

### 1. Place the four `.pkl` artefact files

Copy the four model files into the `models/` directory:

```
backend/models/my_perfect_model.pkl
backend/models/my_scaler.pkl
backend/models/my_label_encoder.pkl
backend/models/my_feature_columns.pkl
```

If any file is missing, the application will raise a `RuntimeError` at startup
naming the missing file.

### 2. Configure environment variables

Edit `.env` and fill in your SMTP and Slack credentials if you want alerting:

```env
SECRET_KEY=your-very-long-random-secret-key
ADMIN_USERNAME=admin
ADMIN_PASSWORD=cpp_admin_2024
VIEWER_USERNAME=viewer
VIEWER_PASSWORD=cpp_viewer_2024
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
ALERT_EMAIL_FROM=your@gmail.com
ALERT_EMAIL_TO=recipient@example.com
SMTP_PASSWORD=your-app-password
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
ALERT_THRESHOLD=0.85
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Start the server

```bash
# From inside the backend/ directory
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Interactive docs: http://localhost:8000/docs  
ReDoc:           http://localhost:8000/redoc

---

## Authentication

Two roles are supported:

| Role   | Endpoints                                                          |
|--------|--------------------------------------------------------------------|
| admin  | All endpoints                                                      |
| viewer | `/predict`, `/predict/batch`, `/history`, `/stats`, `/model/info`, `/health` |

### Step 1 — Obtain a token

```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "cpp_admin_2024"}'
```

Response:
```json
{
  "access_token": "eyJ...",
  "token_type": "bearer",
  "role": "admin",
  "expires_in": 28800
}
```

---

## Endpoints

### `GET /`

No auth required.

```bash
curl http://localhost:8000/
```

---

### `GET /health`

No auth required.

```bash
curl http://localhost:8000/health
```

Response:
```json
{
  "status": "ok",
  "model_loaded": true,
  "uptime_seconds": 3600.5,
  "database_connected": true
}
```

---

### `POST /auth/login`

```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "cpp_admin_2024"}'
```

---

### `POST /predict`

Auth required (any role).

```bash
curl -X POST http://localhost:8000/predict \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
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
    "boiler_oxygen_pct_delta_from_rolling_mean": -0.05
  }'
```

Response:
```json
{
  "prediction": 0,
  "label": "Normal",
  "anomaly_probability": 0.0312,
  "normal_probability": 0.9688,
  "severity": "Normal",
  "confidence": "High",
  "timestamp": "2024-01-15T10:30:00"
}
```

---

### `POST /predict/batch`

Auth required (any role). Up to 1 000 readings per request.

```bash
curl -X POST http://localhost:8000/predict/batch \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"readings": [{ ... reading 1 ... }, { ... reading 2 ... }]}'
```

Response:
```json
{
  "total": 2,
  "anomaly_count": 1,
  "normal_count": 1,
  "anomaly_rate": 0.5,
  "alert_count": 1,
  "watch_count": 0,
  "predictions": [...]
}
```

---

### `POST /predict/csv`

Auth required (admin only). Upload a CSV file with all 46 feature columns.

```bash
curl -X POST http://localhost:8000/predict/csv \
  -H "Authorization: Bearer <token>" \
  -F "file=@sensor_data.csv"
```

Response adds `filename` and `processed_at` to the standard BatchResponse.

---

### `GET /history`

Auth required (any role).

```bash
curl "http://localhost:8000/history?limit=50&severity=Alert&start_date=2024-01-01&end_date=2024-01-31" \
  -H "Authorization: Bearer <token>"
```

---

### `GET /stats`

Auth required (any role).

```bash
curl http://localhost:8000/stats \
  -H "Authorization: Bearer <token>"
```

Response:
```json
{
  "total_all_time": 5000,
  "anomaly_all_time": 120,
  "normal_all_time": 4880,
  "anomaly_rate_all_time": 0.024,
  "alert_count_all_time": 45,
  "watch_count_all_time": 75,
  "total_24h": 200,
  "anomaly_24h": 8,
  "normal_24h": 192,
  "anomaly_rate_24h": 0.04,
  "alert_count_24h": 3,
  "watch_count_24h": 5
}
```

---

### `GET /history/export`

Auth required (admin only). Returns a CSV file download.

```bash
curl "http://localhost:8000/history/export?start_date=2024-01-01&end_date=2024-01-31" \
  -H "Authorization: Bearer <token>" \
  -o predictions_export.csv
```

---

### `GET /model/info`

Auth required (admin only).

```bash
curl http://localhost:8000/model/info \
  -H "Authorization: Bearer <token>"
```

Response:
```json
{
  "model_name": "LGBMClassifier",
  "model_type": "LightGBM",
  "n_features": 46,
  "feature_names": ["net_load_mw", "steam_temp_c", ...],
  "classes": [0, 1],
  "class_labels": {"0": "Normal", "1": "Anomaly"},
  "test_f1": 0.9997,
  "test_roc_auc": 1.0,
  "trained_on": "40000 rows, balanced dataset",
  "loaded_at": "2024-01-15T10:00:00",
  "artefacts": {
    "model": true,
    "scaler": true,
    "label_encoder": true,
    "feature_columns": true
  }
}
```

---

## Inference Sequence

Every prediction follows this mandatory 7-step sequence (implemented in
`predictor.py::_prepare`):

1. Build a pandas `DataFrame` from the incoming dict(s)
2. Label-encode the `shift` column (`A/B/C → 0/1/2`) **before** any scaling
3. Reindex to the exact 46-column order from `my_feature_columns.pkl`
4. Apply `StandardScaler.transform()` to the full DataFrame
5. Wrap the scaled numpy array back into a **named** pandas DataFrame
6. Pass the named DataFrame to `predict_proba()` (LightGBM requires feature names)
7. Use probability index `[1]` as the anomaly probability

> **Why the named DataFrame?** LightGBM validates feature names at inference
> time. Passing a plain numpy array causes warnings and may silently produce
> wrong predictions. The scaler is applied because the model was trained on
> scaled data.

---

## Alerting

Alerts fire when `anomaly_probability >= ALERT_THRESHOLD` (default: `0.85`).

- **Email** — HTML table with sensor values sent via SMTP/Gmail
- **Slack** — Structured attachment with colour coding (🔴 Alert, 🟠 Watch)

Both channels are independent; a failure in one does not affect the other.
Set the credentials in `.env` to activate.

---

## Frontend Integration Notes

- All responses are flat JSON with no nesting deeper than two levels
- CORS is open (`*`) — the React dev server on any port will work
- Use `Authorization: Bearer <token>` header for all protected routes
- The token expires in 8 hours (`expires_in` field in the login response)
- Severity values: `"Normal"` | `"Watch"` | `"Alert"`
- Confidence values: `"Low"` | `"Medium"` | `"High"`
- Prediction values: `0` (Normal) | `1` (Anomaly)
