from typing import Literal, Optional
import io
import math
from pathlib import Path
import pandas as pd
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from simulation.sensors import generate_sensors
from simulation.energy import (
    initialize_energy_columns,
    simulate_energy_cycle,
    get_energy_summary,
)
from simulation.routing import build_routes
from simulation.network import simulate_packet_transmission
from simulation.optimization import (
    simulate_network_lifetime,
    compare_routing_algorithms,
    compare_energy_consumption,
)
from simulation.alerts import (
    generate_environmental_alerts,
    get_alert_summary,
)
from database.db import (
    initialize_database,
    save_alert_history,
    get_alert_history,
)

app = FastAPI(
    title="EcoSense API",
    description="Sustainable Wireless Sensor Network Simulator REST API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def df_to_records(df: pd.DataFrame) -> list[dict]:
    if df is None or df.empty:
        return []
    clean = df.where(pd.notnull(df), None)
    records = clean.to_dict(orient="records")
    for row in records:
        for k, v in row.items():
            if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
                row[k] = None
    return records


class NetworkState:
    def __init__(self) -> None:
        self.number_of_nodes: int = 20
        self.seed: int = 42
        self.strategy: str = "energy_aware"
        self.thresholds = {
            "temperature_limit": 35.0,
            "humidity_min": 35.0,
            "humidity_max": 80.0,
            "air_quality_limit": 150.0,
        }
        self.sensors: pd.DataFrame = pd.DataFrame()
        self.routes: pd.DataFrame = pd.DataFrame()
        self.packet_summary: dict = {
            "Generated_Packets": 0,
            "Delivered_Packets": 0,
            "Failed_Packets": 0,
            "PDR": 0.0,
        }
        self.packet_logs: pd.DataFrame = pd.DataFrame()
        self.alerts: pd.DataFrame = pd.DataFrame()
        self.lifetime_result: Optional[dict] = None
        self.routing_comparison: Optional[dict] = None
        self.energy_comparison: Optional[dict] = None
        initialize_database()
        self.reset(number_of_nodes=20, seed=42)

    def reset(self, number_of_nodes: int = 20, seed: int = 42) -> None:
        self.number_of_nodes = number_of_nodes
        self.seed = seed
        self.sensors = initialize_energy_columns(
            generate_sensors(number_of_nodes=number_of_nodes, seed=seed)
        )
        self.routes = build_routes(self.sensors, strategy=self.strategy)
        self.packet_summary = {
            "Generated_Packets": 0,
            "Delivered_Packets": 0,
            "Failed_Packets": 0,
            "PDR": 0.0,
        }
        self.packet_logs = pd.DataFrame()
        self.alerts = generate_environmental_alerts(self.sensors, **self.thresholds)
        self.lifetime_result = None
        self.routing_comparison = None
        self.energy_comparison = None


state = NetworkState()


class GenerateNetworkRequest(BaseModel):
    number_of_nodes: int = Field(20, ge=10, le=100)
    seed: int = Field(42, ge=0, le=100000)


class StrategyRequest(BaseModel):
    strategy: Literal["nearest", "energy_aware"]


class LifetimeRequest(BaseModel):
    max_rounds: int = Field(3000, ge=10, le=10000)
    routing_strategy: Literal["nearest", "energy_aware"] = "energy_aware"


class CompareRequest(BaseModel):
    max_rounds: int = Field(3000, ge=10, le=10000)


class AlertThresholdsRequest(BaseModel):
    temperature_limit: float = 35.0
    humidity_min: float = 35.0
    humidity_max: float = 80.0
    air_quality_limit: float = 150.0


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "EcoSense API"}


@app.get("/api/state")
def get_state():
    summary = get_energy_summary(state.sensors)
    avg_temp = round(float(state.sensors["Temperature"].mean()), 2) if not state.sensors.empty else 0.0
    summary["Average_Temperature"] = avg_temp
    summary["PDR"] = state.packet_summary.get("PDR", 0.0)
    return {
        "number_of_nodes": state.number_of_nodes,
        "seed": state.seed,
        "strategy": state.strategy,
        "summary": summary,
        "sensors": df_to_records(state.sensors),
        "routes": df_to_records(state.routes),
        "packet_summary": state.packet_summary,
        "packet_logs": df_to_records(state.packet_logs),
        "alerts": df_to_records(state.alerts),
        "alert_summary": get_alert_summary(state.alerts, state.sensors),
        "thresholds": state.thresholds,
    }


@app.post("/api/network/generate")
def generate_network(req: GenerateNetworkRequest):
    state.reset(number_of_nodes=req.number_of_nodes, seed=req.seed)
    return get_state()


@app.post("/api/network/reset")
def reset_network():
    state.reset(number_of_nodes=state.number_of_nodes, seed=state.seed)
    return get_state()


