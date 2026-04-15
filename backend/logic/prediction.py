# ============================================================
#  Motor Fault Prediction Engine
#  Detects fault TYPE based on correlated parameter trends
#  + estimates time-to-failure using rate-of-change
# ============================================================

from logic.data_processing import processor

# Rated baselines (must match health_and_mode.py)
Vn = 230.0
In = 10.0
Nn = 1500.0

FAULT_CONFIGS = {
    "Bearing Fault": {
        "description": "Simultaneous temp & vibration rise — bearing wear",
        "key_line": "Simultaneous increase in temperature and vibration strongly indicates bearing degradation.",
    },
    "Overload": {
        "description": "High current with low RPM — motor under excessive load",
        "key_line": "High current with reduced speed indicates the motor is struggling under excessive load.",
    },
    "Voltage Stress": {
        "description": "Low voltage forcing excess current draw — thermal risk",
        "key_line": "Low voltage forces the motor to draw excessive current, accelerating thermal damage.",
    },
    "Locked Rotor": {
        "description": "Zero RPM with extreme overcurrent — shaft jammed",
        "key_line": "Zero speed with extremely high current indicates a locked rotor — requiring immediate shutdown.",
    },
    "Overtemperature": {
        "description": "Standalone thermal overrun",
        "key_line": "Sustained high temperature risks insulation damage and bearing seizure.",
    },
}


class PredictionEngine:
    def __init__(self):
        self.fault_persistence = {k: 0 for k in FAULT_CONFIGS}
        self.current_predicted_fault = "None"
        self.current_confidence = 0.0
        # Rate-of-change tracking for time-to-failure
        self._prev_values = {}
        self._prev_time   = None

    def evaluate(self, smoothed: dict) -> tuple[str, float]:
        import time

        t    = smoothed.get("temperature", 40.0)
        vib  = smoothed.get("vibration",   0.5)
        c    = smoothed.get("current",     In)
        volt = smoothed.get("voltage",     Vn)
        rpm  = smoothed.get("rpm",         Nn)

        t_trend    = processor.get_trend("temperature")
        v_trend    = processor.get_trend("vibration")
        c_trend    = processor.get_trend("current")
        volt_trend = processor.get_trend("voltage")

        detected  = []
        confidences = {}

        # ── 1. BEARING FAULT ──────────────────────────────────
        if t > 80 and vib > 2.0:
            detected.append("Bearing Fault")
            confidences["Bearing Fault"] = 95.0
        elif t > 70 and vib > 1.5:
            detected.append("Bearing Fault")
            confidences["Bearing Fault"] = 78.0
        elif v_trend == "increasing" and t_trend == "increasing":
            detected.append("Bearing Fault")
            confidences["Bearing Fault"] = 65.0

        # ── 2. LOCKED ROTOR (highest priority) ───────────────
        if rpm < 10 and c > 2.0 * In:
            detected.append("Locked Rotor")
            confidences["Locked Rotor"] = 99.0

        # ── 3. OVERLOAD ───────────────────────────────────────
        if c > 1.5 * In and rpm < 0.8 * Nn:
            detected.append("Overload")
            confidences["Overload"] = 92.0
        elif c > 1.2 * In and rpm < 0.9 * Nn:
            detected.append("Overload")
            confidences["Overload"] = 75.0

        # ── 4. VOLTAGE STRESS ─────────────────────────────────
        if volt < 0.8 * Vn and c > 1.4 * In:
            detected.append("Voltage Stress")
            confidences["Voltage Stress"] = 91.0
        elif volt < 0.9 * Vn and c > 1.2 * In:
            detected.append("Voltage Stress")
            confidences["Voltage Stress"] = 74.0
        elif volt_trend == "decreasing" and c_trend == "increasing":
            detected.append("Voltage Stress")
            confidences["Voltage Stress"] = 60.0

        # ── 5. OVERTEMPERATURE (standalone) ──────────────────
        if t > 80 and "Bearing Fault" not in detected:
            detected.append("Overtemperature")
            confidences["Overtemperature"] = 85.0

        # ── Persistence filter (3 consecutive cycles to confirm) ─
        for f in self.fault_persistence:
            if f in detected:
                self.fault_persistence[f] = min(6, self.fault_persistence[f] + 1)
            else:
                self.fault_persistence[f] = max(0, self.fault_persistence[f] - 1)

        # ── Pick highest-confidence confirmed fault ───────────
        active_fault = "None"
        max_conf     = 0.0

        # Priority order: Locked Rotor > Overload > Bearing > Voltage > Temp
        priority = ["Locked Rotor", "Overload", "Bearing Fault", "Voltage Stress", "Overtemperature"]
        for f in priority:
            if self.fault_persistence.get(f, 0) >= 3 and f in confidences:
                active_fault = f
                max_conf     = confidences[f]
                break

        self.current_predicted_fault = active_fault
        self.current_confidence      = max_conf

        return active_fault, max_conf

    def time_to_failure(self, smoothed: dict) -> str:
        """Estimate time to critical threshold using current rate of change."""
        import time
        now = time.time()
        results = []

        key_pairs = [
            ("temperature", 80.0, "above"),
            ("current",     1.5 * In, "above"),
            ("voltage",     0.8 * Vn, "below"),
        ]

        for key, critical, direction in key_pairs:
            current_val = smoothed.get(key, 0.0)
            rate        = processor.get_rate_of_change(key) if hasattr(processor, 'get_rate_of_change') else 0.0

            if rate == 0:
                continue

            if direction == "above" and rate > 0:
                gap = critical - current_val
                if gap > 0:
                    secs = gap / rate
                    results.append(f"{key.title()}: ~{int(secs)}s to critical")
            elif direction == "below" and rate < 0:
                gap = current_val - critical
                if gap > 0:
                    secs = gap / abs(rate)
                    results.append(f"{key.title()}: ~{int(secs)}s to critical")

        return ", ".join(results) if results else ""


predictor = PredictionEngine()
