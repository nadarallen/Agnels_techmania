from collections import deque

QUEUE_SIZE = 20

class DataProcessor:
    def __init__(self):
        self.history = {
            "temperature": deque(maxlen=QUEUE_SIZE),
            "vibration": deque(maxlen=QUEUE_SIZE),
            "current": deque(maxlen=QUEUE_SIZE),
            "voltage": deque(maxlen=QUEUE_SIZE),
            "rpm": deque(maxlen=QUEUE_SIZE),
            "power_factor": deque(maxlen=QUEUE_SIZE),
        }
        
    def add_reading(self, data: dict):
        for key in self.history.keys():
            if key in data:
                self.history[key].append(data[key])
                
    def get_smoothed_values(self) -> dict:
        smoothed = {}
        for key, q in self.history.items():
            if len(q) == 0:
                smoothed[key] = 0.0
            else:
                n = min(3, len(q))
                smoothed[key] = sum(list(q)[-n:]) / n
        return smoothed
        
    def get_baselines(self) -> dict:
        baselines = {}
        for key, q in self.history.items():
            if len(q) == 0:
                baselines[key] = 0.0
            else:
                baselines[key] = sum(q) / len(q)
        return baselines
        
    def get_trend(self, key):
        q = self.history.get(key, [])
        if len(q) < 5:
            return "stable"
        
        vals = list(q)[-5:]
        if all(vals[i] < vals[i+1] for i in range(len(vals)-1)):
            return "increasing"
        if all(vals[i] > vals[i+1] for i in range(len(vals)-1)):
            return "decreasing"
        return "stable"

processor = DataProcessor()
