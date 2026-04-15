import time
from collections import deque

QUEUE_SIZE = 20

class DataProcessor:
    def __init__(self):
        self.history = {
            "temperature":  deque(maxlen=QUEUE_SIZE),
            "vibration":    deque(maxlen=QUEUE_SIZE),
            "current":      deque(maxlen=QUEUE_SIZE),
            "voltage":      deque(maxlen=QUEUE_SIZE),
            "rpm":          deque(maxlen=QUEUE_SIZE),
            "power_factor": deque(maxlen=QUEUE_SIZE),
        }
        # Timestamped history for rate-of-change
        self.timestamped = {k: deque(maxlen=QUEUE_SIZE) for k in self.history}

    def add_reading(self, data: dict):
        now = time.time()
        for key in self.history:
            if key in data:
                self.history[key].append(data[key])
                self.timestamped[key].append((now, data[key]))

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

    def get_trend(self, key: str) -> str:
        q = self.history.get(key, [])
        if len(q) < 5:
            return "stable"
        vals = list(q)[-5:]
        if all(vals[i] < vals[i+1] for i in range(len(vals)-1)):
            return "increasing"
        if all(vals[i] > vals[i+1] for i in range(len(vals)-1)):
            return "decreasing"
        return "stable"

    def get_rate_of_change(self, key: str) -> float:
        """Returns rate of change per second using linear regression over last 5 samples."""
        tq = self.timestamped.get(key, [])
        if len(tq) < 3:
            return 0.0
        pts = list(tq)[-5:]
        n = len(pts)
        sum_t  = sum(p[0] for p in pts)
        sum_v  = sum(p[1] for p in pts)
        sum_tv = sum(p[0]*p[1] for p in pts)
        sum_t2 = sum(p[0]**2 for p in pts)
        denom  = n * sum_t2 - sum_t ** 2
        if abs(denom) < 1e-9:
            return 0.0
        slope = (n * sum_tv - sum_t * sum_v) / denom
        return slope  # units/second

    def time_to_critical(self, key: str, critical_value: float, direction: str = "above") -> float:
        """
        Estimate seconds until key crosses critical_value at current rate.
        direction='above' → we care about rising past critical (e.g. temperature)
        direction='below' → we care about falling below critical (e.g. voltage)
        Returns seconds, or -1 if not trending toward critical.
        """
        q = self.history.get(key, [])
        if not q:
            return -1.0
        current = list(q)[-1]
        rate    = self.get_rate_of_change(key)

        if direction == "above" and rate > 0:
            gap = critical_value - current
            if gap <= 0:
                return 0.0  # Already past critical
            return gap / rate
        elif direction == "below" and rate < 0:
            gap = current - critical_value
            if gap <= 0:
                return 0.0
            return gap / abs(rate)
        return -1.0  # Not trending toward critical


processor = DataProcessor()
