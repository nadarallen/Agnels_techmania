import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/motor_provider.dart';
import '../models/motor_data.dart';

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<MotorDataProvider>();
    final data = provider.currentData;

    return DefaultTabController(
      length: 2,
      child: Scaffold(
        backgroundColor: Colors.white, // Clean light theme
        appBar: AppBar(
          title: const Text('Operator Control', style: TextStyle(fontWeight: FontWeight.w900, color: Colors.black87, letterSpacing: 1.0)),
          backgroundColor: Colors.white,
          iconTheme: const IconThemeData(color: Colors.black87),
          elevation: 0,
          actions: [
            _ConnectionPill(provider: provider),
            const SizedBox(width: 16),
          ],
          bottom: const TabBar(
            indicatorColor: Colors.black87,
            labelColor: Colors.black87,
            unselectedLabelColor: Colors.black38,
            labelStyle: TextStyle(fontWeight: FontWeight.bold, letterSpacing: 1.0),
            tabs: [
              Tab(icon: Icon(Icons.speed), text: 'CONTROL'),
              Tab(icon: Icon(Icons.warning_amber_rounded), text: 'DIAGNOSTICS'),
            ],
          ),
        ),
        body: data == null
            ? const Center(child: CircularProgressIndicator(color: Colors.black87))
            : RefreshIndicator(
                onRefresh: () async {},
                color: Colors.white,
                backgroundColor: Colors.black87,
                child: TabBarView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  children: [
                    // Tab 1: Control & Sensors
                    SingleChildScrollView(
                      padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 16.0),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          _StatusBanner(data: data),
                          const SizedBox(height: 16),
                          _SensorGrid(
                            temperature: data.temperature, 
                            current: data.current, 
                            vibration: data.vibration,
                            voltage: data.voltage,
                            rpm: data.rpm,
                          ),
                          const SizedBox(height: 24),
                          _ControlPanel(provider: provider),
                        ],
                      ),
                    ),
                    // Tab 2: Alerts & Predictions
                    SingleChildScrollView(
                      padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 16.0),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          _DiagnosticsPanel(data: data),
                          const SizedBox(height: 16),
                          _ActionLogPanel(provider: provider),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
      ),
    );
  }
}

class _ConnectionPill extends StatelessWidget {
  final MotorDataProvider provider;
  const _ConnectionPill({required this.provider});

  @override
  Widget build(BuildContext context) {
    int diffSeconds = DateTime.now().difference(provider.lastReceivedTime).inSeconds;
    
    String feedback = "LIVE";
    Color color = Colors.green;
    
    if (diffSeconds > 5) {
      feedback = "SIGNAL LOST";
      color = Colors.red;
    } else if (diffSeconds > 3) {
      feedback = "WARNING (LAG)";
      color = Colors.orange;
    } else {
      feedback = "LAST UPDATE: $diffSeconds SEC AGO";
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.2),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color)
      ),
      child: Row(
        children: [
          Container(width: 8, height: 8, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
          const SizedBox(width: 6),
          Text(feedback, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: color)),
        ]
      )
    );
  }
}

class _StatusBanner extends StatelessWidget {
  final MotorData data;
  const _StatusBanner({required this.data});

  @override
  Widget build(BuildContext context) {
    String statusStr = data.status.toUpperCase();
    Color color = Colors.green.shade600;
    
    if (data.status == "Critical") {
      color = Colors.red.shade700;
    } else if (data.status == "Warning") {
      color = Colors.orange.shade700;
    }

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(16)
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(
            statusStr,
            style: const TextStyle(fontSize: 36, fontWeight: FontWeight.w900, color: Colors.white, letterSpacing: 2.0),
          ),
          const SizedBox(height: 8),
          Text(
            'HEALTH SCORE: ${data.healthScore.toStringAsFixed(0)}',
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white70),
          ),
        ]
      )
    );
  }
}

