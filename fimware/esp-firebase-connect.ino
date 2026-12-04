#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>

// ---- À configurer ----
const char* WIFI_SSID = "MON_WIFI";
const char* WIFI_PASS = "MON_MOT_DE_PASSE";
const char* DB_URL    = "https://mon-projet-default-rtdb.europe-west1.firebasedatabase.app"; // A changer

// ---- Broches ----
const int POT_PIN = 34;
const int LED_PIN = 2;   // LED intégrée

// ---- Intervalles (ms) ----
const unsigned long INTERVALLE_POT = 400;
const unsigned long INTERVALLE_LED = 400;

unsigned long dernierPot = 0;
unsigned long dernierLed = 0;

void connecterWiFi() {
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Connexion WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nConnecté : " + WiFi.localIP().toString());
}

void envoyerPotentiometre() {
  // Moyenne de 16 lectures pour limiter le bruit
  long somme = 0;
  for (int i = 0; i < 16; i++) somme += analogRead(POT_PIN);
  int raw = somme / 16;
  float tension = analogReadMilliVolts(POT_PIN) / 1000.0;
  int pourcent = map(raw, 0, 4095, 0, 100);

  String body = "{\"raw\":" + String(raw) +
                ",\"tension\":" + String(tension, 2) +
                ",\"pourcent\":" + String(pourcent) +
                ",\"ts\":{\".sv\":\"timestamp\"}}";

  WiFiClientSecure client;
  client.setInsecure();  // OK pour un test

  HTTPClient http;
  http.begin(client, String(DB_URL) + "/potentiometre.json");
  http.addHeader("Content-Type", "application/json");

  int code = http.PUT(body);
  Serial.printf("POT  HTTP %d | raw=%d | %.2f V | %d %%\n", code, raw, tension, pourcent);
  http.end();
}

void lireLed() {
  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;
  http.begin(client, String(DB_URL) + "/led.json");
  int code = http.GET();

  if (code == 200) {
    String etat = http.getString();
    etat.trim();  // "true", "false" ou "null"
    digitalWrite(LED_PIN, etat == "true" ? HIGH : LOW);
    Serial.println("LED  : " + etat);
  } else {
    Serial.printf("LED  HTTP %d\n", code);
  }
  http.end();
}

void setup() {
  Serial.begin(115200);

  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);

  connecterWiFi();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connecterWiFi();

  unsigned long maintenant = millis();

  if (maintenant - dernierLed >= INTERVALLE_LED) {
    dernierLed = maintenant;
    lireLed();
  }

  if (maintenant - dernierPot >= INTERVALLE_POT) {
    dernierPot = maintenant;
    envoyerPotentiometre();
  }
}