from logic.data_processing import processor

class PredictionEngine:
    def __init__(self):
        self.fault_persistence = {
            "Bearing Wear": 0,
            "Overload Condition": 0,
            "Electrical Stress": 0,
            "Locked Rotor": 0
        }
        self.current_predicted_fault = "None"
        self.current_confidence = 0.0

    def evaluate(self, smoothed: dict) -> tuple[str, float]:
        t_trend = processor.get_trend("temperature")
        v_trend = processor.get_trend("vibration")
        c_trend = processor.get_trend("current")
        r_trend = processor.get_trend("rpm")
        volt_trend = processor.get_trend("voltage")
        
        detected_faults = []
        confidences = []
        
        # Rules based strictly on data, ignoring simulation tag
        if t_trend == "increasing" and v_trend == "increasing":
            detected_faults.append("Bearing Wear")
            confidences.append(92.0)
            
        if c_trend == "increasing" and r_trend == "decreasing":
            detected_faults.append("Overload Condition")
            confidences.append(88.0)
            
        if volt_trend == "decreasing" and c_trend == "increasing":
            detected_faults.append("Electrical Stress")
            confidences.append(85.0)
            
        if smoothed.get("rpm", 1500) < 50 and smoothed.get("current", 0) > 80:
            detected_faults.append("Locked Rotor")
            confidences.append(98.0)

        for f in self.fault_persistence.keys():
            if f in detected_faults:
                self.fault_persistence[f] += 1
            else:
                self.fault_persistence[f] = max(0, self.fault_persistence[f] - 1)
        
        active_fault = "None"
        max_conf = 0.0
        for idx, f in enumerate(detected_faults):
            if self.fault_persistence[f] >= 5:
                active_fault = f
                max_conf = confidences[idx]
                self.fault_persistence[f] = min(5, self.fault_persistence[f])
                
        self.current_predicted_fault = active_fault
        self.current_confidence = max_conf
            
        return self.current_predicted_fault, self.current_confidence

predictor = PredictionEngine()
