
import math
import pandas as pd

from simulation.routing import build_routes
from simulation.network import simulate_packet_transmission
from simulation.energy import (
    initialize_energy_columns,
    simulate_energy_cycle
)


# -----------------------------------
# NETWORK LIFETIME SIMULATION
# -----------------------------------

def simulate_network_lifetime(
    sensors,
    max_rounds=3000,
    routing_strategy="energy_aware"
):
    current_sensors = initialize_energy_columns(sensors)

    total_nodes = len(current_sensors)

    first_node_dead = None
    half_nodes_dead = None
    last_node_dead = None

    half_node_threshold = math.ceil(total_nodes / 2)

    history = []

    for round_number in range(1, max_rounds + 1):

        dead_nodes = (
            (current_sensors["Status"] == "Dead") |
            (current_sensors["Battery"] <= 0)
        ).sum()

        if dead_nodes >= total_nodes:
            break

        routes = build_routes(
            current_sensors,
            strategy=routing_strategy
        )

        current_sensors, packet_summary, packet_logs = (
            simulate_packet_transmission(
                current_sensors,
                routes
            )
        )

        current_sensors = simulate_energy_cycle(
            current_sensors
        )

        dead_nodes = (
            (current_sensors["Status"] == "Dead") |
            (current_sensors["Battery"] <= 0)
        ).sum()

        active_nodes = total_nodes - dead_nodes

        history.append({
            "Round": round_number,
            "Active_Nodes": int(active_nodes),
            "Dead_Nodes": int(dead_nodes),
            "Average_Battery": round(
                current_sensors["Battery"].mean(), 2
            ),
            "PDR": packet_summary["PDR"]
        })

        if first_node_dead is None and dead_nodes >= 1:
            first_node_dead = round_number

        if (
            half_nodes_dead is None
            and dead_nodes >= half_node_threshold
        ):
            half_nodes_dead = round_number

        if dead_nodes >= total_nodes:
            last_node_dead = round_number
            break

    summary = {
        "Total_Nodes": total_nodes,
        "FND": first_node_dead,
        "HND": half_nodes_dead,
        "LND": last_node_dead,
        "Rounds_Simulated": len(history)
    }

    return summary, pd.DataFrame(history), current_sensors


# -----------------------------------
# ROUTING ALGORITHM COMPARISON
# -----------------------------------

