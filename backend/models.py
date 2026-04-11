from sqlalchemy import Column, Integer, Float, String
from database import Base
from pydantic import BaseModel
from typing import Optional, List

# SQLite Database Model
class SensorReadingDB(Base):
    __tablename__ = "sensor_readings"

    id = Column(Integer, primary_key=True, index=True)
    temperature = Column(Float)
    vibration = Column(Float)
    current = Column(Float)
    voltage = Column(Float)
    rpm = Column(Float)
    power_factor = Column(Float)
    timestamp = Column(Float) # Using epoch for latency calc
    simulated_condition = Column(String, default="normal")

# Pydantic Schemas
class SensorDataInput(BaseModel):
    temperature: float
    vibration: float
    current: float
    voltage: float
    rpm: float
    power_factor: float
    simulated_condition: Optional[str] = "Normal"
    timestamp: float # Require timestamp from simulation for latency tracking

class SystemResponse(BaseModel):
    status: str
    health_score: float
    predicted_fault: str
    confidence: float
    alerts: List[str]
    recommended_action: List[str]
    system_mode: str
    simulated_condition: str
    latency_ms: float
    
class WebSocketResponse(BaseModel):
    data: dict
    insights: SystemResponse

class ControlStateInput(BaseModel):
    mode: str
    frequency: float
    relay: str
    action: Optional[str] = "Manual update"

class ScenarioInput(BaseModel):
    scenario: str
    duration: int