class _SensorGrid extends StatelessWidget {
  final double temperature;
  final double current;
  final double vibration;
  final double voltage;
  final double rpm;

  const _SensorGrid({
    required this.temperature, 
    required this.current, 
    required this.vibration,
    required this.voltage,
    required this.rpm,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Row(
          children: [
            Expanded(child: _PrimarySensorCard(title: 'TEMPERATURE', value: '${temperature.toStringAsFixed(1)}°C', color: Colors.orange.shade400, subtext: 'Vibration: ${vibration.toStringAsFixed(2)} mm/s')),
            const SizedBox(width: 16),
            Expanded(child: _PrimarySensorCard(title: 'CURRENT', value: '${current.toStringAsFixed(1)} A', color: Colors.blue.shade400, subtext: 'Load Level')),
          ],
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(child: _PrimarySensorCard(title: 'VOLTAGE', value: '${voltage.toStringAsFixed(1)} V', color: Colors.purple.shade400, subtext: 'Input Supply')),
            const SizedBox(width: 16),
            Expanded(child: _PrimarySensorCard(title: 'SPEED', value: '${rpm.toStringAsFixed(0)} RPM', color: Colors.teal.shade400, subtext: 'Motor Output')),
          ],
        ),
      ],
    );
  }
}

class _PrimarySensorCard extends StatelessWidget {
  final String title;
  final String value;
  final Color color;
  final String subtext;

  const _PrimarySensorCard({required this.title, required this.value, required this.color, required this.subtext});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200)
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.grey.shade500, letterSpacing: 1.0)),
          const SizedBox(height: 12),
          Text(value, style: TextStyle(fontSize: 32, fontWeight: FontWeight.w900, color: color)),
          const SizedBox(height: 12),
          Text(subtext, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade400))
        ]
      )
    );
  }
}

class _ControlPanel extends StatelessWidget {
  final MotorDataProvider provider;
  const _ControlPanel({required this.provider});

  @override
  Widget build(BuildContext context) {
    final isAuto = provider.currentData?.systemMode == 'Auto';
    final lastLog = provider.actionLogs.isNotEmpty ? provider.actionLogs.first.text : 'System Booted';
    
    // Safety lock hook
    final isLocked = lastLog.contains("EMERGENCY STOP");

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200)
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
             mainAxisAlignment: MainAxisAlignment.spaceBetween,
             children: [
                Row(
                  children: [
                    Text('SYSTEM MODE: ', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.grey.shade600, letterSpacing: 1.0)),
                    Text(isAuto ? 'AUTO' : 'MANUAL', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: isAuto ? Colors.purple.shade600 : Colors.blue.shade600, letterSpacing: 1.0)),
                  ]
                ),
                Container(
                   padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                   decoration: BoxDecoration(color: Colors.grey.shade100, borderRadius: BorderRadius.circular(12)),
                   child: Text('SOURCE: ${isAuto ? "AI" : "USER"}', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.black87)),
                )
             ]
          ),
          const SizedBox(height: 36),
          _FrequencySlider(provider: provider, isAuto: isAuto, isLocked: isLocked),
          const SizedBox(height: 36),
          
          if (!isLocked) ...[
            InkWell(
              onTap: () {
                 provider.sendControlCommand('Emergency Stop');
                 if (context.mounted) {
                   ScaffoldMessenger.of(context).showSnackBar(SnackBar(
                     content: const Text('EMERGENCY STOP ACTIVATED', style: TextStyle(fontWeight: FontWeight.w900, color: Colors.white, fontSize: 16)),
                     backgroundColor: Colors.red.shade900,
                     behavior: SnackBarBehavior.floating,
                     shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                     padding: const EdgeInsets.all(20),
                   ));
                 }
              },
              borderRadius: BorderRadius.circular(16),
              child: Container(
                 width: double.infinity,
                 padding: const EdgeInsets.symmetric(vertical: 28),
                 decoration: BoxDecoration(
                   color: Colors.red.shade700,
                   borderRadius: BorderRadius.circular(16),
                   border: Border.all(color: Colors.red.shade300, width: 2)
                 ),
                 child: const Center(
                    child: Text('EMERGENCY STOP', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: Colors.white, letterSpacing: 1.5))
                 )
              )
            ),
          ] else ...[
            InkWell(
              onTap: () {
                 // Reset System pulls E-Stop bindings safely out structurally natively!
                 provider.sendControlCommand('Reset System');
              },
              borderRadius: BorderRadius.circular(16),
              child: Container(
                 width: double.infinity,
                 padding: const EdgeInsets.symmetric(vertical: 28),
                 decoration: BoxDecoration(
                   color: Colors.grey.shade800,
                   borderRadius: BorderRadius.circular(16),
                   border: Border.all(color: Colors.blue.shade300, width: 2)
                 ),
                 child: Row(
                   mainAxisAlignment: MainAxisAlignment.center,
                   children: [
                     Icon(Icons.refresh, color: Colors.blue.shade200, size: 28),
                     const SizedBox(width: 12),
                     Text('SYSTEM LOCKED - RESET?', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Colors.blue.shade200, letterSpacing: 1.0))
                   ]
                 )
              )
            ),
          ],
          const SizedBox(height: 24),
          Center(
             child: Text('Last Command: $lastLog', style: TextStyle(fontSize: 11, color: Colors.grey.shade500, fontWeight: FontWeight.w600), textAlign: TextAlign.center)
          )
        ]
      )
    );
  }
}

