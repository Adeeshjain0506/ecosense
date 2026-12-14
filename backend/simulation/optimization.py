import math
import pandas as pd

from simulation.energy import initialize_energy_columns


def _fast_build_routes(
    ids, xs, ys, batteries, statuses, dist_to_base,
    strategy, tx_cost=0.10, rx_cost=0.05, tx_amp_cost=0.0001, battery_penalty_scale=0.10
):
    n = len(ids)
    active_indices = [i for i in range(n) if statuses[i] == "Active" and batteries[i] > 0]
    next_hops = ["Unavailable"] * n
    hop_distances = [0.0] * n

    for i in active_indices:
        x = xs[i]
        y = ys[i]
        d_base = dist_to_base[i]
        best_idx = -1  # -1 means Base Station
        best_hop_distance = d_base
        best_tx_energy = tx_cost + tx_amp_cost * (d_base ** 2)
        best_score = d_base if strategy == "nearest" else best_tx_energy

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
                best_idx = j
                best_hop_distance = hop_distance

        next_hops[i] = best_idx
        hop_distances[i] = round(best_hop_distance, 2)

    return next_hops, hop_distances


def _fast_packet_transmission(
    batteries, statuses, tx_energies, rx_energies, consumed_energies,
    next_hops, hop_distances, tx_cost=0.10, rx_cost=0.05, tx_amp_cost=0.0001
):
    n = len(batteries)
    initially_active = [i for i in range(n) if statuses[i] == "Active" and batteries[i] > 0]
    generated = len(initially_active)
    delivered = 0
    failed = 0

    for start_idx in initially_active:
        curr = start_idx
        visited = set()
        success = False

        while True:
            if curr in visited:
                break
            visited.add(curr)

            battery = batteries[curr]
            nh = next_hops[curr]
            if statuses[curr] != "Active" or battery <= 0 or nh == "Unavailable":
                break

            dist = hop_distances[curr]
            tx_e = tx_cost + tx_amp_cost * (dist ** 2)
            if battery < tx_e:
                break

            if nh == -1:
                batteries[curr] = battery - tx_e
                tx_energies[curr] += tx_e
                consumed_energies[curr] += tx_e
                success = True
                break

            relay_bat = batteries[nh]
            if statuses[nh] != "Active" or relay_bat < rx_cost:
                break

            batteries[curr] = battery - tx_e
            tx_energies[curr] += tx_e
            consumed_energies[curr] += tx_e

            batteries[nh] = relay_bat - rx_cost
            rx_energies[nh] += rx_cost
            consumed_energies[nh] += rx_cost
            curr = nh

        if success:
            delivered += 1
        else:
            failed += 1

    pdr = round((delivered / generated) * 100, 2) if generated > 0 else 0.0
    return generated, delivered, failed, pdr


def _fast_energy_cycle(
    batteries, statuses, sleep_energies, sensing_energies, consumed_energies,
    sensing_cost=0.05, sleep_cost=0.01, sleep_threshold=20.0
):
    for i in range(len(batteries)):
        battery = batteries[i]
        status = statuses[i]
        if status == "Dead" or battery <= 0:
            batteries[i] = 0.0
            statuses[i] = "Dead"
            continue

        if battery <= sleep_threshold:
            energy_used = min(battery, sleep_cost)
            sleep_energies[i] += energy_used
            statuses[i] = "Sleeping"
        else:
            energy_used = min(battery, sensing_cost)
            sensing_energies[i] += energy_used
            statuses[i] = "Active"

        rem = max(0.0, battery - energy_used)
        batteries[i] = rem
        consumed_energies[i] += energy_used
        if rem <= 0:
            statuses[i] = "Dead"


