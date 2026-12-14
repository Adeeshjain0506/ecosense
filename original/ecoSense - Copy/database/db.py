
import sqlite3
from pathlib import Path
from datetime import datetime

import pandas as pd


# Database location
DB_PATH = Path(__file__).resolve().parent / "ecosense.db"


# -----------------------------------
# INITIALIZE DATABASE
# -----------------------------------

def initialize_database():

    connection = sqlite3.connect(DB_PATH)

    try:
        cursor = connection.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS alert_history (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                recorded_at TEXT NOT NULL,

                sensor_id TEXT NOT NULL,

                parameter TEXT NOT NULL,

                current_value REAL,

                threshold TEXT,

                severity TEXT,

                message TEXT
            )
        """)

        connection.commit()

    finally:
        connection.close()


# -----------------------------------
# SAVE ALERT HISTORY
# -----------------------------------

def save_alert_history(alerts):

    if alerts.empty:
        return 0

    required_columns = [
        "Sensor_ID",
        "Parameter",
        "Current_Value",
        "Threshold",
        "Severity",
        "Message"
    ]

    missing_columns = [
        column for column in required_columns
        if column not in alerts.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing alert columns: {missing_columns}"
        )

    initialize_database()

    recorded_at = datetime.now().astimezone().isoformat(
        timespec="seconds"
    )

    records = []

    for _, alert in alerts.iterrows():

        records.append((
            recorded_at,
            str(alert["Sensor_ID"]),
            str(alert["Parameter"]),
            float(alert["Current_Value"]),
            str(alert["Threshold"]),
            str(alert["Severity"]),
            str(alert["Message"])
        ))

    connection = sqlite3.connect(DB_PATH)

    try:
        cursor = connection.cursor()

        cursor.executemany("""
            INSERT INTO alert_history (
                recorded_at,
                sensor_id,
                parameter,
                current_value,
                threshold,
                severity,
                message
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, records)

        connection.commit()

    finally:
        connection.close()

    return len(records)


# -----------------------------------
# GET ALERT HISTORY
# -----------------------------------

def get_alert_history(limit=500):

    initialize_database()

    limit = max(1, min(int(limit), 10000))

    connection = sqlite3.connect(DB_PATH)

    try:
        history = pd.read_sql_query(
            """
            SELECT
                id,
                recorded_at,
                sensor_id,
                parameter,
                current_value,
                threshold,
                severity,
                message
            FROM alert_history
            ORDER BY id DESC
            LIMIT ?
            """,
            connection,
            params=(limit,)
        )

    finally:
        connection.close()

    return history
