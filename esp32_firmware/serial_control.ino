// ============================================================
//  ESP32 Serial Control Firmware
//  Frequency output: software-timed digitalWrite (no LEDC)
//  Protocol: MODE:RELAY:FREQUENCY\n
//  Watchdog: 5-second timeout → Emergency Stop
// ============================================================

#define MOTOR_PIN 2

unsigned long lastCommandTime = 0;
unsigned long lastToggleTime  = 0;
bool pinState      = false;
bool motorRunning  = false;
float currentFreq  = 0.0;
String currentRelay = "STOP";

void setup() {
  Serial.begin(115200);
  while (!Serial) {;}
  pinMode(MOTOR_PIN, OUTPUT);
  digitalWrite(MOTOR_PIN, LOW);
  Serial.println("ESP32 USB Serial Control Booted. Awaiting commands...");
}

void loop() {
  // 1. Serial reader
  if (Serial.available() > 0) {
    String payload = Serial.readStringUntil('\n');
    payload.trim();
    if (payload.length() > 0) {
      parseCommand(payload);
      lastCommandTime = millis();
    }
  }

  // 2. Frequency toggle (software PWM at 50% duty)
  if (motorRunning && currentFreq > 0) {
    unsigned long halfPeriod = (unsigned long)(1000.0 / currentFreq / 2.0);
    if (millis() - lastToggleTime >= halfPeriod) {
      pinState = !pinState;
      digitalWrite(MOTOR_PIN, pinState ? HIGH : LOW);
      lastToggleTime = millis();
    }
  }

  // 3. Watchdog — 5 s silence → Emergency Stop
  if (motorRunning && lastCommandTime != 0 &&
      (millis() - lastCommandTime > 5000)) {
    Serial.println("[WATCHDOG] 5000ms Timeout. Emergency Stop.");
    executeStop();
    lastCommandTime = 0;
  }
}

void parseCommand(String cmd) {
  int c1 = cmd.indexOf(':');
  int c2 = cmd.indexOf(':', c1 + 1);

  if (c1 < 0 || c2 < 0) {
    Serial.println("[ERROR] Expected MODE:RELAY:FREQ");
    return;
  }

  String mode  = cmd.substring(0, c1);
  String relay = cmd.substring(c1 + 1, c2);
  float  freq  = cmd.substring(c2 + 1).toFloat();

  Serial.print("[ACK] Mode: "); Serial.print(mode);
  Serial.print(" | Relay: "); Serial.print(relay);
  Serial.print(" | Freq: "); Serial.println(freq);

  relay.toUpperCase();
  if (relay == "STOP" || relay == "EMERGENCY STOP" || relay == "EMERGENCY") {
    executeStop();
  } else if (relay == "START") {
    executeRun(freq);
  }
}

void executeRun(float freq) {
  currentFreq   = constrain(freq, 0.5, 100.0);
  motorRunning  = true;
  lastToggleTime = millis();
  Serial.print("[HARDWARE] Motor PWM at -> ");
  Serial.print(currentFreq);
  Serial.println(" Hz");
}

void executeStop() {
  motorRunning = false;
  currentFreq  = 0.0;
  digitalWrite(MOTOR_PIN, LOW);
  pinState = false;
  Serial.println("[HARDWARE] Motor pulled LOW.");
}
