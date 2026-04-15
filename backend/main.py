import time
import os
import httpx
import asyncio
import logging
from datetime import datetime, timezone
import traceback
import json
import serial
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import SessionLocal, engine, Base
from models import SensorReadingDB, ControlStateInput
from logic.data_processing import processor
from logic.prediction import predictor
from logic.health_and_mode import calculate_health
from dotenv import load_dotenv

load_dotenv()

# Suppress noisy polling GETs from uvicorn access log
class _PollFilter(logging.Filter):
    def filter(self, record):
        msg = record.getMessage()
        return not any(x in msg for x in ['/control-state', '/latest', 'GET /ws'])

logging.getLogger("uvicorn.access").addFilter(_PollFilter())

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
last_data_time = time.time()
latest_response = {}
control_state = { "mode": "Auto", "frequency": 50.0, "relay": "Start", "action": "System Initialized" }
last_hardware_payload = {}
smoothed_latency = 0.0
active_incident = "None"
active_scenario = None
scenario_end_time = 0.0
last_serial_cmd_time = 0.0
last_serial_cmd_str = ""

FIREBASE_URL = os.getenv("FIREBASE_URL", "https://electrobytes-c81a9-default-rtdb.firebaseio.com/motorData.json")

# Serial Port Initialization
SERIAL_PORT = os.getenv("SERIAL_PORT", "COM3")
try:
    ser = serial.Serial(SERIAL_PORT, 115200, timeout=1)
    print(f"[USB Serial] Bound to {SERIAL_PORT} @ 115200 baud")
except Exception as e:
    ser = None
    print(f"[USB Serial] ERROR: Could not bind to {SERIAL_PORT}: {e}")

async def serial_reconnector():
    """Background task: silently retries COM port every 5s until connected."""
    global ser
    while True:
        await asyncio.sleep(5.0)
        if ser is None or not ser.is_open:
            try:
                ser = serial.Serial(SERIAL_PORT, 115200, timeout=1)
                print(f"[USB Serial] Reconnected to {SERIAL_PORT} @ 115200 baud")
            except Exception:
                pass  # Still locked — try again next cycle

def send_serial_command(mode: str, relay: str, frequency: float):
    global ser, last_serial_cmd_time, last_serial_cmd_str
    
    current_time = time.time()
    if current_time - last_serial_cmd_time < 0.3:
        return
        
    freq_int = int(round(float(frequency)))
    command = f"{mode.upper()}:{relay.upper()}:{freq_int}\n"
    
    if command == last_serial_cmd_str:
        return
        
    last_serial_cmd_str = command
    last_serial_cmd_time = current_time
    
    try:
        if ser and ser.is_open:
            ser.write(command.encode('utf-8'))
            print(f"[SERIAL TX] {command.strip()}")
        else:
            print(f"[SERIAL TX OFFLINE] {command.strip()} (Port not open)")
    except Exception as e:
        print(f"[SERIAL ERROR] Failed to send {command.strip()}: {e}")

def db_write(data: dict):
    db = SessionLocal()
    try:
        db_record = SensorReadingDB(**data)
        db.add(db_record)
        db.commit()
    finally:
        db.close()

async def dispatch_hardware(state_dict):
    global last_hardware_payload
    try:
        hardware_payload = {
            "mode": state_dict.get("mode", "Manual"),
            "relay": state_dict.get("relay", "Start"),
            "frequency": state_dict.get("frequency", 0.0)
        }
        
        if hardware_payload == last_hardware_payload:
            return
            
        last_hardware_payload = hardware_payload.copy()
        print(f"[Hardware Dispatch] Routing to USB Serial: {hardware_payload}")
        
        # Dispatch strictly via native pyserial layer instead of Firebase
        send_serial_command(
            hardware_payload["mode"],
            hardware_payload["relay"],
            hardware_payload["frequency"]
        )
    except Exception as e:
        print("[Hardware Dispatch] Error", e)
        traceback.print_exc()

