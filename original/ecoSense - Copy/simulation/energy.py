
import pandas as pd


def initialize_energy_columns(sensors):
    sensors = sensors.copy()

    energy_columns = [
        "Sensing_Energy",
        "Transmission_Energy",
        "Reception_Energy",
        "Sleep_Energy",
        "Energy_Consumed"
    ]

    for column in energy_columns:
        if column not in sensors.columns:
            sensors[column] = 0.0

    return sensors


def simulate_energy_cycle(
    sensors,
    sensing_cost=0.05,
    sleep_cost=0.01,
    sleep_threshold=20.0
):
    sensors = initialize_energy_columns(sensors)

    for index in sensors.index:

        battery = float(sensors.at[index, "Battery"])
        status = sensors.at[index, "Status"]

        # Dead nodes cannot consume more energy
        if status == "Dead" or battery <= 0:
            sensors.at[index, "Battery"] = 0.0
            sensors.at[index, "Status"] = "Dead"
            continue

        # Low battery nodes enter sleep mode
        if battery <= sleep_threshold:

            energy_used = min(battery, sleep_cost)

            sensors.at[index, "Sleep_Energy"] += energy_used

            sensors.at[index, "Status"] = "Sleeping"

        else:

            energy_used = min(battery, sensing_cost)

            sensors.at[index, "Sensing_Energy"] += energy_used

            sensors.at[index, "Status"] = "Active"

        # Update battery without rounding
        remaining_battery = max(
            0.0,
            battery - energy_used
        )

        sensors.at[index, "Battery"] = remaining_battery

        # Update total energy consumption
        sensors.at[index, "Energy_Consumed"] += energy_used

        # Check node status
        if remaining_battery <= 0:
            sensors.at[index, "Status"] = "Dead"

    return sensors


def get_energy_summary(sensors):

    total_nodes = len(sensors)

    active_nodes = (
        sensors["Status"] == "Active"
    ).sum()

    sleeping_nodes = (
        sensors["Status"] == "Sleeping"
    ).sum()

    dead_nodes = (
        sensors["Status"] == "Dead"
    ).sum()

    average_battery = sensors["Battery"].mean()

    return {
        "Total_Nodes": total_nodes,
        "Active_Nodes": int(active_nodes),
        "Sleeping_Nodes": int(sleeping_nodes),
        "Dead_Nodes": int(dead_nodes),
        "Average_Battery": round(average_battery, 2),
        "Total_Energy_Consumed": round(
            sensors["Energy_Consumed"].sum(), 4
        )
    }
