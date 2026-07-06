"""
database.py
-----------
All async SQLite operations via aiosqlite.
Database file: predictions.db (in the working directory — run uvicorn from backend/).

Tables:
  predictions  — ML inference results (original)
  users        — credentials and roles (new)
  access_logs  — full audit trail of every request (new)
"""

from __future__ import annotations

import csv
import io
import logging
from datetime import datetime, timedelta
from typing import Any

import aiosqlite
from passlib.context import CryptContext

logger = logging.getLogger(__name__)

DB_PATH = "predictions.db"

# Used only for seeding — the same context is re-used in auth.py
_pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ---------------------------------------------------------------------------
# Lifecycle
# ---------------------------------------------------------------------------


async def init_db() -> None:
    """
    Create all tables and seed default users if they do not already exist.
    Safe to call multiple times (idempotent).
    """
    async with aiosqlite.connect(DB_PATH) as db:

        # ── predictions table (unchanged) ───────────────────────────────────
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS predictions (
                id                  INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp           TEXT NOT NULL,
                prediction          INTEGER NOT NULL,
                label               TEXT NOT NULL,
                severity            TEXT NOT NULL,
                confidence          TEXT NOT NULL,
                anomaly_probability REAL NOT NULL,
                normal_probability  REAL NOT NULL,
                net_load_mw         REAL,
                steam_temp_c        REAL,
                steam_pressure_mpa  REAL,
                boiler_eff_pct      REAL,
                boiler_oxygen_pct   REAL,
                shift               TEXT,
                source              TEXT NOT NULL
            )
            """
        )

        # ── users table ─────────────────────────────────────────────────────
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                username    TEXT NOT NULL UNIQUE,
                password    TEXT NOT NULL,
                role        TEXT NOT NULL,
                full_name   TEXT NOT NULL,
                created_at  TEXT NOT NULL
            )
            """
        )

        # ── access_logs table ────────────────────────────────────────────────
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS access_logs (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp   TEXT NOT NULL,
                username    TEXT NOT NULL,
                role        TEXT NOT NULL,
                action      TEXT NOT NULL,
                endpoint    TEXT NOT NULL,
                method      TEXT NOT NULL,
                status_code INTEGER NOT NULL,
                ip_address  TEXT,
                details     TEXT
            )
            """
        )

        # ── alert_settings table ─────────────────────────────────────────────
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS alert_settings (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                setting_key   TEXT NOT NULL UNIQUE,
                setting_value TEXT NOT NULL,
                updated_at    TEXT NOT NULL,
                updated_by    TEXT NOT NULL
            )
            """
        )

        await db.commit()

        # ── Seed users (idempotent) ──────────────────────────────────────────
        seed_users = [
            {
                "username": "admin",
                "password": "Hindalco@CPP2024",
                "role": "admin",
                "full_name": "Plant Administrator",
            },
            {
                "username": "operator",
                "password": "Hirakud@Ops2024",
                "role": "employee",
                "full_name": "Plant Operator",
            },
        ]

        now = datetime.utcnow().isoformat()
        for u in seed_users:
            async with db.execute(
                "SELECT id FROM users WHERE username = ?", (u["username"],)
            ) as cur:
                existing = await cur.fetchone()

            if existing is None:
                hashed = _pwd_ctx.hash(u["password"])
                await db.execute(
                    """
                    INSERT INTO users (username, password, role, full_name, created_at)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (u["username"], hashed, u["role"], u["full_name"], now),
                )
                logger.info("Seeded user '%s' (role=%s).", u["username"], u["role"])

        # ── Seed settings (idempotent) ───────────────────────────────────────
        seed_settings = [
            ("alert_threshold", "0.85"),
            ("watch_threshold", "0.60"),
            ("email_alerts_enabled", "true"),
            ("slack_alerts_enabled", "true"),
        ]
        for key, val in seed_settings:
            async with db.execute(
                "SELECT id FROM alert_settings WHERE setting_key = ?", (key,)
            ) as cur:
                existing = await cur.fetchone()

            if existing is None:
                await db.execute(
                    """
                    INSERT INTO alert_settings (setting_key, setting_value, updated_at, updated_by)
                    VALUES (?, ?, ?, ?)
                    """,
                    (key, val, now, "system"),
                )
                logger.info("Seeded setting '%s' to '%s'.", key, val)

        await db.commit()

    logger.info("Database initialised at '%s'.", DB_PATH)


# ---------------------------------------------------------------------------
# User helpers
# ---------------------------------------------------------------------------


async def get_user_by_username(username: str) -> dict | None:
    """
    Return a user row as a dict, or None if not found.
    Keys: id, username, password, role, full_name.
    """
    try:
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            async with db.execute(
                "SELECT id, username, password, role, full_name FROM users WHERE username = ?",
                (username,),
            ) as cur:
                row = await cur.fetchone()
                return dict(row) if row else None
    except Exception as exc:
        logger.error("get_user_by_username failed: %s", exc)
        return None


# ---------------------------------------------------------------------------
# Access log helpers
# ---------------------------------------------------------------------------


async def log_access(
    username: str,
    role: str,
    action: str,
    endpoint: str,
    method: str,
    status_code: int,
    ip_address: str,
    details: str | None = None,
) -> None:
    """Insert one row into access_logs. Fire-and-forget safe."""
    try:
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute(
                """
                INSERT INTO access_logs
                    (timestamp, username, role, action, endpoint, method,
                     status_code, ip_address, details)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    datetime.utcnow().isoformat(),
                    username,
                    role,
                    action,
                    endpoint,
                    method,
                    status_code,
                    ip_address,
                    details,
                ),
            )
            await db.commit()
    except Exception as exc:
        logger.error("log_access failed: %s", exc)