def compare_routing_algorithms(
    sensors,
    max_rounds=3000
):

    nearest_summary, nearest_history, nearest_final = (
        simulate_network_lifetime(
            sensors.copy(),
            max_rounds=max_rounds,
            routing_strategy="nearest"
        )
    )

    energy_summary, energy_history, energy_final = (
        simulate_network_lifetime(
            sensors.copy(),
            max_rounds=max_rounds,
            routing_strategy="energy_aware"
        )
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

    return (
        comparison,
        nearest_history,
        energy_history
    )


# -----------------------------------
# ENERGY CONSUMPTION COMPARISON
# -----------------------------------

def compare_energy_consumption(
    sensors,
    max_rounds=3000
):

    results = []
    node_energy_data = []
    all_round_history = []

    energy_columns = [
        "Sensing_Energy",
        "Transmission_Energy",
        "Reception_Energy",
        "Sleep_Energy"
    ]

    for strategy in ["nearest", "energy_aware"]:

        current_sensors = initialize_energy_columns(
            sensors.copy()
        )

        # Start both experiments with fresh energy counters
        for column in energy_columns + ["Energy_Consumed"]:
            current_sensors[column] = 0.0

        total_generated = 0
        total_delivered = 0
        total_failed = 0

        history = []

        for round_number in range(1, max_rounds + 1):

            dead_nodes = (
                (current_sensors["Status"] == "Dead") |
                (current_sensors["Battery"] <= 0)
            ).sum()

            if dead_nodes >= len(current_sensors):
                break

            # Energy counters before this round
            energy_before = {
                column: current_sensors[column].sum()
                for column in energy_columns + ["Energy_Consumed"]
            }

            # Build routes
            routes = build_routes(
                current_sensors,
                strategy=strategy
            )

            # Simulate packet transmission
            current_sensors, packet_summary, packet_logs = (
                simulate_packet_transmission(
                    current_sensors,
                    routes
                )
            )

            generated = packet_summary["Generated_Packets"]
            delivered = packet_summary["Delivered_Packets"]
            failed = packet_summary["Failed_Packets"]

            total_generated += generated
            total_delivered += delivered
            total_failed += failed

            # Simulate sensing and sleep energy
            current_sensors = simulate_energy_cycle(
                current_sensors
            )

            # Energy consumed during this round
            energy_after = {
                column: current_sensors[column].sum()
                for column in energy_columns + ["Energy_Consumed"]
            }

            round_energy = (
                energy_after["Energy_Consumed"]
                - energy_before["Energy_Consumed"]
            )

            round_pdr = (
                delivered / generated * 100
                if generated > 0 else 0
            )

            dead_nodes = (
                (current_sensors["Status"] == "Dead") |
                (current_sensors["Battery"] <= 0)
            ).sum()

            round_record = {
                "Round": round_number,
                "Energy_Consumed": round(round_energy, 4),
                "Cumulative_Energy": round(
                    energy_after["Energy_Consumed"], 4
                ),
                "Generated_Packets": generated,
                "Delivered_Packets": delivered,
                "Failed_Packets": failed,
                "PDR": round(round_pdr, 2),
                "Active_Nodes": int(
                    len(current_sensors) - dead_nodes
                ),
                "Dead_Nodes": int(dead_nodes)
            }

            # Track separate energy categories per round
            for column in energy_columns:
                round_record[column] = round(
                    energy_after[column] - energy_before[column],
                    4
                )

            history.append(round_record)

            if dead_nodes >= len(current_sensors):
                break

        # -----------------------------------
        # FINAL ENERGY CALCULATIONS
        # -----------------------------------

        energy_totals = {
            column: current_sensors[column].sum()
            for column in energy_columns
        }

        total_energy = current_sensors[
            "Energy_Consumed"
        ].sum()

        average_remaining = current_sensors[
            "Battery"
        ].mean()

        overall_pdr = (
            total_delivered / total_generated * 100
            if total_generated > 0 else 0
        )

        energy_per_packet = (
            total_energy / total_delivered
            if total_delivered > 0 else None
        )

        average_round_energy = (
            total_energy / len(history)
            if history else 0
        )

        algorithm_name = (
            "Nearest Node"
            if strategy == "nearest"
            else "Energy-Aware"
        )

        # Summary table
        results.append({
            "Algorithm": algorithm_name,

            "Total Energy Consumed": round(
                total_energy, 2
            ),

            "Sensing Energy": round(
                energy_totals["Sensing_Energy"], 2
            ),

            "Transmission Energy": round(
                energy_totals["Transmission_Energy"], 2
            ),

            "Reception Energy": round(
                energy_totals["Reception_Energy"], 2
            ),

            "Sleep Energy": round(
                energy_totals["Sleep_Energy"], 2
            ),

            "Average Remaining Energy": round(
                average_remaining, 2
            ),

            "Generated Packets": total_generated,
            "Delivered Packets": total_delivered,
            "Failed Packets": total_failed,

            "Overall PDR (%)": round(
                overall_pdr, 2
            ),

            "Energy per Delivered Packet": (
                round(energy_per_packet, 4)
                if energy_per_packet is not None else None
            ),

            "Average Energy per Round": round(
                average_round_energy, 4
            ),

            "Simulation Rounds": len(history)
        })

        # Per-node energy data
        for _, sensor in current_sensors.iterrows():

            node_energy_data.append({
                "Algorithm": algorithm_name,
                "Sensor_ID": sensor["Sensor_ID"],

                "Sensing_Energy": round(
                    sensor["Sensing_Energy"], 4
                ),

                "Transmission_Energy": round(
                    sensor["Transmission_Energy"], 4
                ),

                "Reception_Energy": round(
                    sensor["Reception_Energy"], 4
                ),

                "Sleep_Energy": round(
                    sensor["Sleep_Energy"], 4
                ),

                "Energy_Consumed": round(
                    sensor["Energy_Consumed"], 4
                ),

                "Remaining_Battery": round(
                    sensor["Battery"], 4
                )
            })

        # Per-round history
        for row in history:
            row["Algorithm"] = algorithm_name
            all_round_history.append(row)

    return (
        pd.DataFrame(results),
        pd.DataFrame(node_energy_data),
        pd.DataFrame(all_round_history)
    )