def simulate_network_lifetime(
    sensors,
    max_rounds=3000,
    routing_strategy="energy_aware"
):
    current_sensors = initialize_energy_columns(sensors)
    ids = current_sensors["Sensor_ID"].tolist()
    xs = current_sensors["X"].astype(float).tolist()
    ys = current_sensors["Y"].astype(float).tolist()
    batteries = current_sensors["Battery"].astype(float).tolist()
    statuses = current_sensors["Status"].tolist()
    sensing_e = current_sensors["Sensing_Energy"].astype(float).tolist()
    tx_e = current_sensors["Transmission_Energy"].astype(float).tolist()
    rx_e = current_sensors["Reception_Energy"].astype(float).tolist()
    sleep_e = current_sensors["Sleep_Energy"].astype(float).tolist()
    consumed_e = current_sensors["Energy_Consumed"].astype(float).tolist()

    total_nodes = len(ids)
    dist_to_base = [math.sqrt((50.0 - xs[i]) ** 2 + (50.0 - ys[i]) ** 2) for i in range(total_nodes)]

    first_node_dead = None
    half_nodes_dead = None
    last_node_dead = None
    half_node_threshold = math.ceil(total_nodes / 2)
    history = []

    for round_number in range(1, max_rounds + 1):
        dead_nodes = sum(1 for i in range(total_nodes) if statuses[i] == "Dead" or batteries[i] <= 0)
        if dead_nodes >= total_nodes:
            break

        next_hops, hop_distances = _fast_build_routes(
            ids, xs, ys, batteries, statuses, dist_to_base, routing_strategy
        )
        _, _, _, pdr = _fast_packet_transmission(
            batteries, statuses, tx_e, rx_e, consumed_e, next_hops, hop_distances
        )
        _fast_energy_cycle(batteries, statuses, sleep_e, sensing_e, consumed_e)

        dead_nodes = sum(1 for i in range(total_nodes) if statuses[i] == "Dead" or batteries[i] <= 0)
        active_nodes = total_nodes - dead_nodes

        history.append({
            "Round": round_number,
            "Active_Nodes": active_nodes,
            "Dead_Nodes": dead_nodes,
            "Average_Battery": round(sum(batteries) / total_nodes, 2) if total_nodes else 0.0,
            "PDR": pdr
        })

        if first_node_dead is None and dead_nodes >= 1:
            first_node_dead = round_number
        if half_nodes_dead is None and dead_nodes >= half_node_threshold:
            half_nodes_dead = round_number
        if dead_nodes >= total_nodes:
            last_node_dead = round_number
            break

    current_sensors["Battery"] = batteries
    current_sensors["Status"] = statuses
    current_sensors["Sensing_Energy"] = sensing_e
    current_sensors["Transmission_Energy"] = tx_e
    current_sensors["Reception_Energy"] = rx_e
    current_sensors["Sleep_Energy"] = sleep_e
    current_sensors["Energy_Consumed"] = consumed_e

    summary = {
        "Total_Nodes": total_nodes,
        "FND": first_node_dead,
        "HND": half_nodes_dead,
        "LND": last_node_dead,
        "Rounds_Simulated": len(history)
    }

    return summary, pd.DataFrame(history), current_sensors


def compare_routing_algorithms(sensors, max_rounds=3000):
    nearest_summary, nearest_history, _ = simulate_network_lifetime(
        sensors.copy(), max_rounds=max_rounds, routing_strategy="nearest"
    )
    energy_summary, energy_history, _ = simulate_network_lifetime(
        sensors.copy(), max_rounds=max_rounds, routing_strategy="energy_aware"
    )

    comparison = pd.DataFrame([
        {
            "Algorithm": "Nearest Node",
            "FND": nearest_summary["FND"],
            "HND": nearest_summary["HND"],
            "LND": nearest_summary["LND"]
        },
        {
            "Algorithm": "Energy-Aware",
            "FND": energy_summary["FND"],
            "HND": energy_summary["HND"],
            "LND": energy_summary["LND"]
        }
    ])

    return comparison, nearest_history, energy_history