async def firebase_poller():
    global last_data_time, latest_response, control_state, smoothed_latency
    
    fetch_url = FIREBASE_URL  # motorData.json is a flat object — fetch directly
    
    while True:
        try:
            await asyncio.sleep(0.2) # High-speed 200ms polling for real-time responsiveness
            async with httpx.AsyncClient() as client:
                response = await client.get(fetch_url, timeout=5.0)
                if response.status_code == 200:
                    data_node = response.json()
                    if not data_node or data_node == "null": continue
                    if not isinstance(data_node, dict): continue
                    
                    latest = None
                    if all(k in data_node for k in ["current", "temperature", "voltage"]):
                        latest = data_node
                    else:
                        vals = list(data_node.values())
                        if vals and isinstance(vals[0], dict) and "current" in vals[0]:
                            latest = vals[0]
                            
                    if latest and all(key in latest for key in ["current", "temperature", "voltage", "vibration", "timestamp"]):
                        
                        try:
                            ts_str = latest["timestamp"].replace("Z", "+00:00")
                            record_time = datetime.fromisoformat(ts_str).timestamp()
                        except ValueError:
                            record_time = time.time()
                            
                        current_time = time.time()
                        # 5. Maintain last valid state
                        last_data_time = current_time
                        
                        data_dict = {
                            "temperature": latest["temperature"],
                            "vibration":   latest["vibration"],
                            "current":     latest["current"],
                            "voltage":     latest["voltage"],
                            "rpm":         latest.get("rpm", 0.0),
                            "timestamp":   record_time,
                            "simulated_condition": "Firebase Live"
                        }
                        
                        global active_scenario, scenario_end_time
                        rem = scenario_end_time - current_time
                        if rem > 0 and active_scenario:
                            data_dict["simulated_condition"] = f"OVERRIDE: {active_scenario}"
                            In_val = 10.0; Nn_val = 1500.0; Vn_val = 230.0
                            if active_scenario == "Locked Rotor":
                                data_dict["rpm"] = 5.0
                                data_dict["current"] = 2.5 * In_val
                            elif active_scenario == "Overload":
                                data_dict["rpm"] = 0.7 * Nn_val
                                data_dict["current"] = 1.6 * In_val
                            elif active_scenario == "Short Circuit":
                                data_dict["current"] = 5.0 * In_val
                                data_dict["voltage"] = 0.5 * Vn_val
                            elif active_scenario == "Low Voltage":
                                data_dict["voltage"] = 0.75 * Vn_val
                                data_dict["current"] = 1.45 * In_val
                            elif active_scenario == "High Voltage":
                                data_dict["voltage"] = 1.2 * Vn_val
                            elif active_scenario == "Bearing Fault":
                                data_dict["temperature"] = 85.0
                                data_dict["vibration"] = 2.5
                            elif active_scenario == "Overheating":
                                data_dict["temperature"] = 90.0
                            elif active_scenario == "Overspeed":
                                data_dict["rpm"] = 1.2 * Nn_val
                        elif rem <= 0:
                            active_scenario = None
                        
                        processor.add_reading(data_dict)
                        asyncio.create_task(asyncio.to_thread(db_write, data_dict))
                        
                        smoothed = processor.get_smoothed_values()
                        baselines = processor.get_baselines()
                        
                        predicted_fault, conf = predictor.evaluate(smoothed)
                        score, status, alerts, actions, mode = calculate_health(smoothed, baselines)

                        if control_state["mode"] == "Auto":
                            global active_incident
                            t   = smoothed.get("temperature", latest.get("temperature", 0.0))
                            v   = smoothed.get("vibration",   latest.get("vibration",   0.0))
                            c   = smoothed.get("current",     latest.get("current",     0.0))
                            volt= smoothed.get("voltage",     latest.get("voltage",   230.0))
                            rpm = smoothed.get("rpm",         latest.get("rpm",       1500.0))

                            # Rated values (prototype)
                            In = 10.0; Nn = 1500.0; Vn = 230.0

                            global incident_start_time
                            if 'incident_start_time' not in globals():
                                incident_start_time = time.time()

                            # Hysteresis: recovery threshold is 5% below trigger
                            thr_locked_rpm = 10.0
                            thr_locked_c   = 2.0 * In
                            thr_crit_T     = 72.0 if active_incident == "CRIT_T" else 80.0
                            thr_warn_T     = 63.0 if active_incident == "WARN_T" else 70.0
                            thr_overload_c = (1.5 * In * 0.95) if active_incident == "OVERLOAD" else 1.5 * In
                            thr_overload_r = (0.8 * Nn * 1.05) if active_incident == "OVERLOAD" else 0.8 * Nn
                            thr_volt_c     = (1.4 * In * 0.95) if active_incident == "VSTRESS" else 1.4 * In
                            thr_volt_v     = (0.8 * Vn * 1.05) if active_incident == "VSTRESS" else 0.8 * Vn

                            target_relay = "START"
                            target_freq  = 35.0
                            new_incident = "None"
                            action_txt   = "Normal Auto Operation"

                            # --- FAIL-SAFE: Check if VFD applied but conditions still worsening ---
                            time_in_incident = current_time - incident_start_time
                            rate_t = processor.get_rate_of_change("temperature")
                            rate_c = processor.get_rate_of_change("current")
                            
                            is_worsening = False
                            if active_incident == "WARN_T" and rate_t > 0.1:
                                is_worsening = True
                            elif active_incident in ["OVERLOAD", "VSTRESS"] and rate_c > 0.1:
                                is_worsening = True

                            if active_incident in ["WARN_T", "OVERLOAD", "VSTRESS"] and is_worsening and time_in_incident > 15.0:
                                new_incident = "FAILSAFE_TRIP"
                                target_relay = "STOP"
                                target_freq  = 0.0
                                action_txt   = f"🚨 AUTO SHUTDOWN: {active_incident} worsening despite VFD control!"

                            # Priority 1: Locked Rotor → Immediate STOP
                            elif rpm < thr_locked_rpm and c > thr_locked_c:
                                new_incident = "LOCKED"
                                target_relay = "STOP"
                                target_freq  = 0.0
                                action_txt   = "LOCKED ROTOR — EMERGENCY STOP"

                            # Priority 2: Critical Temperature → STOP
                            elif t >= thr_crit_T:
                                new_incident = "CRIT_T"
                                target_relay = "STOP"
                                target_freq  = 0.0
                                action_txt   = "INCIDENT: Temp>=80°C. EMERGENCY STOP."

                            # Priority 3: Overload → Reduce speed
                            elif c > thr_overload_c and rpm < thr_overload_r:
                                new_incident = "OVERLOAD"
                                target_relay = "START"
                                target_freq  = 15.0
                                action_txt   = "INCIDENT: Critical Overload. Speed → 15Hz."

                            # Priority 4: Voltage Stress → Reduce speed
                            elif volt < thr_volt_v and c > thr_volt_c:
                                new_incident = "VSTRESS"
                                target_relay = "START"
                                target_freq  = 20.0
                                action_txt   = "INCIDENT: Voltage Stress. Speed → 20Hz."

                            # Priority 5: Bearing Warning (Temp+Vib) → Reduce speed
                            elif t >= thr_warn_T and v > 1.5:
                                new_incident = "WARN_T"
                                target_relay = "START"
                                target_freq  = 20.0
                                action_txt   = "INCIDENT: Bearing Warning. Speed → 20Hz."

                            # Reset timer if incident changed
                            if new_incident != active_incident:
                                incident_start_time = current_time

                            active_incident = new_incident

                            if control_state.get("relay") != target_relay or control_state.get("frequency") != target_freq:
                                control_state["relay"] = target_relay
                                control_state["frequency"] = target_freq
                                control_state["action"] = action_txt
                                asyncio.create_task(dispatch_hardware(control_state))
                        
                        # 6. Compute latency
                        raw_latency = (current_time - record_time) * 1000.0
                        if smoothed_latency == 0.0:
                            smoothed_latency = raw_latency
                        else:
                            smoothed_latency = (smoothed_latency * 0.85) + (raw_latency * 0.15)
                            
                        new_response = {
                            "status": status,
                            "health_score": round(score, 1),
                            "predicted_fault": predicted_fault,
                            "confidence": conf,
                            "alerts": alerts,
                            "recommended_action": actions,
                            "system_mode": mode,
                            "simulated_condition": data_dict.get("simulated_condition", "Firebase Live"),
                            "latency_ms": int(smoothed_latency),
                            "temperature": round(smoothed.get("temperature", latest["temperature"]), 2),
                            "current": round(smoothed.get("current", latest["current"]), 2),
                            "rpm": round(smoothed.get("rpm", 1500.0), 2),
                            "vibration": round(smoothed.get("vibration", latest["vibration"]), 2),
                            "voltage": round(smoothed.get("voltage", latest["voltage"]), 2)
                        }
                        latest_response = new_response
                        
                        ws_payload = latest_response.copy()
                        ws_payload["control_state"] = control_state
                        
                        disconnected_nodes = []
                        for conn in active_connections:
                            try:
                                await conn.send_json(ws_payload)
                            except Exception:
                                disconnected_nodes.append(conn)
                        for conn in disconnected_nodes:
                                active_connections.remove(conn)
                        
        except Exception as e:
            print(f"[Firebase HTTP Stream Broken] Reconnecting... {e}")
            await asyncio.sleep(2.0)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(firebase_poller())
    asyncio.create_task(serial_reconnector())

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)
    
    global latest_response, control_state
    if latest_response:
        try:
            ws_payload = latest_response.copy()
            ws_payload["control_state"] = control_state
            await websocket.send_json(ws_payload)
        except Exception:
            pass

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        active_connections.remove(websocket)

