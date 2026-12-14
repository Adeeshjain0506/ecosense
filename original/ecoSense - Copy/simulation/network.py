
import math
import pandas as pd

from simulation.energy import initialize_energy_columns


def calculate_transmission_energy(
    distance,
    tx_cost=0.10,
    tx_amp_cost=0.0001
):
    """
    Calculate distance-aware transmission energy.
    """

    if not math.isfinite(distance) or distance < 0:
        raise ValueError("Distance must be a finite non-negative value.")

    if tx_cost < 0 or tx_amp_cost < 0:
        raise ValueError("Energy costs cannot be negative.")

    return tx_cost + tx_amp_cost * (distance ** 2)


def simulate_packet_transmission(
    sensors,
    routes,
    tx_cost=0.10,
    rx_cost=0.05,
    tx_amp_cost=0.0001
):
    sensors = initialize_energy_columns(sensors)

    if tx_cost < 0 or rx_cost < 0 or tx_amp_cost < 0:
        raise ValueError("Energy costs cannot be negative.")

    required_route_columns = [
        "Sensor_ID",
        "Next_Hop",
        "Hop_Distance"
    ]

    missing_columns = [
        column for column in required_route_columns
        if column not in routes.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing route columns: {missing_columns}"
        )

    route_map = dict(
        zip(routes["Sensor_ID"], routes["Next_Hop"])
    )

    distance_map = dict(
        zip(routes["Sensor_ID"], routes["Hop_Distance"])
    )

    initially_active = sensors[
        (sensors["Status"] == "Active") &
        (sensors["Battery"] > 0)
    ]

    generated = len(initially_active)
    delivered = 0
    failed = 0

    packet_logs = []

    for sensor_id in initially_active["Sensor_ID"]:

        current_node = sensor_id
        visited = set()
        path = [sensor_id]

        success = False

        while True:

            if current_node in visited:
                break

            visited.add(current_node)

            current_rows = sensors[
                sensors["Sensor_ID"] == current_node
            ]

            if current_rows.empty:
                break

            current_index = current_rows.index[0]

            battery = float(
                sensors.at[current_index, "Battery"]
            )

            next_hop = route_map.get(current_node)

            if (
                sensors.at[current_index, "Status"] != "Active"
                or battery <= 0
                or next_hop is None
                or next_hop == "Unavailable"
            ):
                break

            # Calculate transmission energy using hop distance
            distance = distance_map.get(current_node)

            if distance is None:
                break

            transmission_energy = calculate_transmission_energy(
                float(distance),
                tx_cost,
                tx_amp_cost
            )

            if battery < transmission_energy:
                break

            # Packet reaches Base Station
            if next_hop == "Base Station":

                # Deduct exact energy without rounding
                sensors.at[current_index, "Battery"] = (
                    battery - transmission_energy
                )

                sensors.at[
                    current_index, "Transmission_Energy"
                ] += transmission_energy

                sensors.at[
                    current_index, "Energy_Consumed"
                ] += transmission_energy

                success = True
                path.append("Base Station")

                break

            # Find relay node
            relay_rows = sensors[
                sensors["Sensor_ID"] == next_hop
            ]

            if relay_rows.empty:
                break

            relay_index = relay_rows.index[0]

            relay_battery = float(
                sensors.at[relay_index, "Battery"]
            )

            if (
                sensors.at[relay_index, "Status"] != "Active"
                or relay_battery < rx_cost
            ):
                break

            # Sender transmission energy
            sensors.at[current_index, "Battery"] = (
                battery - transmission_energy
            )

            sensors.at[
                current_index, "Transmission_Energy"
            ] += transmission_energy

            sensors.at[
                current_index, "Energy_Consumed"
            ] += transmission_energy

            # Relay reception energy
            sensors.at[relay_index, "Battery"] = (
                relay_battery - rx_cost
            )

            sensors.at[
                relay_index, "Reception_Energy"
            ] += rx_cost

            sensors.at[
                relay_index, "Energy_Consumed"
            ] += rx_cost

            path.append(next_hop)

            current_node = next_hop

        if success:
            delivered += 1
        else:
            failed += 1

        packet_logs.append({
            "Packet_ID": f"P{len(packet_logs) + 1}",
            "Source": sensor_id,
            "Path": " -> ".join(path),
            "Status": "Delivered" if success else "Failed"
        })

    # Update dead node status
    sensors.loc[
        sensors["Battery"] <= 0,
        "Status"
    ] = "Dead"

    pdr = (
        delivered / generated * 100
        if generated > 0 else 0
    )

    summary = {
        "Generated_Packets": generated,
        "Delivered_Packets": delivered,
        "Failed_Packets": failed,
        "PDR": round(pdr, 2)
    }

    return sensors, summary, pd.DataFrame(packet_logs)
