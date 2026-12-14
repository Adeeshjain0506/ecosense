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

    batteries = sensors["Battery"].astype(float).tolist()
    statuses = sensors["Status"].tolist()
    sleep_energies = sensors["Sleep_Energy"].astype(float).tolist()
    sensing_energies = sensors["Sensing_Energy"].astype(float).tolist()
    consumed_energies = sensors["Energy_Consumed"].astype(float).tolist()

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

        remaining_battery = max(0.0, battery - energy_used)
        batteries[i] = remaining_battery
        consumed_energies[i] += energy_used

        if remaining_battery <= 0:
            statuses[i] = "Dead"

    sensors["Battery"] = batteries
    sensors["Status"] = statuses
    sensors["Sleep_Energy"] = sleep_energies
    sensors["Sensing_Energy"] = sensing_energies
    sensors["Energy_Consumed"] = consumed_energies

    return sensors


def get_energy_summary(sensors):
    total_nodes = len(sensors)
    active_nodes = (sensors["Status"] == "Active").sum()
    sleeping_nodes = (sensors["Status"] == "Sleeping").sum()
    dead_nodes = (sensors["Status"] == "Dead").sum()
    average_battery = sensors["Battery"].mean()

    return {
        "Total_Nodes": total_nodes,
        "Active_Nodes": int(active_nodes),
        "Sleeping_Nodes": int(sleeping_nodes),
        "Dead_Nodes": int(dead_nodes),
        "Average_Battery": round(average_battery, 2),
        "Total_Energy_Consumed": round(sensors["Energy_Consumed"].sum(), 4)
    }
