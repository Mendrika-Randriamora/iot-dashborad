![Image](public/image.jpg)

# IoT Dashboard

Projet de test IoT : un **ESP32** envoie la valeur d'un **potentiomètre** vers **Firebase Realtime Database**, et un **dashboard web** (React) l'affiche en temps réel. Le dashboard permet aussi de **piloter une LED** de l'ESP32 via un booléen stocké dans Firebase.

## Fonctionnalités

- Lecture d'un potentiomètre sur l'ESP32 (tension, pourcentage, horodatage)
- Envoi des mesures vers Firebase toutes les secondes
- Affichage en temps réel sur la page web (sans rechargement)
- Commande à distance d'une LED depuis la page web

## Architecture

```
┌──────────────┐   PUT /potentiometre   ┌───────────────────┐   onValue()   ┌──────────────┐
│    ESP32     │ ─────────────────────▶ │     Firebase      │ ────────────▶ │  Dashboard   │
│ potentiomètre│                        │ Realtime Database │               │ React (web)  │
│     + LED    │ ◀───────────────────── │                   │ ◀──────────── │              │
└──────────────┘      GET /led          └───────────────────┘  set(/led)    └──────────────┘
```

## Structure de la base Firebase

```json
{
  "potentiometre": {
    "raw": 2048,
    "tension": 1.65,
    "pourcent": 50,
    "ts": 1764800000000
  },
  "led": false
}
```

| Nœud | Type | Écrit par | Lu par |
|---|---|---|---|
| `potentiometre` | objet | ESP32 | Dashboard |
| `led` | booléen | Dashboard | ESP32 |

## Structure du projet

```
iot-dashboard/
├── .env                 ← credentials Firebase (non versionné)
├── .env.example         ← modèle des variables
├── package.json
├── firmware/
│   └── iot_firebase.ino ← code de l'ESP32
└── src/
    ├── main.tsx
    ├── firebase.ts      ← initialisation Firebase
    ├── useCapteur.ts    ← hook : écoute des mesures
    ├── useLed.ts        ← hook : lecture et commande de la LED
    └── App.tsx          ← interface
```

## Matériel

- ESP32 classique (DevKit)
- Potentiomètre (10 kΩ recommandé)
- LED intégrée de la carte (GPIO2), ou LED externe + résistance 220 Ω

### Câblage

| Potentiomètre | ESP32 |
|---|---|
| Une extrémité | 3V3 |
| Autre extrémité | GND |
| Broche du milieu (curseur) | GPIO34 |

> Alimenter le potentiomètre en **3,3 V uniquement** : les entrées de l'ESP32 ne supportent pas 5 V.

La LED intégrée est sur le **GPIO2** sur la plupart des cartes. Pour une LED externe : GPIO23 → résistance 220 Ω → patte longue (+), patte courte (−) → GND, puis adapter `LED_PIN` dans le code.

## Installation

### 1. Configurer Firebase

1. Créer un projet sur la [console Firebase](https://console.firebase.google.com).
2. **Build → Realtime Database → Create Database**.
3. Créer à la racine le nœud `led` avec la valeur booléenne `false`.
4. Ajouter une application Web (`</>`) dans *Paramètres du projet* pour récupérer les credentials.

Règles de la base (*Realtime Database → Rules*) :

```json
{
  "rules": {
    "potentiometre": { ".read": true, ".write": true },
    "led": { ".read": true, ".write": true }
  }
}
```

### 2. Dashboard web

```bash
git clone git@github.com:Mendrika-Randriamora/iot-dashborad.git
cd iot-dashborad
npm install
cp .env.example .env # renseigner vos crédits firebase
```
Lancer en développement :

```bash
npm run dev
```

### 3. Firmware ESP32

1. Ouvrir `firmware/iot_firebase.ino` dans l'Arduino IDE (carte : *ESP32 Dev Module*).
2. Modifier les constantes en haut du fichier :

```cpp
const char* WIFI_SSID = "TON_WIFI";
const char* WIFI_PASS = "TON_MOT_DE_PASSE";
const char* DB_URL    = "https://mon-projet-default-rtdb.europe-west1.firebasedatabase.app";
```

3. Téléverser, puis ouvrir le moniteur série à **115200 bauds**.

Sortie attendue :

```
LED  : false
POT  HTTP 200 | raw=2048 | 1.65 V | 50 %
```

> `DB_URL` ne doit pas se terminer par `/`.

## Utilisation

- Tourner le potentiomètre : tension et pourcentage se mettent à jour sur la page.
- Cliquer sur **Allumer** / **Éteindre** : la valeur de `led` change dans Firebase, et l'ESP32 applique le changement en environ 1 seconde.

## Déploiement sur Netlify

1. Pousser le projet sur GitHub (vérifier que `.env` est dans `.gitignore`).
2. Sur [Netlify](https://app.netlify.com) : **Add new site → Import an existing project → GitHub**.
3. Réglages de build :

| Champ | Valeur |
|---|---|
| Build command | `npm run build` |
| Publish directory | `dist` |

4. Dans *Site configuration → Environment variables*, ajouter les 5 variables `VITE_FIREBASE_*`.
5. Déployer. Chaque `git push` redéploie automatiquement.

> Les variables `VITE_*` sont injectées **au moment du build** : après modification, relancer un déploiement.

## Dépannage

| Problème | Piste |
|---|---|
| Page blanche | Console du navigateur : variable `VITE_*` manquante sur Netlify ou dans `.env` |
| Aucune donnée affichée | Vérifier `VITE_FIREBASE_DATABASE_URL` et que l'ESP32 renvoie `HTTP 200` |
| `HTTP 401` côté ESP32 | Règles Firebase : `.read` / `.write` manquants sur le nœud concerné |
| Le bouton reste sur « Chargement… » | Le nœud `led` n'existe pas encore dans la base |
| La LED ne réagit pas | Vérifier `LED : true` dans le moniteur série, et la broche `LED_PIN` |
| Valeurs du potentiomètre instables | Utiliser un potentiomètre de 10 kΩ, éviter les valeurs > 100 kΩ |
| WiFi actif et lecture analogique cassée | Utiliser une broche ADC1 (GPIO 32 à 39), pas ADC2 |

## Sécurité

Cette configuration est prévue pour un **test**. Avec `.write: true`, toute personne connaissant l'URL de la base peut modifier `potentiometre` et `led`. Avant tout usage réel (relais, moteur, données sensibles) :

- authentifier l'ESP32 (bibliothèque `Firebase-ESP-Client`) ;
- passer les règles à `auth != null` ;
- activer la vérification du certificat TLS dans le firmware (remplacer `client.setInsecure()`).

La clé API Firebase côté web n'est pas secrète : ce sont les règles de la base qui protègent les données.

## Pistes d'amélioration

- Historique des mesures (`POST` côté ESP32, `limitToLast` côté web) et graphique
- Streaming temps réel côté ESP32 pour supprimer le délai de la LED
- Authentification Firebase
- Plusieurs capteurs et plusieurs appareils

## Stack

ESP32 (Arduino) · Firebase Realtime Database · React · TypeScript · Vite · Netlify