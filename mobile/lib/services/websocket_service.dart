import 'dart:convert';
import 'package:web_socket_channel/web_socket_channel.dart';
import '../models/motor_data.dart';
import '../config/api_config.dart';

class WebSocketService {
  WebSocketChannel? _channel;

  void connect(Function(MotorData) onDataReceived, Function() onDisconnected) {
    print('WS CONNECT ${ApiConfig.wsUrl}');
    try {
      _channel = WebSocketChannel.connect(Uri.parse(ApiConfig.wsUrl));

      _channel!.stream.listen(
        (message) {
          try {
            print('WS Raw Message Received: $message');
            final Map<String, dynamic> decoded = jsonDecode(message);
            final MotorData parsedData = MotorData.fromJson(decoded);

            // CRITICAL VALIDATION:
            // Do not override with 0.0 unless status explicitly confirms Critical Disconnect
            if (parsedData.healthScore <= 0 && parsedData.status != "Critical") {
              print('Ignoring invalid 0-health metric from socket.');
              return;
            }

            onDataReceived(parsedData);
          } catch (e) {
            print('WebSocket Parse Error: $e');
          }
        },
        onDone: () {
          print('WebSocket Closed naturally');
          onDisconnected();
          _reconnect(onDataReceived, onDisconnected);
        },
        onError: (error) {
          print('WebSocket Error: $error');
          onDisconnected();
          _reconnect(onDataReceived, onDisconnected);
        },
        cancelOnError: true,
      );
    } catch (e) {
      print('WebSocket Connection Exception: $e');
      onDisconnected();
      _reconnect(onDataReceived, onDisconnected);
    }
  }

  void _reconnect(Function(MotorData) onDataReceived, Function() onDisconnected) {
    Future.delayed(const Duration(seconds: 3), () {
      print('Attempting WebSocket Reconnection...');
      connect(onDataReceived, onDisconnected);
    });
  }

  void disconnect() {
    _channel?.sink.close();
  }
}
