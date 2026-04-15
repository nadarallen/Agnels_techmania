import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/motor_data.dart';
import '../config/api_config.dart';

class ApiService {

  Future<MotorData?> fetchLatestData() async {
    print('GET ${ApiConfig.baseUrl}/latest');
    try {
      final response = await http.get(Uri.parse('${ApiConfig.baseUrl}/latest'));
      print('API Response Status: ${response.statusCode}');
      
      if (response.statusCode == 200) {
        print('API Raw Body: ${response.body}');
        final Map<String, dynamic> rawJson = jsonDecode(response.body);
        
        if (rawJson.isEmpty || rawJson['health_score'] == null) {
          print('API Error: Empty or null health_score inside JSON');
          return null;
        }

        final parsedData = MotorData.fromJson(rawJson);
        
        print('API Successfully Parsed MotorData: Score \${parsedData.healthScore}, Temp \${parsedData.temperature}');
        return parsedData;
      } else {
        print('API Error: Bad Status Code ${response.statusCode}');
      }
    } catch (e) {
      print('API Fetch Exception: $e');
    }
    return null;
  }

  Future<String?> sendControlCommand({
    required String mode,
    required double frequency,
    required String relay,
  }) async {
    print('POST ${ApiConfig.baseUrl}/control');
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/control'),
        headers: {
          'Content-Type': 'application/json',
        },
        body: jsonEncode({
          'mode': mode,
          'frequency': frequency,
          'relay': relay,
          'action': 'Mobile Command Issued',
        }),
      );
      if (response.statusCode == 200) {
        return null;
      } else {
        return jsonDecode(response.body)['detail'] ?? 'Access Denied';
      }
    } catch (e) {
      print('Control Command Error: $e');
      return 'Network Exception';
    }
  }

  Future<bool> injectScenario(String scenarioName) async {
    print('POST ${ApiConfig.baseUrl}/inject-scenario - $scenarioName');
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/inject-scenario'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'scenario': scenarioName,
          'duration': 5,
        }),
      );
      return response.statusCode == 200;
    } catch (e) {
      print('Scenario Injection Error: $e');
      return false;
    }
  }
}