async def get_access_logs(
    limit: int = 200,
    username: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
) -> list[dict[str, Any]]:
    """Return access log rows newest first, with optional filters."""
    query = "SELECT * FROM access_logs WHERE 1=1"
    params: list[Any] = []

    if username:
        query += " AND username = ?"
        params.append(username)

    if start_date:
        query += " AND timestamp >= ?"
        params.append(start_date)

    if end_date:
        end_dt = (datetime.fromisoformat(end_date) + timedelta(days=1)).isoformat()
        query += " AND timestamp < ?"
        params.append(end_dt)

    query += " ORDER BY id DESC LIMIT ?"
    params.append(limit)

    try:
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            async with db.execute(query, params) as cur:
                rows = await cur.fetchall()
                return [dict(row) for row in rows]
    except Exception as exc:
        logger.error("get_access_logs failed: %s", exc)
        return []


async def export_access_logs_csv(
    start_date: str | None = None,
    end_date: str | None = None,
) -> str:
    """Return a CSV string of access_log rows filtered by date range."""
    query = "SELECT * FROM access_logs WHERE 1=1"
    params: list[Any] = []

    if start_date:
        query += " AND timestamp >= ?"
        params.append(start_date)

    if end_date:
        end_dt = (datetime.fromisoformat(end_date) + timedelta(days=1)).isoformat()
        query += " AND timestamp < ?"
        params.append(end_dt)

    query += " ORDER BY id ASC"

    columns = [
        "id", "timestamp", "username", "role", "action",
        "endpoint", "method", "status_code", "ip_address", "details",
    ]

    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=columns)
    writer.writeheader()

    try:
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            async with db.execute(query, params) as cur:
                async for row in cur:
                    writer.writerow(dict(row))
    except Exception as exc:
        logger.error("export_access_logs_csv failed: %s", exc)

    return output.getvalue()


# ---------------------------------------------------------------------------
# Alert Settings helpers
# ---------------------------------------------------------------------------


async def get_all_settings() -> dict[str, str]:
    """Return all settings as a flat key-value dict."""
    try:
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            async with db.execute("SELECT setting_key, setting_value FROM alert_settings") as cur:
                rows = await cur.fetchall()
                return {row["setting_key"]: row["setting_value"] for row in rows}
    except Exception as exc:
        logger.error("get_all_settings failed: %s", exc)
        return {
            "alert_threshold": "0.85",
            "watch_threshold": "0.60",
            "email_alerts_enabled": "true",
            "slack_alerts_enabled": "true",
        }


async def update_setting(key: str, value: str, updated_by: str) -> None:
    """Update or insert a setting key-value pair."""
    now = datetime.utcnow().isoformat()
    try:
        async with aiosqlite.connect(DB_PATH) as db:
            async with db.execute(
                "SELECT id FROM alert_settings WHERE setting_key = ?", (key,)
            ) as cur:
                existing = await cur.fetchone()

            if existing is not None:
                await db.execute(
                    """
                    UPDATE alert_settings
                    SET setting_value = ?, updated_at = ?, updated_by = ?
                    WHERE setting_key = ?
                    """,
                    (str(value), now, updated_by, key),
                )
            else:
                await db.execute(
                    """
                    INSERT INTO alert_settings (setting_key, setting_value, updated_at, updated_by)
                    VALUES (?, ?, ?, ?)
                    """,
                    (key, str(value), now, updated_by),
                )
            await db.commit()
            logger.info("Setting '%s' updated to '%s' by '%s'.", key, value, updated_by)
    except Exception as exc:
        logger.error("update_setting failed: %s", exc)


# ---------------------------------------------------------------------------
# Prediction helpers (unchanged)
# ---------------------------------------------------------------------------


