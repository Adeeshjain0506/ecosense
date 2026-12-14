
import streamlit as st
import plotly.express as px
import pandas as pd

from database.db import (
    initialize_database,
    save_alert_history,
    get_alert_history
)

from simulation.sensors import generate_sensors

from simulation.alerts import (
    generate_environmental_alerts,
    get_alert_summary
)

from simulation.energy import (
    initialize_energy_columns,
    simulate_energy_cycle,
    get_energy_summary
)

from simulation.routing import build_routes

from simulation.network import simulate_packet_transmission

from simulation.optimization import (
    simulate_network_lifetime,
    compare_routing_algorithms,
    compare_energy_consumption
)


# ===================================
# PAGE CONFIGURATION
# ===================================

st.set_page_config(
    page_title="EcoSense",
    page_icon="🌱",
    layout="wide"
)

initialize_database()

st.title("🌱 EcoSense")
st.subheader("Sustainable Wireless Sensor Network Simulator")

st.write(
    "Monitor virtual sensors and explore "
    "energy-efficient wireless networks."
)


# ===================================
# SIDEBAR CONFIGURATION
# ===================================

st.sidebar.header("Network Configuration")

node_count = st.sidebar.slider(
    "Number of Sensor Nodes",
    min_value=10,
    max_value=100,
    value=20,
    step=10
)


# Initialize network
if "sensors" not in st.session_state:
    st.session_state.sensors = generate_sensors(node_count)


# Generate a new network
if st.sidebar.button("Generate Network"):

    st.session_state.sensors = generate_sensors(node_count)

    keys_to_clear = [
        "packet_summary",
        "packet_logs",
        "lifetime_summary",
        "lifetime_history",
        "routing_comparison",
        "nearest_history",
        "energy_history",
        "energy_comparison",
        "node_energy_data",
        "energy_round_history"
    ]

    for key in keys_to_clear:
        st.session_state.pop(key, None)


# Simulate one energy cycle
if st.sidebar.button("Simulate Energy Cycle"):

    st.session_state.sensors = simulate_energy_cycle(
        st.session_state.sensors
    )

    st.session_state.pop("packet_summary", None)
    st.session_state.pop("packet_logs", None)


# Initialize energy columns
st.session_state.sensors = initialize_energy_columns(
    st.session_state.sensors
)

df = st.session_state.sensors


# ===================================
# NETWORK OVERVIEW
# ===================================

summary = get_energy_summary(df)

total_energy = df["Energy_Consumed"].sum()

st.divider()
st.header("📊 Network Overview")

col1, col2, col3, col4, col5 = st.columns(5)

col1.metric(
    "Total Nodes",
    summary["Total_Nodes"]
)

col2.metric(
    "Active Nodes",
    summary["Active_Nodes"]
)

col3.metric(
    "Sleeping Nodes",
    summary["Sleeping_Nodes"]
)

col4.metric(
    "Dead Nodes",
    summary["Dead_Nodes"]
)

col5.metric(
    "Average Battery",
    f'{summary["Average_Battery"]:.2f}%'
)

col6, col7 = st.columns(2)

col6.metric(
    "Total Energy Consumed",
    f"{total_energy:.2f} units"
)

col7.metric(
    "Average Temperature",
    f'{df["Temperature"].mean():.1f} °C'
)


# ===================================
# ENERGY ANALYTICS
# ===================================

st.divider()
st.header("⚡ Energy Analytics")

st.subheader("Remaining Battery of Sensor Nodes")

battery_fig = px.bar(
    df,
    x="Sensor_ID",
    y="Battery",
    color="Status",
    title="Remaining Battery of Sensor Nodes"
)

battery_fig.update_yaxes(range=[0, 100])

st.plotly_chart(
    battery_fig,
    use_container_width=True
)


# Energy category totals
energy_columns = {
    "Sensing": "Sensing_Energy",
    "Transmission": "Transmission_Energy",
    "Reception": "Reception_Energy",
    "Sleep": "Sleep_Energy"
}

