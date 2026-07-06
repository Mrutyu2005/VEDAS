# ⚡ VEDAS: Energy Anomaly Detection & Predictive Maintenance System
### Coal-Based Captive Power Plant (CPP) — Internship Project

![VEDAS Project](https://img.shields.io/badge/Project-VEDAS-blue.svg)
![Frontend](https://img.shields.io/badge/Frontend-React%20%7C%20Vite%20%7C%20Tailwind-61DAFB.svg)
![Backend](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python-009688.svg)
![ML Models](https://img.shields.io/badge/ML-Scikit--Learn%20%7C%20Random%20Forest-F7931E.svg)

---

## 📌 Overview

This project builds an end-to-end **Machine Learning pipeline and Full-Stack Dashboard** for real-time anomaly detection and predictive maintenance in a **Coal-Based Captive Power Plant (CPP)**. The system continuously monitors key boiler and turbine sensor readings, detects abnormal operating conditions, and classifies their severity — enabling maintenance teams to act before failures occur.

The project features a powerful **Python/FastAPI backend** for real-time predictions, a modern **React dashboard** for visualization and monitoring, and covers everything from raw sensor data preprocessing to a trained, deployment-ready classification model, including feature engineering, class balancing, model evaluation, and explainability using SHAP values.

---

## 🏭 Problem Statement

Coal-based captive power plants generate continuous streams of sensor data from boilers, turbines, flue gas systems, and fuel-handling equipment. Anomalies in these readings — if undetected — can lead to:

- Unplanned plant shutdowns
- Costly equipment damage
- Safety hazards for plant personnel
- Loss of power supply to dependent industrial processes

Traditional rule-based threshold monitoring misses gradual degradation patterns and generates excessive false alarms. This project replaces that approach with a **data-driven ML model** capable of detecting 20 distinct fault types with high precision and recall, visualizable in real-time through a dedicated web dashboard.

---

## 📂 Project Structure

```
vedas/
├── backend/                   # FastAPI Backend & ML Models
│   ├── main.py                # Entry point for the FastAPI application
│   ├── auth.py                # User authentication logic
│   ├── database.py            # Database connection and queries
│   ├── predictor.py           # Anomaly detection logic & inference
│   ├── alerts.py              # Alert management system
│   ├── schemas.py             # Pydantic models for API validation
│   ├── requirements.txt       # Python dependencies
│   ├── models/                # Trained ML models (.pkl files)
│   └── .env                   # Backend environment variables
│
├── frontend/                  # React Frontend Dashboard
│   ├── src/                   # React source files (Pages, Components, Contexts)
│   ├── public/                # Static assets
│   ├── package.json           # Node dependencies and scripts
│   ├── vite.config.js         # Vite configuration
│   └── tailwind.config.js     # Tailwind CSS configuration
│
└── ML_Pipeline/               # (Conceptual) Scripts used for model generation
    ├── generate_dataset.py    # Full preprocessing + balancing pipeline
    ├── train_model.py         # Model training, tuning & evaluation pipeline
    ├── final_balanced_dataset.csv # Clean, balanced, feature-engineered dataset
    └── evaluation_report.json # Full metrics: F1, ROC-AUC, PR-AUC, confusion matrix
```

---

## 🔬 Dataset

| Property | Detail |
|---|---|
| Source | Simulated CPP sensor data (10-minute intervals) |
| Time range | Jan 2025 – Dec 2025 |
| Raw dataset | ~52,560 rows (98.4% normal / 1.6% anomaly) |
| Final balanced dataset | 40,000 rows (50% normal / 50% anomaly) |
| Features | 46 engineered features + timestamp |
| Target | Binary (`is_anomaly`) + Severity (`normal` / `watch` / `alert`) |

### Raw Sensor Columns

| Sensor | Unit | Description |
|---|---|---|
| `net_load_mw` | MW | Net electrical output of the plant |
| `steam_temp_c` | °C | Superheater outlet steam temperature |
| `steam_pressure_mpa` | MPa | Steam drum pressure |
| `coal_flow_th` | tons/hr | Coal feed rate to boiler |
| `flue_gas_temp_c` | °C | Flue gas / stack temperature |
| `boiler_eff_pct` | % | Boiler thermal efficiency |
| `boiler_oxygen_pct` | % | O₂ concentration in flue gas |

### Anomaly Types Detected (20 Fault Classes)

| Severity | Fault Types |
|---|---|
| 🔴 **Alert** (Critical) | `combustion_instability`, `primary_air_fan_fault`, `refractory_wear`, `coal_feeder_blockage`, `feedwater_issue`, `load_shedding`, `multi_system_fault`, `superheater_failure`, `steam_tube_leak` |
| 🟡 **Watch** (Non-Critical) | `long_term_degradation`, `cyclone_erosion`, `tube_fouling`, `economizer_fouling`, `tube_blockage`, `coal_quality_drop`, `aph_leakage`, `o2_sensor_drift`, `load_spike`, `soot_blowing_fault`, `low_load_instability` |

---

## ⚙️ ML Pipeline — Step by Step

### STEP 1 — Data Cleaning (`generate_dataset.py`)
- Remove duplicate rows and invalid timestamps
- Sort data chronologically
- Impute missing values — linear interpolation for numeric columns, mode for categorical
- Remove physically impossible sensor readings using engineering limits

### STEP 2 — Feature Engineering
46 features are generated from 7 raw sensor signals:
- **Time features** — `hour`, `day`, `month`, `weekday`, `shift` (A/B/C)
- **Rolling statistics** — rolling mean, rolling std, moving average, moving std (1-hour window)
- **Rate of change** — `temperature_change`, `pressure_change`, `load_change`
- **Efficiency features** — `energy_per_ton_coal`, `boiler_efficiency_ratio`, `pressure_to_temp_ratio`
- **Anomaly detection features** — z-score, rolling z-score, delta from rolling mean (per key sensor)

### STEP 3 & 4 — Class Balancing & Oversampling
- **SMOTE** for fault types with ≥ 6 samples (k-neighbors auto-selected)
- **Bootstrap random oversampling** for extremely rare fault types (< 6 samples)
- Final dataset balanced to 40,000 rows (50% normal / 50% anomaly)

### STEP 5 — Model Training (`train_model.py`)
- **Baseline:** Logistic Regression (reference benchmark)
- **Main model:** Random Forest Classifier
- Stratified K-Fold cross-validation (5-fold, scored on F1)
- Hyperparameter tuning via `RandomizedSearchCV`

### STEP 6 — Explainability
- Random Forest feature importances
- SHAP TreeExplainer summary plot — shows direction and magnitude of each feature's impact per prediction

---

## 📊 Results

### Baseline (Logistic Regression)
| Metric | Score |
|---|---|
| ROC-AUC | 0.9943 |
| PR-AUC | 0.9954 |
| F1 Score | 0.97 |

### Tuned Random Forest
| Metric | Score |
|---|---|
| CV F1 (5-fold mean) | ~0.996 |
| Confidence on test predictions | 100% High |
| Uncertain predictions (0.3–0.7 band) | 0 |

### Live Upload Test Results (175-row real-world test)

| Metric | Result |
|---|---|
| Anomalies planted | 15 (7 critical + 8 non-critical) |
| Anomalies detected | **15 / 15** |
| False alarms | **0** |
| Precision / Recall / F1 | **1.00** |

---

## 🛠️ Tech Stack

| Category | Tools |
|---|---|
| **Language** | Python 3.12, JavaScript (Node.js) |
| **Backend & API** | FastAPI, Uvicorn, SQLite |
| **Frontend UI** | React, Vite, Tailwind CSS |
| **Data Processing** | pandas, numpy |
| **ML & Balancing** | scikit-learn, imbalanced-learn (SMOTE) |
| **Explainability** | SHAP |
| **Model Persistence** | joblib |

---

## 🚀 How to Run

### 1. Backend & Inference Server Setup
Navigate to the backend directory and set up the Python environment.

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv
venv\Scripts\activate      # On Windows
source venv/bin/activate   # On macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Run the FastAPI server
uvicorn main:app --reload
```
*The backend will run at `http://127.0.0.1:8000`*

### 2. Frontend Dashboard Setup
Open a new terminal window, navigate to the frontend directory, and start the Vite development server.

```bash
cd frontend

# Install Node dependencies
npm install

# Start the React/Vite development server
npm run dev
```
*The interactive dashboard will be available at the URL provided in the terminal (usually `http://localhost:5173`).*

---

## 🔮 Future Scope

- **Multi-class severity model** — predict `normal` / `watch` / `alert` in a single model rather than binary-only
- **Fault type classification** — extend to a 20-class fault-type predictor for directed maintenance actions
- **Real-time streaming** — integrate with SCADA/DCS systems via MQTT or OPC-UA for live inference
- **Retraining pipeline** — automated retraining as new labeled fault data accumulates from the plant

---

## 👤 Author

**Internship Project — B.Tech / Industrial ML**
Domain: Predictive Maintenance · Industrial IoT · Power Systems
Supervisor: [Your Supervisor Name]
Organization: [Your Company / College Name]

---

## 📄 License

This project is for academic and internship purposes.