@app.get("/latest")
def get_latest():
    return latest_response

@app.post("/control")
async def update_control(state: ControlStateInput):
    global control_state, latest_response
    
    status = latest_response.get("status", "Normal")
    
    if control_state.get("mode") == "Auto" and state.mode != "Manual":
        raise HTTPException(status_code=403, detail="System in Auto Mode. Switch to Manual Mode prior to overriding controls.")
    
    if status == "Critical" and state.relay != "Emergency Stop":
        raise HTTPException(status_code=403, detail="FAULTS ENFORCED. Manual Override blocked until hardware drops below Critical thresholds.")
        
    control_state = state.dict()
    asyncio.create_task(dispatch_hardware(control_state))
    return control_state

@app.get("/control-state")
def get_control_state():
    return control_state

from models import ScenarioInput

@app.post("/inject-scenario")
async def inject_scenario(payload: ScenarioInput):
    global active_scenario, scenario_end_time
    active_scenario = payload.scenario
    scenario_end_time = time.time() + payload.duration
    return {"status": "success", "scenario": active_scenario, "duration": payload.duration}

@app.get("/scenario-status")
def get_scenario_status():
    global active_scenario, scenario_end_time
    rem = max(0, int(scenario_end_time - time.time()))
    if rem <= 0:
        active_scenario = None
    return {"active": active_scenario is not None, "scenario": active_scenario, "remaining_time": rem}
