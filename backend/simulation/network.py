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

    required_route_columns = ["Sensor_ID", "Next_Hop", "Hop_Distance"]
    missing_columns = [c for c in required_route_columns if c not in routes.columns]
    if missing_columns:
        raise ValueError(f"Missing route columns: {missing_columns}")

    route_map = dict(zip(routes["Sensor_ID"], routes["Next_Hop"]))
    distance_map = dict(zip(routes["Sensor_ID"], routes["Hop_Distance"]))

    ids = sensors["Sensor_ID"].tolist()
    id_to_idx = {sid: idx for idx, sid in enumerate(ids)}
    batteries = sensors["Battery"].astype(float).tolist()
    statuses = sensors["Status"].tolist()
    tx_energies = sensors["Transmission_Energy"].astype(float).tolist()
    rx_energies = sensors["Reception_Energy"].astype(float).tolist()
    consumed_energies = sensors["Energy_Consumed"].astype(float).tolist()

    initially_active_ids = [
        ids[i] for i in range(len(ids))
        if statuses[i] == "Active" and batteries[i] > 0
    ]

    generated = len(initially_active_ids)
    delivered = 0
    failed = 0
    packet_logs = []

    for sensor_id in initially_active_ids:
        current_node = sensor_id
        visited = set()
        path = [sensor_id]
        success = False

        while True:
            if current_node in visited:
                break
            visited.add(current_node)

            current_idx = id_to_idx.get(current_node)
            if current_idx is None:
                break

            battery = batteries[current_idx]
            next_hop = route_map.get(current_node)

            if (
                statuses[current_idx] != "Active"
                or battery <= 0
                or next_hop is None
                or next_hop == "Unavailable"
            ):
                break

            distance = distance_map.get(current_node)
            if distance is None:
                break

            transmission_energy = calculate_transmission_energy(
                float(distance), tx_cost, tx_amp_cost
            )

            if battery < transmission_energy:
                break

            if next_hop == "Base Station":
                batteries[current_idx] = battery - transmission_energy
                tx_energies[current_idx] += transmission_energy
                consumed_energies[current_idx] += transmission_energy
                success = True
                path.append("Base Station")
                break

            relay_idx = id_to_idx.get(next_hop)
            if relay_idx is None:
                break

            relay_battery = batteries[relay_idx]
            if statuses[relay_idx] != "Active" or relay_battery < rx_cost:
                break

            batteries[current_idx] = battery - transmission_energy
            tx_energies[current_idx] += transmission_energy
            consumed_energies[current_idx] += transmission_energy

            batteries[relay_idx] = relay_battery - rx_cost
            rx_energies[relay_idx] += rx_cost
            consumed_energies[relay_idx] += rx_cost

            path.append(next_hop)
            current_node = next_hop

        if success:
            delivered += 1
        else:
            failed += 1

        packet_logs.append({
            "Sensor_ID": sensor_id,
            "Path": " -> ".join(path),
            "Status": "Delivered" if success else "Failed"
        })

    sensors["Battery"] = batteries
    sensors["Transmission_Energy"] = tx_energies
    sensors["Reception_Energy"] = rx_energies
    sensors["Energy_Consumed"] = consumed_energies

    pdr = round((delivered / generated) * 100, 2) if generated > 0 else 0.0

    packet_summary = {
        "Generated_Packets": generated,
        "Delivered_Packets": delivered,
        "Failed_Packets": failed,
        "PDR": pdr
    }

    return sensors, packet_summary, pd.DataFrame(packet_logs)