energy_breakdown = pd.DataFrame([
    {
        "Energy Type": label,
        "Energy Consumed": df[column].sum()
    }
    for label, column in energy_columns.items()
])

st.subheader("Energy Consumption Breakdown")

if energy_breakdown["Energy Consumed"].sum() > 0:

    energy_pie = px.pie(
        energy_breakdown,
        names="Energy Type",
        values="Energy Consumed",
        hole=0.4,
        title="Energy Consumption by Activity"
    )

    st.plotly_chart(
        energy_pie,
        use_container_width=True
    )

else:

    st.info(
        "Energy consumption breakdown will appear "
        "after running the simulation."
    )


# Node-wise energy consumption
st.subheader("Node-wise Energy Consumption")

st.dataframe(
    df[
        [
            "Sensor_ID",
            "Sensing_Energy",
            "Transmission_Energy",
            "Reception_Energy",
            "Sleep_Energy",
            "Energy_Consumed",
            "Battery"
        ]
    ],
    use_container_width=True,
    hide_index=True
)


# ===================================
# SMART ROUTING
# ===================================

st.divider()
st.header("🧠 Smart Routing Analysis")

routing_strategy = st.selectbox(
    "Select Routing Algorithm",
    options=["energy_aware", "nearest"],
    format_func=lambda x: (
        "Energy-Aware Routing"
        if x == "energy_aware"
        else "Nearest Node Routing"
    )
)

routes = build_routes(
    df,
    base_station=(50, 50),
    strategy=routing_strategy
)

st.subheader("Selected Routing Table")

st.dataframe(
    routes,
    use_container_width=True,
    hide_index=True
)


# ===================================
# PACKET TRANSMISSION
# ===================================

st.divider()
st.header("📡 Packet Transmission Analysis")

if st.button("🚀 Transmit Packets"):

    updated_sensors, packet_summary, packet_logs = (
        simulate_packet_transmission(df, routes)
    )

    st.session_state.sensors = updated_sensors
    st.session_state.packet_summary = packet_summary
    st.session_state.packet_logs = packet_logs

    st.rerun()


if "packet_summary" in st.session_state:

    result = st.session_state.packet_summary

    col1, col2, col3, col4 = st.columns(4)

    col1.metric(
        "Generated",
        result["Generated_Packets"]
    )

    col2.metric(
        "Delivered",
        result["Delivered_Packets"]
    )

    col3.metric(
        "Failed",
        result["Failed_Packets"]
    )

    col4.metric(
        "PDR",
        f'{result["PDR"]}%'
    )

    st.subheader("Packet Transmission Logs")

    st.dataframe(
        st.session_state.packet_logs,
        use_container_width=True,
        hide_index=True
    )

else:

    st.info(
        "Click Transmit Packets to start simulation."
    )


# ===================================
# ROUTING COMPARISON
# ===================================

st.divider()
st.header("📈 Routing Algorithm Comparison")


def routing_statistics(route_data):

    available = route_data[
        route_data["Next_Hop"] != "Unavailable"
    ]

    total_routes = len(available)

    direct_routes = (
        available["Next_Hop"] == "Base Station"
    ).sum()

    relay_routes = total_routes - direct_routes

    average_distance = (
        available["Hop_Distance"].mean()
        if total_routes > 0
        else 0
    )

    return {
        "Available Routes": total_routes,
        "Direct Routes": int(direct_routes),
        "Relay Routes": int(relay_routes),
        "Average Hop Distance": round(
            average_distance, 2
        )
    }


nearest_routes = build_routes(
    df,
    strategy="nearest"
)

energy_routes = build_routes(
    df,
    strategy="energy_aware"
)

route_comparison = pd.DataFrame([
    {
        "Algorithm": "Nearest Node",
        **routing_statistics(nearest_routes)
    },
    {
        "Algorithm": "Energy-Aware",
        **routing_statistics(energy_routes)
    }
])

