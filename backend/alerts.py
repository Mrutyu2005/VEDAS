"""
alerts.py
---------
Email and Slack alerting for anomaly detections.
All configuration is read from environment variables at import time.
Both alert channels are fully independent; an error in one never
propagates to the other or to the prediction response.
"""

from __future__ import annotations

import asyncio
import logging
import os
import smtplib
import time
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

import httpx
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Config from environment
# ---------------------------------------------------------------------------

ALERT_EMAIL_FROM: str = os.getenv("ALERT_EMAIL_FROM", "")
ALERT_EMAIL_TO: str = os.getenv("ALERT_EMAIL_TO", "")
SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
SLACK_WEBHOOK_URL: str = os.getenv("SLACK_WEBHOOK_URL", "")
ALERT_THRESHOLD: float = float(os.getenv("ALERT_THRESHOLD", "0.85"))

# ---------------------------------------------------------------------------
# Email alert
# ---------------------------------------------------------------------------


async def send_email_alert(result: dict, reading: dict) -> None:
    """
    Send an HTML email via SMTP.
    Silently skipped when ALERT_EMAIL_FROM or SMTP_PASSWORD is empty.
    """
    if not ALERT_EMAIL_FROM or not SMTP_PASSWORD:
        logger.debug("Email alert skipped — ALERT_EMAIL_FROM or SMTP_PASSWORD not set.")
        return

    severity = result.get("severity", "Unknown")
    timestamp = result.get("timestamp", "")
    anomaly_prob = result.get("anomaly_probability", 0.0)
    confidence = result.get("confidence", "")

    subject = f"[CPP ALERT] {severity} Anomaly Detected at {timestamp}"

    severity_color = "#FF4444" if severity == "Alert" else "#FF8800"

    html_body = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body {{ font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px; }}
        .container {{ background: #fff; border-radius: 8px; padding: 24px;
                      max-width: 600px; margin: auto; }}
        h2 {{ color: {severity_color}; }}
        table {{ border-collapse: collapse; width: 100%; margin-top: 16px; }}
        th, td {{ border: 1px solid #ddd; padding: 10px 14px; text-align: left; }}
        th {{ background: #f0f0f0; font-weight: bold; }}
        .badge {{ display: inline-block; padding: 4px 10px; border-radius: 4px;
                  background: {severity_color}; color: #fff; font-weight: bold; }}
        .footer {{ margin-top: 20px; font-size: 12px; color: #888; }}
      </style>
    </head>
    <body>
      <div class="container">
        <h2>⚠️ CPP Anomaly Detection Alert</h2>
        <p>An anomaly has been detected at <strong>Hindalco Hirakud CPP</strong>.</p>
        <table>
          <tr><th>Field</th><th>Value</th></tr>
          <tr><td>Severity</td>
              <td><span class="badge">{severity}</span></td></tr>
          <tr><td>Anomaly Probability</td>
              <td><strong>{anomaly_prob:.4f}</strong></td></tr>
          <tr><td>Confidence</td><td>{confidence}</td></tr>
          <tr><td>Timestamp</td><td>{timestamp}</td></tr>
          <tr><td>Net Load (MW)</td>
              <td>{reading.get('net_load_mw', 'N/A')}</td></tr>
          <tr><td>Steam Temp (°C)</td>
              <td>{reading.get('steam_temp_c', 'N/A')}</td></tr>
          <tr><td>Boiler Efficiency (%)</td>
              <td>{reading.get('boiler_eff_pct', 'N/A')}</td></tr>
          <tr><td>Boiler Oxygen (%)</td>
              <td>{reading.get('boiler_oxygen_pct', 'N/A')}</td></tr>
          <tr><td>Shift</td><td>{reading.get('shift', 'N/A')}</td></tr>
        </table>
        <div class="footer">
          This is an automated alert from the CPP Anomaly Detection System.<br>
          Plant: Hindalco Hirakud Smelter and Power Plant, Sambalpur.
        </div>
      </div>
    </body>
    </html>
    """

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = ALERT_EMAIL_FROM
        msg["To"] = ALERT_EMAIL_TO
        msg.attach(MIMEText(html_body, "html"))

        # Run blocking SMTP call in a thread pool to avoid blocking the event loop
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, _send_smtp, msg)
        logger.info("Email alert sent to %s for %s anomaly.", ALERT_EMAIL_TO, severity)
    except Exception as exc:
        logger.error("Email alert failed: %s", exc)


def _send_smtp(msg: MIMEMultipart) -> None:
    """Blocking SMTP helper executed in a thread pool executor."""
    with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
        server.ehlo()
        server.starttls()
        server.login(ALERT_EMAIL_FROM, SMTP_PASSWORD)
        server.sendmail(ALERT_EMAIL_FROM, ALERT_EMAIL_TO, msg.as_string())


# ---------------------------------------------------------------------------
# Slack alert
# ---------------------------------------------------------------------------


async def send_slack_alert(result: dict, reading: dict) -> None:
    """
    POST a structured message to the configured Slack webhook.
    Silently skipped when SLACK_WEBHOOK_URL is empty.
    """
    if not SLACK_WEBHOOK_URL:
        logger.debug("Slack alert skipped — SLACK_WEBHOOK_URL not set.")
        return

    severity = result.get("severity", "Unknown")
    anomaly_prob = result.get("anomaly_probability", 0.0)
    color = "#FF0000" if severity == "Alert" else "#FFA500"

    payload = {
        "text": "CPP Anomaly Detected",
        "attachments": [
            {
                "color": color,
                "title": "Hindalco Hirakud CPP — Anomaly Alert",
                "fields": [
                    {
                        "title": "Severity",
                        "value": severity,
                        "short": True,
                    },
                    {
                        "title": "Probability",
                        "value": str(anomaly_prob),
                        "short": True,
                    },
                    {
                        "title": "net_load_mw",
                        "value": str(reading.get("net_load_mw", "N/A")),
                        "short": True,
                    },
                    {
                        "title": "boiler_eff_pct",
                        "value": str(reading.get("boiler_eff_pct", "N/A")),
                        "short": True,
                    },
                    {
                        "title": "steam_temp_c",
                        "value": str(reading.get("steam_temp_c", "N/A")),
                        "short": True,
                    },
                    {
                        "title": "Shift",
                        "value": str(reading.get("shift", "N/A")),
                        "short": True,
                    },
                ],
                "footer": "CPP Anomaly Detection System",
                "ts": int(time.time()),
            }
        ],
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(SLACK_WEBHOOK_URL, json=payload)
            resp.raise_for_status()
        logger.info("Slack alert posted (severity=%s).", severity)
    except Exception as exc:
        logger.error("Slack alert failed: %s", exc)


# ---------------------------------------------------------------------------
# Unified trigger
# ---------------------------------------------------------------------------


async def trigger_alerts(result: dict, reading: dict) -> None:
    """
    Fire both alert channels when anomaly_probability >= ALERT_THRESHOLD.
    Both channels run independently; neither can crash this coroutine.
    """
    from database import get_all_settings
    settings = await get_all_settings()

    global ALERT_THRESHOLD
    alert_thresh = float(settings.get("alert_threshold", 0.85))
    ALERT_THRESHOLD = alert_thresh

    anomaly_prob = result.get("anomaly_probability", 0.0)
    if anomaly_prob < alert_thresh:
        return

    logger.info(
        "Triggering alerts — anomaly_probability=%.4f, threshold=%.4f",
        anomaly_prob,
        alert_thresh,
    )

    email_enabled = settings.get("email_alerts_enabled", "true") == "true"
    slack_enabled = settings.get("slack_alerts_enabled", "true") == "true"

    tasks = []
    channels = []
    if email_enabled:
        tasks.append(send_email_alert(result, reading))
        channels.append("email")
    if slack_enabled:
        tasks.append(send_slack_alert(result, reading))
        channels.append("slack")

    if tasks:
        results = await asyncio.gather(*tasks, return_exceptions=True)
        for channel, outcome in zip(channels, results):
            if isinstance(outcome, Exception):
                logger.error("Alert channel '%s' raised: %s", channel, outcome)
