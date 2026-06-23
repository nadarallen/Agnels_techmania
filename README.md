# 🏆 Induction Motor Health Monitoring System (IMHMS)
### *3rd Place Winner — Agnel's Techmania Hackathon*

An industrial-grade IoT-based predictive maintenance and control system for multiple induction motors. This project leverages an **ESP32 microcontroller**, a real-time **Firebase telemetry pipeline**, a **FastAPI backend** running digital signal processing (DSP) and predictive heuristics, a **React Web Dashboard**, and a **Flutter Mobile Companion App** to ensure 24/7 monitoring, anomaly detection, and closed-loop safety controls.

---

## 📌 System Architecture

The system features a multi-tiered architecture that spans physical sensors, edge telemetry, cloud brokers, and operator consoles (both web and mobile).

```mermaid
graph TD
    %% Nodes
    subgraph Physical Hardware Layer
        ESP32[ESP32 Microcontroller]
        Motor[Induction Motor]
        VFD[Variable Frequency Drive]
        Relay[Physical Control Relay]
    end

    subgraph Telemetry & Cloud Layer
        Simulation[Python Telemetry Simulator]
        Firebase[Firebase Realtime Database]
    end

    subgraph Core Processing Layer
        FastAPI[FastAPI Backend Server]
        SQLite[(SQLite DB)]
        DSP[DSP & EMA Smoothing Engine]
        AI[AI Fault Prediction Engine]
        CtrlEngine[Auto-Mitigation Control Engine]
    end

    subgraph Visualization & Operator Layer
        ReactDash[React Web Dashboard]
        FlutterApp[Flutter Mobile App]
    end

    %% Connections
    Motor -->|Vibration/Temp/I/V/RPM Sensors| ESP32
    ESP32 <-->|USB Serial ASCII Protocol| FastAPI
    FastAPI -->|Command: MODE:RELAY:FREQ| ESP32
    ESP32 -->|PWM / Pin Control| VFD
    ESP32 -->|On/Off Signal| Relay
    VFD -->|Adjust Frequency| Motor
    Relay -->|Cut Power| Motor

    %% Simulation Flow
    Simulation -->|REST PUT| Firebase
    FastAPI -->|HTTP GET/State Override| Simulation
    Firebase -->|200ms Async Poller| FastAPI

    %% Backend Processing
    FastAPI -->|Raw Telemetry| DSP
    DSP -->|Smoothed Values| AI
    DSP -->|Smoothed Values| CtrlEngine
    AI -->|Predictive Faults| FastAPI
    CtrlEngine -->|Control Command Override| FastAPI
    FastAPI -->|Insert Records| SQLite

    %% Client Communication
    FastAPI <-->|WebSocket Stream /ws| ReactDash
    FastAPI <-->|HTTP REST & WebSockets| FlutterApp
```

### Telemetry Pipeline & Control Flow
1. **Physical Layer / Edge Simulation**: Motor telemetry (Temperature, Vibration, Current, Voltage, RPM) is generated either by physical sensors hooked to the **ESP32** or the **Python Telemetry Simulator**.
2. **Cloud Brokering**: Data is streamed in real-time to the cloud via **Firebase Realtime Database (RTDB)**.
3. **Ingestion & Processing**: The **FastAPI backend** acts as the brains, polling the Firebase RTDB at high-speed (200ms latency) to ingest raw telemetry, apply smoothing algorithms, calculate health scores, and predict fault trajectories.
4. **Closed-Loop Mitigation**: If a fault is predicted and the system is in **Auto Mode**, the FastAPI server automatically determines the optimal mitigation speed/state, and dispatches command packets (`MODE:RELAY:FREQUENCY`) via **USB Serial** (COM3 @ 115200) to the physical **ESP32** driving the motor.
5. **Real-time Operators**: Operators monitor status updates instantly:
   - **React Dashboard**: Provides charts, control parameters, and fault scenario injection via a high-speed WebSocket interface.
   - **Flutter Mobile App**: Provides field operators on the factory floor with full diagnostics, active alerts, and manual controls.

---

## 📸 UI & Operator Showroom

The operator controls are distributed across a dedicated desktop web interface and a cross-platform mobile application.

### React Web Dashboard (Desktop Operator Console)
The desktop dashboard provides comprehensive real-time visualization, telemetry history, fault prediction gauges, active alert tickers, and scenario injectors for testing.

<p align="center">
  <img src="UI/3.jpg" width="49%" alt="React Web Dashboard - Telemetry View" />
  <img src="UI/4.jpg" width="49%" alt="React Web Dashboard - Control Panel" />
