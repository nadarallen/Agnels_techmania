class MotorData {
  final String status;
  final double healthScore;
  final String predictedFault;
  final double confidence;
  final List<String> alerts;
  final double temperature;
  final double current;
  final double rpm;
  final double vibration;
  final double voltage;
  final int latencyMs;
  final String systemMode;

  MotorData({
    required this.status,
    required this.healthScore,
    required this.predictedFault,
    required this.confidence,
    required this.alerts,
    required this.temperature,
    required this.current,
    required this.rpm,
    required this.vibration,
    required this.voltage,
    required this.latencyMs,
    required this.systemMode,
  });

  factory MotorData.fromJson(Map<String, dynamic> json) {
    // Backend API now returns entirely flat JSON structure
    return MotorData(
      status: json['status'] ?? 'Unknown',
      healthScore: (json['health_score'] ?? 0.0).toDouble(),
      predictedFault: json['predicted_fault'] ?? 'None',
      confidence: (json['confidence'] ?? 0.0).toDouble(),
      alerts: List<String>.from(json['alerts'] ?? []),
      temperature: (json['temperature'] ?? 0.0).toDouble(),
      current: (json['current'] ?? 0.0).toDouble(),
      rpm: (json['rpm'] ?? 0.0).toDouble(),
      vibration: (json['vibration'] ?? 0.0).toDouble(),
      voltage: (json['voltage'] ?? 0.0).toDouble(),
      latencyMs: (json['latency_ms'] ?? 0).toInt(),
      systemMode: json['system_mode'] ?? 'Unknown',
    );
  }
}

