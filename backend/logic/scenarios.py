def apply_scenario(data: dict, scenario_name: str, elapsed_sec: float, duration_sec: float) -> dict:
    # Scales effects over 1 second for a smooth transition.
    progress = min(1.0, elapsed_sec / 1.0)
    
    modified = data.copy()
    
    if scenario_name == 'Short Circuit':
        modified['current'] += 50.0 * progress
        modified['rpm'] = max(0, modified['rpm'] - 800 * progress)
        modified['voltage'] -= 30.0 * progress
    elif scenario_name == 'Overload':
        modified['current'] += 8.0 * progress
        modified['rpm'] -= 300 * progress
        modified['temperature'] += 10.0 * progress
    elif scenario_name == 'Low Voltage':
        modified['voltage'] -= 40.0 * progress
        modified['current'] += 5.0 * progress
        modified['rpm'] -= 50 * progress
    elif scenario_name == 'High Voltage':
        modified['voltage'] += 40.0 * progress
        modified['current'] -= 2.0 * progress
        modified['temperature'] += 5.0 * progress
    elif scenario_name == 'Bearing Fault':
        modified['vibration'] += 4.0 * progress
        modified['temperature'] += 15.0 * progress
    elif scenario_name == 'Overheating':
        modified['temperature'] += 25.0 * progress
    elif scenario_name == 'Overspeed':
        modified['rpm'] += 500 * progress
        modified['vibration'] += 1.5 * progress
        modified['temperature'] += 8.0 * progress
        
    return modified
