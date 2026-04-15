# ============================================================
#  Motor Health & Fault Assessment
#  Industry-Standard Prototype Rated Values:
#    Vn  = 230 V   (rated voltage)
#    In  = 10.0 A  (rated current — measure once at normal load)
#    Nn  = 1500 RPM (rated speed)
#    Temp safe     < 70°C
#    Temp critical = 80°C
# ============================================================

# Rated baselines (prototype constants — adjust after baseline measurement)
Vn = 230.0    # Rated voltage
In = 10.0     # Rated current
Nn = 1500.0   # Rated RPM


def calculate_health(smoothed: dict, baselines: dict) -> tuple:
    t    = smoothed.get("temperature", 40.0)
    vib  = smoothed.get("vibration",   0.5)
    c    = smoothed.get("current",     In)
    volt = smoothed.get("voltage",     Vn)
    rpm  = smoothed.get("rpm",         Nn)

    score   = 100.0
    alerts  = []
    actions = []

    # ── 1. BEARING FAULT ─────────────────────────────────────
    # Simultaneous temp + vibration increase confirms bearing degradation
    if t > 80 and vib > 2.0:
        score -= 40.0
        alerts.append("Bearing Fault — Critical (T>80°C & Vib>2g)")
        actions.append("Schedule immediate shutdown")
    elif t > 70 and vib > 1.5:
        score -= 20.0
        alerts.append("Bearing Fault — Warning (T>70°C & Vib>1.5g)")
        actions.append("Maintenance alert: inspect bearings")

    # ── 2. OVERLOAD CONDITION ─────────────────────────────────
    # High current + reduced RPM = motor struggling under load
    if c > 1.5 * In and rpm < 0.8 * Nn:
        score -= 35.0
        alerts.append("Critical Overload — Current>1.5×In & RPM<80%")
        actions.append("Reduce speed via VFD")
    elif c > 1.2 * In and rpm < 0.9 * Nn:
        score -= 15.0
        alerts.append("Overload Warning — Current>1.2×In & RPM<90%")
        actions.append("Monitor load — reduce if worsening")

    # ── 3. VOLTAGE STRESS ────────────────────────────────────
    # Voltage drop forces motor to draw excess current → thermal damage
    if volt < 0.8 * Vn and c > 1.4 * In:
        score -= 30.0
        alerts.append("Critical Voltage Stress — V<0.8×Vn & I>1.4×In")
        actions.append("Reduce load / trip relay")
    elif volt < 0.9 * Vn and c > 1.2 * In:
        score -= 12.0
        alerts.append("Voltage Stress Warning — V<0.9×Vn & I>1.2×In")
        actions.append("Check supply voltage")

    # ── 4. LOCKED ROTOR (most critical) ──────────────────────
    # Zero speed + overcurrent = shaft jammed / no back EMF
    if rpm < 10 and c > 2.0 * In:
        score -= 60.0
        alerts.append("LOCKED ROTOR — IMMEDIATE RELAY TRIP REQUIRED")
        actions.insert(0, "🚨 AUTO TRIP — Locked Rotor Detected")

    # ── Standalone temperature guard ─────────────────────────
    if t > 80 and not any("Bearing" in a for a in alerts):
        score -= 15.0
        alerts.append("Overtemperature — T>80°C")
        actions.append("Reduce speed / check cooling")
    elif t > 70 and not any("Bearing" in a for a in alerts):
        score -= 8.0
        alerts.append("Temperature Warning — T>70°C")

    score = max(0.0, min(100.0, score))
    score = round(score, 1)

    # ── Status & Mode ─────────────────────────────────────────
    if score >= 80:
        status = "Normal"
        mode   = "Monitoring"
        if not actions:
            actions.append("Continue standard operation")
    elif score >= 50:
        status = "Warning"
        mode   = "Prediction"
    else:
        status = "Critical"
        mode   = "Control"
        if not any("TRIP" in a or "RELAY" in a for a in actions):
            actions.insert(0, "Trigger physical relay")

    return score, status, alerts, actions, mode
