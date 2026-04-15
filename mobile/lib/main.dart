import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'providers/motor_provider.dart';
import 'screens/dashboard.dart';

void main() {
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => MotorDataProvider()..initialize()),
      ],
      child: const DrMotorApp(),
    ),
  );
}

class DrMotorApp extends StatelessWidget {
  const DrMotorApp({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'Dr. Motor',
      theme: ThemeData(
        fontFamily: 'Inter',
        scaffoldBackgroundColor: const Color(0xFFF9FAFB), // gray-50
        primaryColor: Colors.black,
        colorScheme: const ColorScheme.light(
          primary: Colors.black,
          secondary: Colors.grey,
        ),
      ),
      home: const DashboardScreen(),
    );
  }
}