st.dataframe(
    route_comparison,
    use_container_width=True,
    hide_index=True
)


# ===================================
# NETWORK LIFETIME ANALYSIS
# ===================================

st.divider()
st.header("⏳ Network Lifetime Analysis")

if st.button("🔋 Run Lifetime Simulation"):

    with st.spinner("Simulating network lifetime..."):

        lifetime_summary, lifetime_history, final_sensors = (
            simulate_network_lifetime(
                generate_sensors(node_count),
                max_rounds=3000,
                routing_strategy=routing_strategy
            )
        )

        st.session_state.lifetime_summary = lifetime_summary
        st.session_state.lifetime_history = lifetime_history

    st.success(
        "Network lifetime simulation completed!"
    )


if "lifetime_summary" in st.session_state:

    life = st.session_state.lifetime_summary
    history = st.session_state.lifetime_history

    st.subheader("Network Lifetime Metrics")

    col1, col2, col3 = st.columns(3)

    col1.metric(
        "FND",
        life["FND"] if life["FND"] is not None else "Not reached"
    )

    col2.metric(
        "HND",
        life["HND"] if life["HND"] is not None else "Not reached"
    )

    col3.metric(
        "LND",
        life["LND"] if life["LND"] is not None else "Not reached"
    )

    st.metric(
        "Total Simulation Rounds",
        life["Rounds_Simulated"]
    )

    st.subheader("Active and Dead Nodes Over Time")

    node_fig = px.line(
        history,
        x="Round",
        y=["Active_Nodes", "Dead_Nodes"],
        title="Network Node Survival Analysis"
    )

    st.plotly_chart(
        node_fig,
        use_container_width=True
    )

    st.subheader("Average Battery Over Time")

    battery_history_fig = px.line(
        history,
        x="Round",
        y="Average_Battery",
        title="Average Remaining Battery"
    )

    st.plotly_chart(
        battery_history_fig,
        use_container_width=True
    )

    st.dataframe(
        history,
        use_container_width=True,
        hide_index=True
    )

    csv_data = history.to_csv(
        index=False
    ).encode("utf-8")

    st.download_button(
        "Download Lifetime Report CSV",
        data=csv_data,
        file_name="ecosense_lifetime_report.csv",
        mime="text/csv"
    )

else:

    st.info(
        "Click Run Lifetime Simulation "
        "to calculate network lifetime."
    )


# ===================================
# ENERGY-EFFICIENT ROUTING EXPERIMENT
# ===================================

st.divider()
st.header("🏆 Energy-Efficient Routing Experiment")

st.write(
    "Compare Nearest Node and Energy-Aware routing "
    "using identical initial sensor positions and battery levels."
)

if st.button("⚡ Compare Both Algorithms"):

    with st.spinner("Running both routing experiments..."):

        routing_comparison, nearest_history, energy_history = (
            compare_routing_algorithms(
                generate_sensors(node_count),
                max_rounds=3000
            )
        )

        st.session_state.routing_comparison = routing_comparison
        st.session_state.nearest_history = nearest_history
        st.session_state.energy_history = energy_history

    st.success(
        "Routing comparison completed!"
    )


