import 'dart:async';
import 'package:flutter/material.dart';
import '../models/motor_data.dart';
import '../services/websocket_service.dart';
import '../services/api_service.dart';

class MotorDataProvider with ChangeNotifier {
  MotorData? _currentData;
  String _connectionStatus = 'Connecting...';
  DateTime _lastReceivedTime = DateTime.now();
  Timer? _heartbeatTimer;

  final WebSocketService _wsService = WebSocketService();
  final ApiService _apiService = ApiService();

  MotorData? get currentData => _currentData;
  String get connectionStatus => _connectionStatus;
  DateTime get lastReceivedTime => _lastReceivedTime;
  
  List<MotorLog> _actionLogs = [];
  List<MotorLog> get actionLogs => _actionLogs;

  void _addLog(String text) {
    if (_actionLogs.isNotEmpty && _actionLogs.first.text == text) return;
    _actionLogs.insert(0, MotorLog(time: DateTime.now(), text: text));
    if (_actionLogs.length > 20) _actionLogs.removeLast();
    notifyListeners();
  }

  void initialize() {
    print('Starting MotorDataProvider init...');
    _startHeartbeat();
    
    _apiService.fetchLatestData().then((bootData) {
      _addLog('System Initialized & Provider Booted');
      if (bootData != null && bootData.healthScore > 0) {
        _currentData = bootData;
        notifyListeners();
        print('Provider Initial BOOT Load: SUCCESS');
      } else {
        print('Provider Initial BOOT Load: FAILED or NULL');
      }
    });

    _wsService.connect(
      (data) {
        // Block empty frames globally
        if (data.healthScore == 0 && data.status != "Critical") {
           print('Provider Dropping Frame: Valid 0-score detected but status isn\'t Critical');
           return;
        }
        _lastReceivedTime = DateTime.now();
        if (_connectionStatus != 'Connected') {
          _connectionStatus = 'Connected';
        }
        _currentData = data;
        notifyListeners();
      },
      () {
        if (_connectionStatus != 'Disconnected') {
          _connectionStatus = 'Disconnected';
          notifyListeners();
        }
      },
    );
  }

  void _startHeartbeat() {
    _heartbeatTimer?.cancel();
    _heartbeatTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      final diff = DateTime.now().difference(_lastReceivedTime).inMilliseconds;
      if (diff > 5000) {
        if (_connectionStatus != 'Disconnected') {
          _connectionStatus = 'Disconnected';
        }
        _pollApiFallback();
      } else if (diff < 3000) {
        if (_connectionStatus != 'Connected') {
          _connectionStatus = 'Connected';
        }
      }
      notifyListeners(); // Force ticking update bounds natively
    });
  }

  Future<void> _pollApiFallback() async {
    final fallbackData = await _apiService.fetchLatestData();
    if (fallbackData != null) {
      // API Latest doesn't contain raw metrics, so we only update insights
      // We explicitly leave _connectionStatus alone since WebSocket is dead
      _currentData = MotorData(
        status: fallbackData.status,
        healthScore: fallbackData.healthScore,
        predictedFault: fallbackData.predictedFault,
        confidence: fallbackData.confidence,
        alerts: fallbackData.alerts,
        temperature: fallbackData.temperature,
        current: fallbackData.current,
        rpm: fallbackData.rpm,
        vibration: fallbackData.vibration,
        voltage: fallbackData.voltage,
        latencyMs: fallbackData.latencyMs,
        systemMode: fallbackData.systemMode,
      );
      notifyListeners();
    }
  }

  Future<void> triggerScenario(String scenarioName) async {
    await _apiService.injectScenario(scenarioName);
  }

  Future<String?> sendSliderCommand(double frequency) async {
    String mode = 'Manual';
    String relay = 'Start';
    String actionTxt = 'Frequency Override: ${frequency.toStringAsFixed(1)} Hz';

    _addLog(actionTxt);

    String? error = await _apiService.sendControlCommand(
        mode: mode, frequency: frequency, relay: relay);
    if (error != null) {
      _addLog('BLOCKED: Frequency override denied');
    }
    return error;
  }

  Future<String?> sendControlCommand(String actionType) async {
    String mode = 'Manual';
    double frequency = 50.0;
    String relay = 'Start';
    String actionTxt = '';

    if (actionType == 'Toggle Auto') {
      final currentMode = _currentData?.systemMode ?? 'Manual';
      mode = currentMode == 'Auto' ? 'Manual' : 'Auto';
      actionTxt = 'Switched to $mode Mode';
    } else if (actionType == 'Emergency Stop') {
      frequency = 0.0;
      relay = 'Emergency Stop';
      actionTxt = 'Manual Override: EMERGENCY STOP';
    } else if (actionType == 'Reduce Speed') {
      frequency = 25.0;
      relay = 'Start';
      actionTxt = 'Manual Override: Speed Reduced to 25Hz';
    } else if (actionType == 'Reset System') {
      frequency = 50.0;
      relay = 'Start';
      actionTxt = 'Manual Override: System Reset (50Hz)';
    }

    _addLog(actionTxt);

    String? error = await _apiService.sendControlCommand(
        mode: mode, frequency: frequency, relay: relay);
    if (error != null) {
      _addLog('BLOCKED: $actionType denied natively');
    }
    return error;
  }

  @override
  void dispose() {
    _heartbeatTimer?.cancel();
    _wsService.disconnect();
    super.dispose();
  }
}

class MotorLog {
  final DateTime time;
  final String text;
  MotorLog({required this.time, required this.text});
}