class _FrequencySlider extends StatefulWidget {
  final MotorDataProvider provider;
  final bool isAuto;
  final bool isLocked;
  const _FrequencySlider({required this.provider, required this.isAuto, required this.isLocked});

  @override
  _FrequencySliderState createState() => _FrequencySliderState();
}

class _FrequencySliderState extends State<_FrequencySlider> {
  double _localValue = 50.0;
  double _lastValidFrequency = 50.0;
  bool _isDragging = false;

  Color _getSliderColor(double value, bool disabled) {
    if (disabled) return Colors.grey.shade700;
    if (value >= 40) return Colors.red.shade500;
    if (value >= 30) return Colors.yellow.shade600;
    return Colors.green.shade500;
  }

  @override
  Widget build(BuildContext context) {
    bool disableInput = widget.isAuto || widget.isLocked;
    Color activeColor = _getSliderColor(widget.isLocked ? 0 : _localValue, disableInput);
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
           mainAxisAlignment: MainAxisAlignment.spaceBetween,
           children: [
              Text('FREQUENCY OVERRIDE', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.grey.shade500, letterSpacing: 1.0)),
              Text('${_localValue.toStringAsFixed(1)} Hz', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: disableInput ? Colors.grey.shade400 : activeColor))
           ]
        ),
        const SizedBox(height: 12),
        SliderTheme(
          data: SliderTheme.of(context).copyWith(
            trackHeight: 16,
            thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 16),
            overlayShape: const RoundSliderOverlayShape(overlayRadius: 28),
            activeTrackColor: activeColor,
            inactiveTrackColor: Colors.grey.shade200,
            thumbColor: disableInput ? Colors.grey.shade400 : Colors.black87,
          ),
          child: Slider(
            value: widget.isLocked ? 0.0 : _localValue,
            min: 0.0,
            max: 50.0,
            divisions: 50,
            onChanged: disableInput ? null : (val) {
              setState(() {
                _isDragging = true;
                _localValue = val;
              });
            },
            onChangeEnd: disableInput ? null : (val) async {
              setState(() { _isDragging = false; });
              final error = await widget.provider.sendSliderCommand(val);
              if (error == null) {
                 _lastValidFrequency = val;
              } else {
                 setState(() => _localValue = _lastValidFrequency);
              }
            },
          )
        )
      ]
    );
  }
}

class _DiagnosticsPanel extends StatelessWidget {
  final MotorData data;
  const _DiagnosticsPanel({required this.data});