async def log_prediction(result: dict, reading: dict, source: str) -> None:
    """Insert a single prediction row into the database."""
    try:
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute(
                """
                INSERT INTO predictions (
                    timestamp, prediction, label, severity, confidence,
                    anomaly_probability, normal_probability,
                    net_load_mw, steam_temp_c, steam_pressure_mpa,
                    boiler_eff_pct, boiler_oxygen_pct, shift, source
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    result.get("timestamp"),
                    result.get("prediction"),
                    result.get("label"),
                    result.get("severity"),
                    result.get("confidence"),
                    result.get("anomaly_probability"),
                    result.get("normal_probability"),
                    reading.get("net_load_mw"),
                    reading.get("steam_temp_c"),
                    reading.get("steam_pressure_mpa"),
                    reading.get("boiler_eff_pct"),
                    reading.get("boiler_oxygen_pct"),
                    str(reading.get("shift", "")),
                    source,
                ),
            )
            await db.commit()
    except Exception as exc:
        logger.error("Failed to log prediction: %s", exc)


async def get_recent_predictions(
    limit: int = 100,
    severity: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
) -> list[dict[str, Any]]:
    """Return prediction rows with optional filters, newest first."""
    query = "SELECT * FROM predictions WHERE 1=1"
    params: list[Any] = []

    if severity:
        query += " AND severity = ?"
        params.append(severity)

    if start_date:
        query += " AND timestamp >= ?"
        params.append(start_date)

    if end_date:
        end_dt = (datetime.fromisoformat(end_date) + timedelta(days=1)).isoformat()
        query += " AND timestamp < ?"
        params.append(end_dt)

    query += " ORDER BY id DESC LIMIT ?"
    params.append(limit)

    try:
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            async with db.execute(query, params) as cursor:
                rows = await cursor.fetchall()
                return [dict(row) for row in rows]
    except Exception as exc:
        logger.error("get_recent_predictions failed: %s", exc)
        return []


async def get_summary_stats() -> dict[str, Any]:
    """Aggregate statistics across all time and the last 24 hours."""
    since_24h = (datetime.utcnow() - timedelta(hours=24)).isoformat()

    all_time_q = """
        SELECT
            COUNT(*)                                         AS total,
            SUM(CASE WHEN prediction = 1 THEN 1 ELSE 0 END) AS anomaly,
            SUM(CASE WHEN prediction = 0 THEN 1 ELSE 0 END) AS normal,
            SUM(CASE WHEN severity = 'Alert' THEN 1 ELSE 0 END) AS alert_count,
            SUM(CASE WHEN severity = 'Watch' THEN 1 ELSE 0 END) AS watch_count
        FROM predictions
    """
    last_24h_q = all_time_q + " WHERE timestamp >= ?"

    try:
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row

            async with db.execute(all_time_q) as cur:
                row = dict(await cur.fetchone())
            total_all = row["total"] or 0
            anomaly_all = row["anomaly"] or 0
            normal_all = row["normal"] or 0
            alert_all = row["alert_count"] or 0
            watch_all = row["watch_count"] or 0

            async with db.execute(last_24h_q, (since_24h,)) as cur:
                row24 = dict(await cur.fetchone())
            total_24h = row24["total"] or 0
            anomaly_24h = row24["anomaly"] or 0
            normal_24h = row24["normal"] or 0
            alert_24h = row24["alert_count"] or 0
            watch_24h = row24["watch_count"] or 0

        return {
            "total_all_time": total_all,
            "anomaly_all_time": anomaly_all,
            "normal_all_time": normal_all,
            "anomaly_rate_all_time": round(anomaly_all / total_all, 4) if total_all else 0.0,
            "alert_count_all_time": alert_all,
            "watch_count_all_time": watch_all,
            "total_24h": total_24h,
            "anomaly_24h": anomaly_24h,
            "normal_24h": normal_24h,
            "anomaly_rate_24h": round(anomaly_24h / total_24h, 4) if total_24h else 0.0,
            "alert_count_24h": alert_24h,
            "watch_count_24h": watch_24h,
        }
    except Exception as exc:
        logger.error("get_summary_stats failed: %s", exc)
        return {
            "total_all_time": 0,
            "anomaly_all_time": 0,
            "normal_all_time": 0,
            "anomaly_rate_all_time": 0.0,
            "alert_count_all_time": 0,
            "watch_count_all_time": 0,
            "total_24h": 0,
            "anomaly_24h": 0,
            "normal_24h": 0,
            "anomaly_rate_24h": 0.0,
            "alert_count_24h": 0,
            "watch_count_24h": 0,
        }


async def export_to_csv(
    start_date: str | None = None,
    end_date: str | None = None,
) -> str:
    """Return a CSV string of prediction rows filtered by date range."""
    query = "SELECT * FROM predictions WHERE 1=1"
    params: list[Any] = []

    if start_date:
        query += " AND timestamp >= ?"
        params.append(start_date)

    if end_date:
        end_dt = (datetime.fromisoformat(end_date) + timedelta(days=1)).isoformat()
        query += " AND timestamp < ?"
        params.append(end_dt)

    query += " ORDER BY id ASC"

    columns = [
        "id", "timestamp", "prediction", "label", "severity", "confidence",
        "anomaly_probability", "normal_probability",
        "net_load_mw", "steam_temp_c", "steam_pressure_mpa",
        "boiler_eff_pct", "boiler_oxygen_pct", "shift", "source",
    ]

    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=columns)
    writer.writeheader()

    try:
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            async with db.execute(query, params) as cursor:
                async for row in cursor:
                    writer.writerow(dict(row))
    except Exception as exc:
        logger.error("export_to_csv failed: %s", exc)

    return output.getvalue()