if "routing_comparison" in st.session_state:

    result = st.session_state.routing_comparison

    st.subheader("Algorithm Performance Table")

    st.dataframe(
        result,
        use_container_width=True,
        hide_index=True
    )

    nearest_fnd = result.loc[
        result["Algorithm"] == "Nearest Node",
        "FND"
    ].iloc[0]

    energy_fnd = result.loc[
        result["Algorithm"] == "Energy-Aware",
        "FND"
    ].iloc[0]

    if (
        pd.notna(nearest_fnd)
        and nearest_fnd > 0
        and pd.notna(energy_fnd)
    ):

        improvement = (
            (energy_fnd - nearest_fnd) / nearest_fnd
        ) * 100

        st.metric(
            "FND Improvement with Energy-Aware Routing",
            f"{improvement:.2f}%"
        )

    st.subheader("FND, HND and LND Comparison")

    chart_data = result.melt(
        id_vars="Algorithm",
        value_vars=["FND", "HND", "LND"],
        var_name="Lifetime Metric",
        value_name="Simulation Round"
    )

    comparison_fig = px.bar(
        chart_data,
        x="Lifetime Metric",
        y="Simulation Round",
        color="Algorithm",
        barmode="group",
        title="Network Lifetime Comparison"
    )

    st.plotly_chart(
        comparison_fig,
        use_container_width=True
    )

    st.subheader("Active Nodes Survival Comparison")

    nearest_history = st.session_state.nearest_history.copy()
    energy_history = st.session_state.energy_history.copy()

    nearest_history["Algorithm"] = "Nearest Node"
    energy_history["Algorithm"] = "Energy-Aware"

    combined_history = pd.concat(
        [nearest_history, energy_history],
        ignore_index=True
    )

    survival_fig = px.line(
        combined_history,
        x="Round",
        y="Active_Nodes",
        color="Algorithm",
        title="Active Nodes vs Simulation Rounds"
    )

    st.plotly_chart(
        survival_fig,
        use_container_width=True
    )

    st.subheader("Battery Comparison")

    battery_comparison_fig = px.line(
        combined_history,
        x="Round",
        y="Average_Battery",
        color="Algorithm",
        title="Average Battery Comparison"
    )

    st.plotly_chart(
        battery_comparison_fig,
        use_container_width=True
    )

    csv_comparison = result.to_csv(
        index=False
    ).encode("utf-8")

    st.download_button(
        "Download Routing Comparison CSV",
        data=csv_comparison,
        file_name="ecosense_routing_comparison.csv",
        mime="text/csv"
    )

else:

    st.info(
        "Click Compare Both Algorithms to run the experiment."
    )


# ===================================
# ENERGY CONSUMPTION COMPARISON
# ===================================

st.divider()
st.header("🔬 Energy Consumption Comparison")

st.write(
    "Analyze how Nearest Node and Energy-Aware routing "
    "consume energy across different network activities."
)

if st.button("📊 Run Energy Consumption Experiment"):

    with st.spinner("Analyzing energy consumption..."):

        (
            energy_comparison,
            node_energy_data,
            energy_round_history
        ) = compare_energy_consumption(
            generate_sensors(node_count),
            max_rounds=3000
        )

        st.session_state.energy_comparison = energy_comparison
        st.session_state.node_energy_data = node_energy_data
        st.session_state.energy_round_history = energy_round_history

    st.success(
        "Energy consumption experiment completed!"
    )


if "energy_comparison" in st.session_state:

    energy_result = st.session_state.energy_comparison

    st.subheader("Overall Energy Comparison")

    st.dataframe(
        energy_result,
        use_container_width=True,
        hide_index=True
    )

    st.subheader("Energy Consumption by Activity")

    category_columns = [
        "Sensing Energy",
        "Transmission Energy",
        "Reception Energy",
        "Sleep Energy"
    ]

    category_data = energy_result.melt(
        id_vars="Algorithm",
        value_vars=category_columns,
        var_name="Energy Type",
        value_name="Energy Consumed"
    )

    category_fig = px.bar(
        category_data,
        x="Energy Type",
        y="Energy Consumed",
        color="Algorithm",
        barmode="group",
        title="Energy Consumption by Activity and Algorithm"
    )

    st.plotly_chart(
        category_fig,
        use_container_width=True
    )

    st.subheader("Energy per Delivered Packet")

    packet_energy_fig = px.bar(
        energy_result,
        x="Algorithm",
        y="Energy per Delivered Packet",
        color="Algorithm",
        title="Energy Required per Successfully Delivered Packet"
    )

    st.plotly_chart(
        packet_energy_fig,
        use_container_width=True
    )

    st.subheader("Cumulative Energy Consumption Over Time")

    round_history = st.session_state.energy_round_history

    cumulative_fig = px.line(
        round_history,
        x="Round",
        y="Cumulative_Energy",
        color="Algorithm",
        title="Cumulative Energy Consumption"
    )

    st.plotly_chart(
        cumulative_fig,
        use_container_width=True
    )

    st.subheader("Individual Sensor Energy Analysis")

    node_energy = st.session_state.node_energy_data

    st.dataframe(
        node_energy,
        use_container_width=True,
        hide_index=True
    )

    st.subheader("Energy History")

    st.dataframe(
        round_history.head(20),
        use_container_width=True,
        hide_index=True
    )

    energy_csv = energy_result.to_csv(
        index=False
    ).encode("utf-8")

    st.download_button(
        "Download Energy Comparison CSV",
        data=energy_csv,
        file_name="ecosense_energy_comparison.csv",
        mime="text/csv"
    )

    node_csv = node_energy.to_csv(
        index=False
    ).encode("utf-8")

    st.download_button(
        "Download Node Energy Report CSV",
        data=node_csv,
        file_name="ecosense_node_energy_report.csv",
        mime="text/csv"
    )

