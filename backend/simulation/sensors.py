
import numpy as np
import pandas as pd


def generate_sensors(number_of_nodes=20, seed=42):

    rng = np.random.default_rng(seed)

    sensors = []

    for i in range(number_of_nodes):

        sensor = {
            "Sensor_ID": f"S{i+1}",
            "X": round(rng.uniform(0, 100), 2),
            "Y": round(rng.uniform(0, 100), 2),
            "Temperature": round(rng.uniform(20, 40), 2),
            "Humidity": round(rng.uniform(30, 90), 2),
            "Air_Quality": round(rng.uniform(50, 200), 2),
            "Battery": 100.0,
            "Status": "Active"
        }

        sensors.append(sensor)

    return pd.DataFrame(sensors)
