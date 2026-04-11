import time
from fastapi import FastAPI, BackgroundTasks, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import SessionLocal, engine, Base
from models import SensorReadingDB, SensorDataInput, SystemResponse, ControlStateInput, ScenarioInput
from logic.data_processing import processor
from logic.scenarios import apply_scenario
from logic.prediction import predictor
from logic.health_and_mode import calculate_health
import asyncio

Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

active_connections: list[WebSocket] = []
last_data_time = 0
latest_response = {}
control_state = { "mode": "Auto", "frequency": 50.0, "relay": "Start", "action": "System Initialized" }
active_scenario = None
scenario_start_time = 0
scenario_duration = 0
smoothed_latency = 0.0

def db_write(data: dict):
    db = SessionLocal()
    try:
        db_record = SensorReadingDB(**data)
        db.add(db_record)
        db.commit()
    finally:
        db.close()

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        active_connections.remove(websocket)

@app.post("/sensor-data", response_model=SystemResponse)
async def receive_sensor_data(data: SensorDataInput, background_tasks: BackgroundTasks):
    global last_data_time, latest_response, control_state, active_scenario, scenario_start_time, scenario_duration, smoothed_latency
    
    current_time = time.time()
    last_data_time = current_time
    
    data_dict = data.dict()
    
    if active_scenario:
        elapsed = time.time() - scenario_start_time
        if elapsed > scenario_duration:
            active_scenario = None
        else:
            data_dict = apply_scenario(data_dict, active_scenario, elapsed, scenario_duration)
            data_dict["simulated_condition"] = f"Force: {active_scenario}"

    processor.add_reading(data_dict)
    background_tasks.add_task(db_write, data_dict)
    
    smoothed = processor.get_smoothed_values()
    baselines = processor.get_baselines()
    
    predicted_fault, conf = predictor.evaluate(smoothed)
    score, status, alerts, actions, mode = calculate_health(smoothed, baselines)
    
    if control_state["mode"] == "Auto":
        if status == "Critical":
            control_state["relay"] = "Emergency Stop"
            control_state["frequency"] = 0.0
            control_state["action"] = f"AI Override: {predicted_fault} detected"
        elif status == "Warning" and control_state["frequency"] > 30.0:
            control_state["frequency"] = 30.0
            control_state["action"] = "AI Override: Speed reduced due to warning"
    
    if current_time - last_data_time > 4.0:
        status = "Critical"
        predicted_fault = "Sensor Disconnected"
        score = 0.0
        alerts = ["No real sensor data received in 4 seconds!"]
            
    raw_latency = (time.time() - data.timestamp) * 1000.0 if data.timestamp else (time.time() - current_time) * 1000.0
    if smoothed_latency == 0.0:
        smoothed_latency = raw_latency
    else:
        smoothed_latency = (smoothed_latency * 0.85) + (raw_latency * 0.15)
        
    latest_response = {
        "status": status,
        "health_score": round(score, 1),
        "predicted_fault": predicted_fault,
        "confidence": conf,
        "alerts": alerts,
        "recommended_action": actions,
        "system_mode": mode,
        "simulated_condition": data.simulated_condition,
        "latency_ms": int(smoothed_latency)
    }

    ws_payload = {
        "data": {
            "temperature": round(smoothed.get("temperature", data.temperature), 2),
            "vibration": round(smoothed.get("vibration", data.vibration), 2),
            "current": round(smoothed.get("current", data.current), 2),
            "voltage": round(smoothed.get("voltage", data.voltage), 2),
            "rpm": round(smoothed.get("rpm", data.rpm), 2),
            "power_factor": round(smoothed.get("power_factor", data.power_factor), 2),
        },
        "insights": latest_response,
        "control": control_state
    }
    
    # Validation constraint: prevent sending invalid zero health frames unless it's a true critical event
    if latest_response.get("health_score", 0) <= 0 and latest_response.get("status") != "Critical":
        print("[DEBUG] Skipping invalid frame:", ws_payload)
        return latest_response
        
    print("[DEBUG] Broadcast WS Payload:", { "health": latest_response.get("health_score"), "status": latest_response.get("status") })
    
    for conn in active_connections:
        try:
            await conn.send_json(ws_payload)
        except Exception:
            active_connections.remove(conn)
            
    return latest_response

@app.get("/latest")
def get_latest():
    return latest_response

@app.post("/control")
def update_control(state: ControlStateInput):
    global control_state
    control_state = state.dict()
    return control_state

@app.get("/control-state")
def get_control_state():
    return control_state

@app.post("/inject-scenario")
def inject_scenario(scenario: ScenarioInput):
    global active_scenario, scenario_start_time, scenario_duration
    if active_scenario:
        raise HTTPException(status_code=400, detail="A scenario is already active")
    active_scenario = scenario.scenario
    scenario_start_time = time.time()
    scenario_duration = scenario.duration
    return {"message": "Scenario applied"}

@app.get("/scenario-status")
def get_scenario_status():
    if not active_scenario:
        return {"active": False, "scenario": None, "remaining_time": 0}
    elapsed = time.time() - scenario_start_time
    rem = max(0, int(scenario_duration - elapsed))
    return {"active": True, "scenario": active_scenario, "remaining_time": rem}