else:

    st.info(
        "Click Run Energy Consumption Experiment "
        "to compare energy usage."
    )


# ===================================
# NETWORK TOPOLOGY
# ===================================

st.divider()
st.header("🌐 Sensor Network Topology")

fig = px.scatter(
    df,
    x="X",
    y="Y",
    color="Status",
    hover_name="Sensor_ID",
    hover_data=[
        "Temperature",
        "Humidity",
        "Battery"
    ],
    title="Wireless Sensor Network"
)

for _, route in routes.iterrows():

    source = df[
        df["Sensor_ID"] == route["Sensor_ID"]
    ]

    if source.empty or route["Next_Hop"] == "Unavailable":
        continue

    x1 = source.iloc[0]["X"]
    y1 = source.iloc[0]["Y"]

    if route["Next_Hop"] == "Base Station":

        x2, y2 = 50, 50

    else:

        destination = df[
            df["Sensor_ID"] == route["Next_Hop"]
        ]

        if destination.empty:
            continue

        x2 = destination.iloc[0]["X"]
        y2 = destination.iloc[0]["Y"]

    fig.add_scatter(
        x=[x1, x2],
        y=[y1, y2],
        mode="lines",
        line=dict(
            width=1.5,
            color="gray"
        ),
        showlegend=False,
        hoverinfo="skip"
    )


fig.add_scatter(
    x=[50],
    y=[50],
    mode="markers+text",
    text=["Base Station"],
    textposition="top center",
    name="Base Station",
    marker=dict(
        symbol="star",
        size=22,
        color="red"
    )
)

fig.update_layout(height=600)

st.plotly_chart(
    fig,
    use_container_width=True
)


# ===================================
# ENVIRONMENTAL READINGS
# ===================================

st.divider()
st.header("🌡️ Environmental Sensor Readings")

st.dataframe(
    df,
    use_container_width=True,
    hide_index=True
)



# ===================================
# ENVIRONMENTAL ALERTS
# ===================================

st.divider()
st.header("🚨 Environmental Alerts & Threshold Monitoring")

st.write(
    "Monitor simulated sensor readings and generate "
    "automatic alerts when configured thresholds are crossed."
)

# Threshold configuration
with st.expander(
    "⚙️ Configure Alert Thresholds",
    expanded=True
):

    col1, col2 = st.columns(2)

    with col1:

        temperature_limit = st.number_input(
            "Temperature Limit (°C)",
            min_value=0.0,
            max_value=60.0,
            value=35.0,
            step=1.0
        )

        humidity_min = st.number_input(
            "Minimum Humidity (%)",
            min_value=0.0,
            max_value=100.0,
            value=35.0,
            step=1.0
        )

    with col2:

        humidity_max = st.number_input(
            "Maximum Humidity (%)",
            min_value=0.0,
            max_value=100.0,
            value=80.0,
            step=1.0
        )

        air_quality_limit = st.number_input(
            "Air Quality Index Limit",
            min_value=0.0,
            max_value=300.0,
            value=150.0,
            step=5.0
        )