@app.post("/api/routing/strategy")
def set_strategy(req: StrategyRequest):
    state.strategy = req.strategy
    state.routes = build_routes(state.sensors, strategy=state.strategy)
    return {"strategy": state.strategy, "routes": df_to_records(state.routes)}


@app.post("/api/simulation/energy-cycle")
def run_energy_cycle():
    state.sensors = simulate_energy_cycle(state.sensors)
    state.routes = build_routes(state.sensors, strategy=state.strategy)
    return get_state()


@app.post("/api/simulation/packets")
def run_packet_simulation():
    state.routes = build_routes(state.sensors, strategy=state.strategy)
    updated_sensors, packet_summary, packet_logs = simulate_packet_transmission(
        state.sensors, state.routes
    )
    state.sensors = updated_sensors
    state.packet_summary = packet_summary
    state.packet_logs = packet_logs
    state.routes = build_routes(state.sensors, strategy=state.strategy)
    return get_state()


@app.post("/api/simulation/lifetime")
def run_lifetime(req: LifetimeRequest):
    summary, history_df, final_sensors = simulate_network_lifetime(
        state.sensors.copy(),
        max_rounds=req.max_rounds,
        routing_strategy=req.routing_strategy,
    )
    state.lifetime_result = {
        "summary": summary,
        "history": df_to_records(history_df),
        "history_df": history_df,
        "routing_strategy": req.routing_strategy,
    }
    return {
        "summary": summary,
        "history": state.lifetime_result["history"],
        "routing_strategy": req.routing_strategy,
    }


@app.post("/api/simulation/compare-routing")
def run_compare_routing(req: CompareRequest):
    comparison_df, nearest_history, energy_history = compare_routing_algorithms(
        state.sensors.copy(), max_rounds=req.max_rounds
    )
    state.routing_comparison = {
        "comparison": df_to_records(comparison_df),
        "nearest_history": df_to_records(nearest_history),
        "energy_history": df_to_records(energy_history),
    }
    return state.routing_comparison


@app.post("/api/simulation/compare-energy")
def run_compare_energy(req: CompareRequest):
    comparison_df, node_energy_df, round_history_df = compare_energy_consumption(
        state.sensors.copy(), max_rounds=req.max_rounds
    )
    state.energy_comparison = {
        "comparison": df_to_records(comparison_df),
        "node_energy": df_to_records(node_energy_df),
        "round_history": df_to_records(round_history_df),
        "comparison_df": comparison_df,
        "node_energy_df": node_energy_df,
    }
    return {
        "comparison": state.energy_comparison["comparison"],
        "node_energy": state.energy_comparison["node_energy"],
        "round_history": state.energy_comparison["round_history"],
    }


@app.post("/api/alerts/evaluate")
def evaluate_alerts(req: AlertThresholdsRequest):
    if req.humidity_min >= req.humidity_max:
        raise HTTPException(
            status_code=400,
            detail="Minimum humidity must be lower than maximum humidity.",
        )
    state.thresholds = req.model_dump()
    state.alerts = generate_environmental_alerts(state.sensors, **state.thresholds)
    return {
        "alerts": df_to_records(state.alerts),
        "alert_summary": get_alert_summary(state.alerts, state.sensors),
        "thresholds": state.thresholds,
    }


@app.post("/api/alerts/save")
def save_alerts():
    try:
        saved_count = save_alert_history(state.alerts)
        return {"saved_count": saved_count}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.get("/api/alerts/history")
def read_alert_history(limit: int = 500):
    history_df = get_alert_history(limit=limit)
    return {"history": df_to_records(history_df)}


@app.get("/api/export/{report_type}")
def export_csv(report_type: str):
    mapping = {
        "sensors": state.sensors,
        "routes": state.routes,
        "packets": state.packet_logs,
        "alerts": state.alerts,
        "lifetime": (
            state.lifetime_result["history_df"]
            if state.lifetime_result is not None
            else pd.DataFrame()
        ),
        "energy_comparison": (
            state.energy_comparison["comparison_df"]
            if state.energy_comparison is not None
            else pd.DataFrame()
        ),
        "node_energy": (
            state.energy_comparison["node_energy_df"]
            if state.energy_comparison is not None
            else pd.DataFrame()
        ),
    }
    if report_type not in mapping:
        raise HTTPException(status_code=404, detail=f"Unknown report type: {report_type}")

    df = mapping[report_type]
    if df is None or df.empty:
        raise HTTPException(
            status_code=400,
            detail=f"No data available for '{report_type}'. Run the corresponding simulation first.",
        )

    buf = io.StringIO()
    df.to_csv(buf, index=False)
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="ecosense_{report_type}.csv"'},
    )


FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        target = FRONTEND_DIST / full_path
        if full_path and target.is_file():
            return FileResponse(target)
        return FileResponse(FRONTEND_DIST / "index.html")
