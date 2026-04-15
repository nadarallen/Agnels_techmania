// MINIMAL BLINK TEST — No serial, no backend
// Flash this, LED on GPIO2 should blink at 2 Hz immediately
// If it does NOT blink, GPIO2 / LEDC has a board issue

#define LED_PIN  2
#define LEDC_RES 10   // 10-bit

void setup() {
  ledcAttach(LED_PIN, 2, LEDC_RES);  // 2 Hz
  ledcWrite(LED_PIN, 512);           // 50% duty → blink
}

void loop() {
  // Nothing — LEDC is pure hardware, no loop needed
}
