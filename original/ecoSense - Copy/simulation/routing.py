
import math
import pandas as pd


def calculate_distance(x1, y1, x2, y2):

    return math.sqrt(
        (x2 - x1) ** 2 + (y2 - y1) ** 2
    )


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

    if min(tx_cost, rx_cost, tx_amp_cost,
           battery_penalty_scale) < 0:
        raise ValueError("Energy parameters cannot be negative.")

    if len(base_station) != 2:
        raise ValueError("Base station must have X and Y coordinates.")

    bs_x, bs_y = base_station

    routes = []

    for _, sensor in sensors.iterrows():

        sensor_id = sensor["Sensor_ID"]

        x = float(sensor["X"])
        y = float(sensor["Y"])

        battery = float(sensor["Battery"])
        status = sensor["Status"]

        distance_to_base = calculate_distance(
            x, y, bs_x, bs_y
        )

        # Skip unavailable sensors
        if status != "Active" or battery <= 0:

            routes.append({
                "Sensor_ID": sensor_id,
                "Next_Hop": "Unavailable",
                "Hop_Distance": 0.0,
                "Distance_To_Base": round(
                    distance_to_base, 2
                ),
                "Estimated_TX_Energy": 0.0,
                "Routing_Score": None,
                "Strategy": strategy
            })

            continue

        # Base Station is always a candidate
        candidates = [{
            "id": "Base Station",
            "x": bs_x,
            "y": bs_y,
            "battery": 100.0,
            "is_base_station": True
        }]

        # Add eligible relay nodes
        for _, other in sensors.iterrows():

            if other["Sensor_ID"] == sensor_id:
                continue

            if other["Status"] != "Active":
                continue

            if other["Battery"] <= 0:
                continue

            other_distance = calculate_distance(
                float(other["X"]),
                float(other["Y"]),
                bs_x,
                bs_y
            )

            # Relay must be closer to Base Station
            if other_distance < distance_to_base:

                candidates.append({
                    "id": other["Sensor_ID"],
                    "x": float(other["X"]),
                    "y": float(other["Y"]),
                    "battery": float(other["Battery"]),
                    "is_base_station": False
                })

        best_candidate = None
        best_score = float("inf")
        best_tx_energy = 0.0
        best_hop_distance = 0.0

        # Evaluate all candidates
        for candidate in candidates:

            hop_distance = calculate_distance(
                x,
                y,
                candidate["x"],
                candidate["y"]
            )

            tx_energy = calculate_estimated_tx_energy(
                hop_distance,
                tx_cost,
                tx_amp_cost
            )

            if strategy == "nearest":

                # Traditional nearest-node routing
                score = hop_distance

            else:

                # Estimated reception energy
                reception_energy = (
                    0.0
                    if candidate["is_base_station"]
                    else rx_cost
                )

                # Penalize low-battery relay nodes
                battery_ratio = min(
                    max(candidate["battery"], 0.0),
                    100.0
                ) / 100.0

                battery_penalty = (
                    battery_penalty_scale *
                    (1.0 - battery_ratio)
                )

                # Total routing score
                score = (
                    tx_energy
                    + reception_energy
                    + battery_penalty
                )

            if score < best_score:

                best_score = score
                best_candidate = candidate
                best_tx_energy = tx_energy
                best_hop_distance = hop_distance

        routes.append({
            "Sensor_ID": sensor_id,
            "Next_Hop": best_candidate["id"],
            "Hop_Distance": round(best_hop_distance, 2),
            "Distance_To_Base": round(
                distance_to_base, 2
            ),
            "Estimated_TX_Energy": round(
                best_tx_energy, 6
            ),
            "Routing_Score": round(best_score, 6),
            "Strategy": strategy
        })

    return pd.DataFrame(routes)

