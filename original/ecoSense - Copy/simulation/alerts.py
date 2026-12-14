
import pandas as pd


ALERT_COLUMNS = [
    "Sensor_ID",
    "Parameter",
    "Current_Value",
    "Threshold",
    "Severity",
    "Message"
]


def generate_environmental_alerts(
    sensors,
    temperature_limit=35.0,
    humidity_min=35.0,
    humidity_max=80.0,
    air_quality_limit=150.0
):

    required_columns = [
        "Sensor_ID",
        "Temperature",
        "Humidity",
        "Air_Quality"
    ]

    missing_columns = [
        column for column in required_columns
        if column not in sensors.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing sensor columns: {missing_columns}"
        )

    if humidity_min >= humidity_max:
        raise ValueError(
            "Minimum humidity must be lower than maximum humidity."
        )

    alerts = []

    for _, sensor in sensors.iterrows():

        sensor_id = sensor["Sensor_ID"]

        temperature = float(sensor["Temperature"])
        humidity = float(sensor["Humidity"])
        air_quality = float(sensor["Air_Quality"])

        # Temperature Alert
        if temperature > temperature_limit:

            alerts.append({
                "Sensor_ID": sensor_id,
                "Parameter": "Temperature",
                "Current_Value": round(temperature, 2),
                "Threshold": f"> {temperature_limit} °C",
                "Severity": "Warning",
                "Message": (
                    f"{sensor_id}: Temperature is above "
                    f"{temperature_limit} °C."
                )
            })

        # Low Humidity Alert
        if humidity < humidity_min:

            alerts.append({
                "Sensor_ID": sensor_id,
                "Parameter": "Humidity",
                "Current_Value": round(humidity, 2),
                "Threshold": f"< {humidity_min}%",
                "Severity": "Warning",
                "Message": (
                    f"{sensor_id}: Humidity is below "
                    f"{humidity_min}%."
                )
            })

        # High Humidity Alert
        elif humidity > humidity_max:

            alerts.append({
                "Sensor_ID": sensor_id,
                "Parameter": "Humidity",
                "Current_Value": round(humidity, 2),
                "Threshold": f"> {humidity_max}%",
                "Severity": "Warning",
                "Message": (
                    f"{sensor_id}: Humidity is above "
                    f"{humidity_max}%."
                )
            })

        # Air Quality Alert
        if air_quality > air_quality_limit:

            alerts.append({
                "Sensor_ID": sensor_id,
                "Parameter": "Air Quality",
                "Current_Value": round(air_quality, 2),
                "Threshold": f"> {air_quality_limit} index",
                "Severity": "High",
                "Message": (
                    f"{sensor_id}: Air quality index "
                    f"has crossed {air_quality_limit}."
                )
            })

    return pd.DataFrame(
        alerts,
        columns=ALERT_COLUMNS
    )


def get_alert_summary(alerts, sensors):

    affected_nodes = (
        alerts["Sensor_ID"].nunique()
        if not alerts.empty else 0
    )

    high_alerts = (
        (alerts["Severity"] == "High").sum()
        if not alerts.empty else 0
    )

    warning_alerts = (
        (alerts["Severity"] == "Warning").sum()
        if not alerts.empty else 0
    )

    return {
        "Total_Nodes": len(sensors),
        "Affected_Nodes": int(affected_nodes),
        "Normal_Nodes": int(len(sensors) - affected_nodes),
        "Total_Alerts": len(alerts),
        "High_Alerts": int(high_alerts),
        "Warning_Alerts": int(warning_alerts)
    }