# Generate alerts
if humidity_min >= humidity_max:

    st.error(
        "Minimum humidity must be lower than maximum humidity."
    )

else:

    alerts = generate_environmental_alerts(
        df,
        temperature_limit=temperature_limit,
        humidity_min=humidity_min,
        humidity_max=humidity_max,
        air_quality_limit=air_quality_limit
    )

    alert_summary = get_alert_summary(alerts, df)

    # Alert summary
    st.subheader("Alert Summary")

    col1, col2, col3, col4 = st.columns(4)

    col1.metric(
        "Total Alerts",
        alert_summary["Total_Alerts"]
    )

    col2.metric(
        "Affected Nodes",
        alert_summary["Affected_Nodes"]
    )

    col3.metric(
        "High Alerts",
        alert_summary["High_Alerts"]
    )

    col4.metric(
        "Warning Alerts",
        alert_summary["Warning_Alerts"]
    )

    # Alert messages
    if alerts.empty:

        st.success(
            "All sensor readings are within configured thresholds."
        )

    else:

        if alert_summary["High_Alerts"] > 0:

            st.error(
                f'{alert_summary["High_Alerts"]} high-severity '
                "alerts detected!"
            )

        if alert_summary["Warning_Alerts"] > 0:

            st.warning(
                f'{alert_summary["Warning_Alerts"]} warning '
                "alerts detected."
            )

        st.subheader("Detected Environmental Alerts")

        st.dataframe(
            alerts,
            use_container_width=True,
            hide_index=True
        )

        # Download current alerts
        alert_csv = alerts.to_csv(
            index=False
        ).encode("utf-8")

        st.download_button(
            "Download Current Alert Report",
            data=alert_csv,
            file_name="ecosense_current_alerts.csv",
            mime="text/csv"
        )

    # Save alerts to SQLite
    st.subheader("💾 Save Alert Records")

    if st.button(
        "Save Current Alerts to History",
        disabled=alerts.empty
    ):

        saved_count = save_alert_history(alerts)

        st.success(
            f"{saved_count} alert records saved successfully!"
        )


# ===================================
# ALERT HISTORY
# ===================================

st.divider()
st.header("📚 Environmental Alert History")

st.write(
    "Previously saved alerts from the SQLite database."
)

history = get_alert_history(limit=500)

if history.empty:

    st.info(
        "No saved alert records yet. "
        "Generate alerts and click Save Current Alerts to History."
    )

else:

    col1, col2, col3 = st.columns(3)

    col1.metric(
        "Total Saved Records",
        len(history)
    )

    col2.metric(
        "High Severity Records",
        int((history["severity"] == "High").sum())
    )

    col3.metric(
        "Warning Records",
        int((history["severity"] == "Warning").sum())
    )

    st.subheader("Saved Alert Records")

    st.dataframe(
        history,
        use_container_width=True,
        hide_index=True
    )

    # Download historical records
    history_csv = history.to_csv(
        index=False
    ).encode("utf-8")

    st.download_button(
        "Download Complete Alert History",
        data=history_csv,
        file_name="ecosense_alert_history.csv",
        mime="text/csv"
    )


st.caption(
    "All environmental readings are software-generated simulations. "
    "Alert thresholds are configurable project-demo values."
)



# ===================================
# NODE STATUS
# ===================================

st.divider()
st.header("📌 Node Status Information")

st.write(
    "🟢 Active: Sensor is sensing and transmitting data."
)

st.write(
    "🟡 Sleeping: Sensor is conserving battery."
)

st.write(
    "🔴 Dead: Sensor has exhausted its battery."
)


# ===================================
# PROJECT INFORMATION
# ===================================

st.divider()

st.caption(
    "EcoSense | Sustainable Wireless Sensor Network Simulator"
)

st.caption(
    "All sensor readings and packet transmissions are "
    "software-generated simulations, not real-world measurements."
)