def compare_energy_consumption(sensors, max_rounds=3000):
    results = []
    node_energy_data = []
    all_round_history = []

    ids = sensors["Sensor_ID"].tolist()
    xs = sensors["X"].astype(float).tolist()
    ys = sensors["Y"].astype(float).tolist()
    total_nodes = len(ids)
    dist_to_base = [math.sqrt((50.0 - xs[i]) ** 2 + (50.0 - ys[i]) ** 2) for i in range(total_nodes)]

    for strategy in ["nearest", "energy_aware"]:
        label = "Nearest Node" if strategy == "nearest" else "Energy-Aware"
        batteries = sensors["Battery"].astype(float).tolist()
        statuses = sensors["Status"].tolist()
        sensing_e = [0.0] * total_nodes
        tx_e = [0.0] * total_nodes
        rx_e = [0.0] * total_nodes
        sleep_e = [0.0] * total_nodes
        consumed_e = [0.0] * total_nodes

        total_generated = 0
        total_delivered = 0
        total_failed = 0
        rounds_simulated = 0

        for round_number in range(1, max_rounds + 1):
            dead_nodes = sum(1 for i in range(total_nodes) if statuses[i] == "Dead" or batteries[i] <= 0)
            if dead_nodes >= total_nodes:
                break

            rounds_simulated = round_number
            s_before = sum(sensing_e)
            t_before = sum(tx_e)
            r_before = sum(rx_e)
            sl_before = sum(sleep_e)
            c_before = sum(consumed_e)

            next_hops, hop_distances = _fast_build_routes(
                ids, xs, ys, batteries, statuses, dist_to_base, strategy
            )
            generated, delivered, failed, round_pdr = _fast_packet_transmission(
                batteries, statuses, tx_e, rx_e, consumed_e, next_hops, hop_distances
            )
            total_generated += generated
            total_delivered += delivered
            total_failed += failed

            _fast_energy_cycle(batteries, statuses, sleep_e, sensing_e, consumed_e)

            dead_nodes = sum(1 for i in range(total_nodes) if statuses[i] == "Dead" or batteries[i] <= 0)
            c_after = sum(consumed_e)

            all_round_history.append({
                "Algorithm": label,
                "Round": round_number,
                "Energy_Consumed": round(c_after - c_before, 4),
                "Cumulative_Energy": round(c_after, 4),
                "Generated_Packets": generated,
                "Delivered_Packets": delivered,
                "Failed_Packets": failed,
                "PDR": round_pdr,
                "Active_Nodes": total_nodes - dead_nodes,
                "Dead_Nodes": dead_nodes,
                "Sensing_Energy": round(sum(sensing_e) - s_before, 4),
                "Transmission_Energy": round(sum(tx_e) - t_before, 4),
                "Reception_Energy": round(sum(rx_e) - r_before, 4),
                "Sleep_Energy": round(sum(sleep_e) - sl_before, 4),
            })

            if dead_nodes >= total_nodes:
                break

        total_energy = sum(consumed_e)
        avg_remaining = sum(batteries) / total_nodes if total_nodes else 0.0
        overall_pdr = (total_delivered / total_generated * 100) if total_generated > 0 else 0.0
        energy_per_packet = (total_energy / total_delivered) if total_delivered > 0 else None

        results.append({
            "Algorithm": label,
            "Total_Energy_Consumed": round(total_energy, 4),
            "Sensing_Energy": round(sum(sensing_e), 4),
            "Transmission_Energy": round(sum(tx_e), 4),
            "Reception_Energy": round(sum(rx_e), 4),
            "Sleep_Energy": round(sum(sleep_e), 4),
            "Average_Remaining_Energy": round(avg_remaining, 2),
            "Generated_Packets": total_generated,
            "Delivered_Packets": total_delivered,
            "Failed_Packets": total_failed,
            "Overall_PDR": round(overall_pdr, 2),
            "Energy_Per_Delivered_Packet": round(energy_per_packet, 4) if energy_per_packet is not None else None,
            "Average_Energy_Per_Round": round(total_energy / rounds_simulated, 4) if rounds_simulated > 0 else 0.0,
            "Rounds_Simulated": rounds_simulated,
        })

        for i in range(total_nodes):
            node_energy_data.append({
                "Algorithm": label,
                "Sensor_ID": ids[i],
                "Sensing_Energy": round(sensing_e[i], 4),
                "Transmission_Energy": round(tx_e[i], 4),
                "Reception_Energy": round(rx_e[i], 4),
                "Sleep_Energy": round(sleep_e[i], 4),
                "Energy_Consumed": round(consumed_e[i], 4),
                "Remaining_Battery": round(batteries[i], 2),
                "Status": statuses[i],
            })

    return pd.DataFrame(results), pd.DataFrame(node_energy_data), pd.DataFrame(all_round_history)
