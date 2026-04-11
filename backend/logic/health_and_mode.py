def calculate_health(smoothed: dict, baselines: dict) -> tuple[float, str, list, list, str]:
    t_base = baselines.get("temperature") or 60.0
    if t_base == 0: t_base = 60.0
    v_base = baselines.get("vibration") or 2.0
    if v_base == 0: v_base = 2.0
    c_base = baselines.get("current") or 10.0
    if c_base == 0: c_base = 10.0
    vlt_base = baselines.get("voltage") or 220.0
    if vlt_base == 0: vlt_base = 220.0
    r_base = baselines.get("rpm") or 1500.0
    if r_base == 0: r_base = 1500.0

    score = 100.0
    alerts = []
    actions = []
    
    t = smoothed.get("temperature", t_base)
    if t > t_base * 1.3:
        score -= 30.0 # 30% weight
        alerts.append("Critical Temperature")
        actions.append("Reduce speed")
    elif t > t_base * 1.15:
        score -= 15.0
        alerts.append("Temperature Warning")
        
    v = smoothed.get("vibration", v_base)
    if v > v_base * 1.5:
        score -= 30.0 # 30% weight
        alerts.append("Critical Vibration")
        actions.append("Inspect Bearings")
    elif v > v_base * 1.2:
        score -= 15.0
        alerts.append("High Vibration")
        
    c = smoothed.get("current", c_base)
    if c > c_base * 1.4:
        score -= 20.0 # 20% weight
        alerts.append("Overcurrent Warning")
        actions.append("Check Load")
        
    volt = smoothed.get("voltage", vlt_base)
    if volt < vlt_base * 0.85:
        score -= 10.0 # 10% weight
        alerts.append("Voltage Drop")
        
    r = smoothed.get("rpm", r_base)
    if r < r_base * 0.8:
        score -= 10.0 # 10% weight
        alerts.append("RPM Dropping")
        
    score = max(0.0, min(100.0, score))
    
    if score >= 80:
        status = "Normal"
        mode = "Monitoring"
        if not actions:
            actions.append("Continue standard operation")
    elif score >= 50:
        status = "Warning"
        mode = "Prediction"
    else:
        status = "Critical"
        mode = "Control"
        actions.insert(0, "Trigger physical relay")
        
    return score, status, alerts, actions, mode
