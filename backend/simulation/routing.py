import math
import pandas as pd


def calculate_distance(x1, y1, x2, y2):
    return math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)


def calculate_estimated_tx_energy(
    distance,
    tx_cost=0.10,
    tx_amp_cost=0.0001
):
    """
    Estimate transmission energy using distance.
    Must use the same parameters as network.py.
    """
    return tx_cost + tx_amp_cost * (distance ** 2)


def build_routes(
    sensors,
    base_station=(50, 50),
    strategy="energy_aware",
    tx_cost=0.10,
    rx_cost=0.05,
    tx_amp_cost=0.0001,
    battery_penalty_scale=0.10
):
    if strategy not in ["nearest", "energy_aware"]:
        raise ValueError("Unknown routing strategy")

    if min(tx_cost, rx_cost, tx_amp_cost, battery_penalty_scale) < 0:
        raise ValueError("Energy parameters cannot be negative.")

    if len(base_station) != 2:
        raise ValueError("Base station must have X and Y coordinates.")

    bs_x, bs_y = base_station

    ids = sensors["Sensor_ID"].tolist()
    xs = sensors["X"].astype(float).tolist()
    ys = sensors["Y"].astype(float).tolist()
    batteries = sensors["Battery"].astype(float).tolist()
    statuses = sensors["Status"].tolist()

    n = len(ids)
    dist_to_base = [
        math.sqrt((bs_x - xs[i]) ** 2 + (bs_y - ys[i]) ** 2)
        for i in range(n)
    ]

    active_indices = [
        i for i in range(n)
        if statuses[i] == "Active" and batteries[i] > 0
    ]

    routes = []

    for i in range(n):
        sensor_id = ids[i]
        x = xs[i]
        y = ys[i]
        battery = batteries[i]
        status = statuses[i]
        d_base = dist_to_base[i]

        if status != "Active" or battery <= 0:
            routes.append({
                "Sensor_ID": sensor_id,
                "Next_Hop": "Unavailable",
                "Hop_Distance": 0.0,
                "Distance_To_Base": round(d_base, 2),
                "Estimated_TX_Energy": 0.0,
                "Routing_Score": None,
                "Strategy": strategy
            })
            continue

        # Base Station is always a candidate
        best_id = "Base Station"
        best_hop_distance = d_base
        best_tx_energy = tx_cost + tx_amp_cost * (d_base ** 2)
        best_score = (
            d_base if strategy == "nearest"
            else best_tx_energy
        )

        # Evaluate eligible relay nodes closer to Base Station
        for j in active_indices:
            if j == i or dist_to_base[j] >= d_base:
                continue

            dx = xs[j] - x
            dy = ys[j] - y
            hop_distance = math.sqrt(dx * dx + dy * dy)
            tx_energy = tx_cost + tx_amp_cost * (hop_distance ** 2)

            if strategy == "nearest":
                score = hop_distance
            else:
                battery_penalty = ((100.0 - batteries[j]) / 100.0) * battery_penalty_scale
                score = tx_energy + rx_cost + battery_penalty

            if score < best_score:
                best_score = score
                best_id = ids[j]
                best_tx_energy = tx_energy
                best_hop_distance = hop_distance

        routes.append({
            "Sensor_ID": sensor_id,
            "Next_Hop": best_id,
            "Hop_Distance": round(best_hop_distance, 2),
            "Distance_To_Base": round(d_base, 2),
            "Estimated_TX_Energy": round(best_tx_energy, 4),
            "Routing_Score": round(best_score, 4),
            "Strategy": strategy
        })

    return pd.DataFrame(routes)
