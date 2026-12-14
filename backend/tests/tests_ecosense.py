
import unittest
import pandas as pd

from simulation.sensors import generate_sensors
from simulation.energy import (
    initialize_energy_columns,
    simulate_energy_cycle
)
from simulation.routing import build_routes
from simulation.network import simulate_packet_transmission
from simulation.alerts import generate_environmental_alerts


class TestEcoSense(unittest.TestCase):

    # Test 1: Sensor generation
    def test_sensor_generation(self):

        sensors = generate_sensors(10)

        self.assertEqual(len(sensors), 10)

        self.assertIn("Temperature", sensors.columns)
        self.assertIn("Humidity", sensors.columns)
        self.assertIn("Air_Quality", sensors.columns)


    # Test 2: Energy simulation
    def test_energy_simulation(self):

        sensors = generate_sensors(3)
        sensors = initialize_energy_columns(sensors)

        updated = simulate_energy_cycle(sensors)

        self.assertTrue(
            (updated["Battery"] <= 100).all()
        )

        self.assertTrue(
            (updated["Battery"] >= 0).all()
        )

        self.assertTrue(
            (updated["Energy_Consumed"] >= 0).all()
        )


    # Test 3: Packet transmission
    def test_packet_transmission(self):

        sensors = generate_sensors(5)
        sensors = initialize_energy_columns(sensors)

        routes = build_routes(
            sensors,
            strategy="energy_aware"
        )

        updated, summary, logs = simulate_packet_transmission(
            sensors,
            routes
        )

        self.assertEqual(
            summary["Generated_Packets"],
            summary["Delivered_Packets"] + summary["Failed_Packets"]
        )

        self.assertEqual(
            len(logs),
            summary["Generated_Packets"]
        )

        self.assertTrue(
            (updated["Battery"] >= 0).all()
        )

        energy_categories = [
            "Sensing_Energy",
            "Transmission_Energy",
            "Reception_Energy",
            "Sleep_Energy"
        ]

        category_total = updated[energy_categories].sum(axis=1)

        difference = (
            category_total - updated["Energy_Consumed"]
        ).abs()

        self.assertTrue(
            (difference < 0.000001).all()
        )


    # Test 4: Environmental alerts
    def test_environmental_alerts(self):

        sensors = pd.DataFrame([
            {
                "Sensor_ID": "S1",
                "Temperature": 36,
                "Humidity": 30,
                "Air_Quality": 160
            },
            {
                "Sensor_ID": "S2",
                "Temperature": 25,
                "Humidity": 50,
                "Air_Quality": 100
            },
            {
                "Sensor_ID": "S3",
                "Temperature": 30,
                "Humidity": 85,
                "Air_Quality": 150
            }
        ])

        alerts = generate_environmental_alerts(sensors)

        self.assertEqual(len(alerts), 4)

        self.assertEqual(
            alerts["Sensor_ID"].nunique(),
            2
        )


    # Test 5: Invalid humidity thresholds
    def test_invalid_humidity_thresholds(self):

        sensors = generate_sensors(3)

        with self.assertRaises(ValueError):

            generate_environmental_alerts(
                sensors,
                humidity_min=80,
                humidity_max=35
            )


if __name__ == "__main__":
    unittest.main()