</p>

### Flutter Mobile App (Field Operator Console)
Designed for operators on the factory floor. Features tabs for direct **Control & Real-time Gauges** (Speed, Temp, Current, Voltage) and **Diagnostics** (AI Fault Trajectory, Alert Logs, & Action Logs).

<p align="center">
  <img src="UI/1.jpg" width="45%" alt="Flutter App - Control & Sensor Gauges" />
  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <img src="UI/2.jpg" width="45%" alt="Flutter App - AI Predictions & Terminal Logs" />
</p>

---

## 🛠️ Technology Stack

| Layer / Component | Technology | Role |
| :--- | :--- | :--- |
| **Edge Hardware** | ESP32, C++ (Arduino IDE) | Reads physical sensors, implements hardware watchdog, executes VFD speed scaling and relay actions. |
| **Telemetry Broker** | Firebase Realtime Database | Cloud-hosted NoSQL datastore for low-latency streaming of telemetry. |
| **Backend API** | FastAPI (Python 3.10+) | Heart of the system; manages business logic, DSP, anomaly detection, database logs, and client routing. |
| **Caching & Sync** | Uvicorn, WebSockets | Streams high-speed JSON updates to client applications simultaneously. |
| **Data Storage** | SQLite, SQLAlchemy ORM | Local relational storage for telemetry persistence and historical reporting. |
| **Web Dashboard** | React, Vite, Tailwind CSS, Recharts | Sleek, glassmorphic operator dashboard displaying real-time gauges, time-series data, and configuration parameters. |
| **Mobile Application**| Flutter, Dart, Provider | Cross-platform (iOS/Android) mobile application using WebSockets/HTTP GET for field diagnostics and overrides. |

---

## 🧠 Advanced Algorithms & Heuristics

### 1. Digital Signal Processing (DSP)
Sensors are highly susceptible to electromagnetic interference in industrial environments. To prevent false positives, a digital Exponential Moving Average (EMA) filter is applied to incoming raw metrics:

$$S_t = \alpha \cdot Y_t + (1 - \alpha) \cdot S_{t-1}$$

*   $S_t$: Smoothed value at timestamp $t$
*   $Y_t$: Raw sensor measurement
*   $\alpha$: Smoothing coefficient (set to **$0.15$** to prioritize rapid response while filtering spikes)

---

### 2. Multi-Priority Fault Detection Matrix

The AI Prediction Engine classifies anomalies into specific fault categories. To avoid transient triggers (such as motor starting current), a **Persistence Filter** is used: a fault is only confirmed if it persists for **3 consecutive cycles**.

| Fault Type | Mathematical Rule / Condition | Health Score Penalty | Mitigation Action (Auto Mode) |
| :--- | :--- | :--- | :--- |
| **Locked Rotor** | $RPM < 10 \text{ and } I > 2.0 \cdot I_n$ | **-60.0** | **Emergency Stop** (Relay De-energized, $0\text{Hz}$) |
| **Bearing Fault** | $T > 80^\circ\text{C} \text{ and } Vib > 2.0\text{ mm/s}$ | **-40.0** | **Emergency Stop** (Thermal Runaway Prevention) |
| **Bearing Warning**| $T > 70^\circ\text{C} \text{ and } Vib > 1.5\text{ mm/s}$ | **-20.0** | Scale speed down to **$20\text{Hz}$** (Reduce bearing load) |
| **Critical Overload** | $I > 1.5 \cdot I_n \text{ and } RPM < 0.8 \cdot N_n$ | **-35.0** | Scale speed down to **$15\text{Hz}$** to alleviate load |
| **Overload Warning**| $I > 1.2 \cdot I_n \text{ and } RPM < 0.9 \cdot N_n$ | **-15.0** | Flag warning; prompt operator action |
| **Voltage Stress (Crit)** | $V < 0.8 \cdot V_n \text{ and } I > 1.4 \cdot I_n$ | **-30.0** | Scale speed down to **$20\text{Hz}$** to limit winding heat |
| **Voltage Stress (Warn)**| $V < 0.9 \cdot V_n \text{ and } I > 1.2 \cdot I_n$ | **-12.0** | Flag warning; prompt grid voltage verification |
| **Overtemperature** | $T > 80^\circ\text{C}$ (Standalone) | **-15.0** | Scale speed down / trigger thermal shutdown |

*Baselines: $V_n = 230\text{V}$, $I_n = 10\text{A}$, $N_n = 1500\text{RPM}$*

---

