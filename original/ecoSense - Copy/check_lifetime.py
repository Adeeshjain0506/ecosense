
from simulation.sensors import generate_sensors
from simulation.optimization import compare_routing_algorithms

for n in [20, 50]:

    print(f"\n========== SENSOR NODES: {n} ==========")

    result, nearest_history, energy_history = (
        compare_routing_algorithms(
            generate_sensors(n),
            max_rounds=3000
        )
    )

    print("\nNETWORK LIFETIME COMPARISON:")
    print(result.to_string(index=False))

    print("\nSimulation rounds:")
    print("Nearest Node:", len(nearest_history))
    print("Energy-Aware:", len(energy_history))

print("\nALL LIFETIME TESTS COMPLETED!")
