import time
import requests
import random

URL = "https://electrobytes-c81a9-default-rtdb.firebaseio.com/motorData.json"

scenarios = [
    {"name": "Normal", "duration": 15},
    {"name": "Gradual Temp Increase", "duration": 15},
    {"name": "Increasing Vibration", "duration": 20},
    {"name": "Overload", "duration": 20},
    {"name": "Voltage Drop", "duration": 15}
]

def generate_noise():
    return {
        "temperature": random.uniform(-1, 1),
        "vibration": random.uniform(-0.1, 0.1),
        "current": random.uniform(-0.5, 0.5),
        "voltage": random.uniform(-2, 2),
        "rpm": random.uniform(-10, 10),
        "power_factor": random.uniform(-0.01, 0.01)
    }

def simulate():
    print("Starting continuous simulation loop...")
    for scenario in scenarios:
        print(f"\n--- Entering Scenario: {scenario['name']} ---")
        
        # Base realistic normal values
        base_t = 60.0
        base_v = 2.0
        base_c = 10.0
        base_vlt = 220.0
        base_r = 1500.0
        base_pf = 0.95
        
        for step in range(scenario['duration']):
            noise = generate_noise()
            
            data = {
                "temperature": base_t + noise["temperature"],
                "vibration": base_v + noise["vibration"],
                "current": base_c + noise["current"],
                "voltage": base_vlt + noise["voltage"],
                "rpm": base_r + noise["rpm"],
                "power_factor": base_pf + noise["power_factor"],
            }
            
            if scenario['name'] == "Gradual Temp Increase":
                data["temperature"] += (step * 0.8) # Gets to ~72C (warning)
            elif scenario['name'] == "Increasing Vibration":
                # Bearing wear formula: Temp + Vib both increase
                data["temperature"] += (step * 1.5)
                data["vibration"] += (step * 0.1)
            elif scenario['name'] == "Overload":
                data["current"] += (step * 0.5)
                data["rpm"] -= (step * 20.0)
            elif scenario['name'] == "Voltage Drop":
                data["voltage"] -= (step * 3.0)
                data["current"] += (step * 0.3)
                
            data["simulated_condition"] = scenario['name']
            data["timestamp"] = time.time()
            
            try:
                control_resp = requests.get("http://localhost:8000/control-state").json()
                active_relay = control_resp.get("relay", "Start")
                active_freq = control_resp.get("frequency", 50.0)
            except Exception:
                active_relay = "Start"
                active_freq = 50.0

            if active_relay in ["Stop", "Emergency Stop"]:
                data["rpm"] = random.uniform(0, 5) # Slow spinning down
                data["current"] = 0.0
                data["vibration"] = 0.0
            else:
                scale = active_freq / 50.0
                data["rpm"] *= scale
                data["current"] *= scale
            
            try:
                start_req = time.time()
                # Post flat fields directly — backend poller reads top-level keys
                payload = {
                    "temperature": round(data["temperature"], 2),
                    "vibration": round(data["vibration"], 3),
                    "current": round(data["current"], 2),
                    "voltage": round(data["voltage"], 2),
                    "rpm": round(data.get("rpm", 1500.0), 1),
                    "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
                }
                response = requests.put(URL, json=payload)
                req_latency = (time.time() - start_req) * 1000
                print(f"[{scenario['name']} step {step:02d}] Sent to Firebase | HTTP {response.status_code} | Latency: {req_latency:.1f}ms")
            except requests.exceptions.ConnectionError:
                print(f"Waiting for backend to start...")
            except Exception as e:
                print(f"Error connecting to backend: {e}")
                
            time.sleep(1)

if __name__ == "__main__":
    while True:
        simulate()