### 3. Fail-Safe Closed-Loop Trip
An industry-standard feedback system is implemented to prevent catastrophic failure:
1. **Dynamic Frequency Control**: When warnings occur (e.g. Overload, Voltage Stress, Bearing degradation), the system transitions speed down (e.g., $15\text{Hz} - 20\text{Hz}$) using the VFD.
2. **Thermal & Current Derivative Monitoring**: The backend monitors the rate-of-change (derivative) of Temperature and Current:
   
   $$\text{Rate of Change} = \frac{X_t - X_{t-1}}{\Delta t}$$

3. **Fail-Safe Trip**: If the rate of change remains positive (conditions continue to worsen) for **$\ge 15$ seconds** despite speed mitigation, the system performs a **FAIL-SAFE TRIP** (Emergency Relay Stop, $0\text{Hz}$) to protect physical windings from melting.

---

### 4. Time-to-Failure (TTF) Estimation
To support predictive maintenance, the engine performs linear extrapolation based on the current rates of change to predict exactly how many seconds remain before reaching critical safety thresholds:

$$T_{TTF} = \frac{\text{Critical Threshold} - \text{Current Smoothed Value}}{\text{Rate of Change}}$$

---

## 🔒 Edge Safety Watchdog
The **ESP32 Firmware** operates with strict safety compliance:
- It runs a software watchdog. If the FastAPI backend crashes, the serial connection drops, or cable is severed for **$> 5$ seconds**, the ESP32 automatically triggers an **Emergency Stop**, pulling the motor pin `LOW` to prevent uncontrolled motor spin.

---

## 📂 Project Directory Structure

```
Agnels_techmania/
├── esp32_firmware/
│   └── serial_control.ino      # ESP32 C++ Sketch with ASCII protocol & Watchdog
├── backend/
│   ├── main.py                 # FastAPI backend & Firebase/Serial communication
│   ├── database.py             # SQLite configuration using SQLAlchemy
│   ├── models.py               # Pydantic schemas & SQLite models
│   ├── logic/
│   │   ├── data_processing.py  # DSP Exponential Moving Average logic
│   │   ├── health_and_mode.py  # Health scoring rules & priority calculations
│   │   ├── prediction.py       # Fault classification & Time-to-Failure engine
│   │   └── scenarios.py        # Scenario constants definitions
│   └── requirements.txt        # Backend dependencies
├── frontend/
│   ├── src/                    # React Web App (Vite, Tailwind, Recharts)
│   ├── package.json
│   └── tailwind.config.js
├── mobile/
│   ├── lib/                    # Flutter App (Provider state, WebSockets)
│   └── pubspec.yaml
└── simulation/
    └── simulate.py             # Telemetry generator uploading to Firebase
```

---

## 🚀 Getting Started

### 📋 Prerequisites
- **Python 3.10+** (Backend & Simulation)
- **Node.js v16+** (React Web App)
- **Flutter SDK** (Mobile App)
- **Arduino IDE** (To flash ESP32)

---

### 📥 Setup Instructions

#### 1. Hardware Setup (ESP32)
1. Open `esp32_firmware/serial_control.ino` in Arduino IDE.
2. Connect your ESP32 via USB and select the corresponding board and port (e.g. `COM3`).
3. Compile and Upload the firmware. Pin `GPIO 2` drives the relay/motor.

#### 2. Backend Server Configuration
Create a `.env` file in the `backend/` directory:
```env
SERIAL_PORT=COM3
FIREBASE_URL=https://electrobytes-c81a9-default-rtdb.firebaseio.com/motorData.json
```
Run setup:
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

#### 3. Run the Telemetry Simulator
The simulator generates live telemetry (normal operation vs. fault scenarios) and posts them directly to Firebase:
```bash
cd simulation
pip install requests
python simulate.py
```

#### 4. Run the Web Dashboard
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

#### 5. Run the Mobile App
Open `mobile/lib/config/api_config.dart` and modify the IP to match your backend machine's local IP:
```dart
static const String baseUrl = "http://<YOUR_LOCAL_IP>:8000";
```
Launch the mobile app:
```bash
cd mobile
flutter pub get
flutter run
```

---

## 🏆 Key Hackathon Highlights
- **Real-Time Responsiveness**: Polling and WebSocket streaming achieved sub-50ms data-to-screen updates.
- **Fail-Safe Robustness**: Demonstrated real-time recovery on physical hardware by cutting motor power instantly when the watchdog timeout triggered or bearing faults were injected.
- **Operator Multi-Device Sync**: Simultaneous WebSocket sync across the mobile app, dashboard, and backend database ensured cohesive monitoring on the factory floor.