  @override
  Widget build(BuildContext context) {
    bool hasFault = data.predictedFault != "None" && data.predictedFault != "Signal Lost" && data.predictedFault != "Unknown";
    bool hasAlerts = data.alerts.isNotEmpty;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200)
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
             children: [
                Icon(Icons.query_stats, color: Colors.purple.shade600, size: 20),
                const SizedBox(width: 8),
                Text('AI PREDICTION ENGINE', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.purple.shade600, letterSpacing: 1.0)),
             ]
          ),
          const SizedBox(height: 16),
          
          if (hasFault) ...[
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: Colors.purple.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.purple.shade200)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('PREDICTED TRAJECTORY', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.purple.shade500)),
                  const SizedBox(height: 4),
                  Text(data.predictedFault.toUpperCase(), style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: Colors.purple.shade900)),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(4),
                          child: LinearProgressIndicator(value: data.confidence / 100, backgroundColor: Colors.purple.shade100, color: Colors.purple.shade600, minHeight: 6),
                        )
                      ),
                      const SizedBox(width: 12),
                      Text('${data.confidence.toStringAsFixed(0)}%', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.purple.shade700)),
                    ]
                  )
                ]
              )
            ),
          ] else ...[
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: Colors.grey.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.grey.shade200, style: BorderStyle.solid)),
              child: Center(
                child: Text('NO FAULT TRAJECTORY DETECTED', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.grey.shade500, letterSpacing: 1.0))
              )
            )
          ],
          
          const SizedBox(height: 32),
          
          Row(
             children: [
                Icon(Icons.warning_amber_rounded, color: Colors.orange.shade400, size: 20),
                const SizedBox(width: 8),
                Text('ACTIVE ALERTS', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.orange.shade400, letterSpacing: 1.0)),
             ]
          ),
          const SizedBox(height: 16),
          
          if (hasAlerts) ...[
            ...data.alerts.map((alert) => Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(8), border: Border.all(color: Colors.red.shade200)),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(width: 6, height: 6, margin: const EdgeInsets.only(top: 4, right: 10), decoration: BoxDecoration(color: Colors.red.shade600, shape: BoxShape.circle)),
                  Expanded(child: Text(alert, style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Colors.red.shade900, height: 1.3))),
                ]
              )
            )).toList()
          ] else ...[
             Padding(
              padding: const EdgeInsets.symmetric(vertical: 20),
              child: Center(
                child: Text('ALL SYSTEMS SECURE', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.grey.shade400, letterSpacing: 1.0)),
              )
            )
          ]
        ]
      )
    );
  }
}

class _ActionLogPanel extends StatelessWidget {
  final MotorDataProvider provider;
  const _ActionLogPanel({required this.provider});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200)
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
             children: [
                Icon(Icons.terminal, color: Colors.blue.shade600, size: 20),
                const SizedBox(width: 8),
                Text('SYSTEM ACTION LOGS', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.blue.shade600, letterSpacing: 1.0)),
             ]
          ),
          const SizedBox(height: 16),
          
          if (provider.actionLogs.isEmpty) ...[
             Center(child: Padding(padding: const EdgeInsets.all(20), child: Text('No actions logged', style: TextStyle(color: Colors.grey.shade400, fontWeight: FontWeight.bold))))
          ] else ...[
            ...provider.actionLogs.map((log) => Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${log.time.hour.toString().padLeft(2, '0')}:${log.time.minute.toString().padLeft(2, '0')}:${log.time.second.toString().padLeft(2, '0')}', 
                    style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Colors.grey.shade500, fontWeight: FontWeight.w600)
                  ),
                  const SizedBox(width: 12),
                  const Text('>', style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Colors.blueAccent, fontWeight: FontWeight.w900)),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(log.text, style: const TextStyle(fontSize: 12, color: Colors.black87, fontWeight: FontWeight.w600))
                  )
                ]
              )
            )).toList()
          ]
        ]
      )
    );
  }
}
