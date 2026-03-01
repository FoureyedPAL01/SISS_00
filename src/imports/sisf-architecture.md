Based on the below architecture design a flutter app:
# Smart Irrigation System with Fertigation (SISF)
### Project Architecture · v1.0
> **Rust Core × Flutter UI × flutter_rust_bridge × ESP32**
>
> A hybrid cross-platform architecture for an IoT-driven smart irrigation system featuring soil moisture–based automation, predictive weather control, fertigation alerts, fault detection, and real-time mobile monitoring.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture Layers](#2-architecture-layers)
   - [Hardware & Connectivity Layer](#21-hardware--connectivity-layer)
   - [Core Logic Layer (Rust)](#22-core-logic-layer-rust)
   - [Bridge Layer (flutter_rust_bridge)](#23-bridge-layer)
   - [Application Layer (Flutter)](#24-application-layer-flutter)
   - [Cloud & External Services Layer](#25-cloud--external-services-layer)
3. [Feature Architecture](#3-feature-architecture)
4. [Data Models & Database Schema](#4-data-models--database-schema)
5. [Cross-Cutting Concerns](#5-cross-cutting-concerns)
6. [Platform & Deployment](#6-platform--deployment)
7. [Architecture Decision Log](#7-architecture-decision-log)
8. [Glossary](#8-glossary)

---

## 1. System Overview

### 1.1 High-Level Layer Diagram

```
┌─────────────────────────────────────────────────────────┐
│                  CLOUD / EXTERNAL SERVICES              │
│   Supabase (DB · Auth · Realtime) · Open-Meteo API     │
└──────────────────────────┬──────────────────────────────┘
                           │ HTTPS / WSS
┌──────────────────────────▼──────────────────────────────┐
│                   APPLICATION LAYER                     │
│            Flutter (Dart) — UI + State Mgmt             │
│  Dashboard · Charts · Crop Profiles · Alerts · Manual   │
└──────────────────────────┬──────────────────────────────┘
                           │ flutter_rust_bridge (FFI)
┌──────────────────────────▼──────────────────────────────┐
│                     BRIDGE LAYER                        │
│  Auto-generated type-safe Dart ↔ Rust bindings          │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│                    CORE LOGIC LAYER (Rust)              │
│  Irrigation Engine · Weather Service · ET Calculator    │
│  Fault Detector · Water Logger · Fertigation Tracker    │
└──────────────────────────┬──────────────────────────────┘
                           │ MQTT / HTTP / WebSocket
┌──────────────────────────▼──────────────────────────────┐
│               HARDWARE / CONNECTIVITY LAYER             │
│  ESP32 · Soil Moisture · DHT11 · Rain Sensor · Flow    │
│  Sensor (YF-S201) · MOSFET · Relay · 12V DC Pump       │
└─────────────────────────────────────────────────────────┘
```

### 1.2 Data Flow

```
ESP32 Sensors (Soil Moisture, DHT11, Rain, Flow YF-S201)
    │
    │  MQTT publish (JSON frames, QoS 1)
    ▼
Rust Transport Layer ──parse──► Rust Domain Models
    │                                   │
    │  FFI stream                       │  persist
    ▼                                   ▼
Dart Stream<SensorData>       Supabase / Local SQLite
    │                                   │
    │  Riverpod providers               │  historical queries
    ▼                                   ▼
Flutter Dashboard UI          Open-Meteo Weather API
    │                                   │
    │  user tap (manual pump / crop)    │  forecast → Rust
    ▼                                   ▼
Rust Command Handler ──MQTT──► ESP32 (pump relay ON/OFF)
```

---

## 2. Architecture Layers

### 2.1 Hardware & Connectivity Layer

#### 2.1.1 Component Wiring & Roles

| Component | Role | ESP32 Connection | Notes |
|---|---|---|---|
| **Soil Moisture Sensor** | Measures volumetric water content | ADC pin (e.g. GPIO 34) | Analog output; calibrate wet/dry range per soil type |
| **DHT11** | Temperature & humidity | Digital GPIO (e.g. GPIO 27) | Single-wire protocol; 2 s min read interval |
| **Rain Sensor** | Detects active rainfall | Digital GPIO (e.g. GPIO 26) | Active-low; hardware safety override for pump |
| **Flow Sensor YF-S201** | Measures water flow rate | Interrupt GPIO (e.g. GPIO 25) | Pulse counting; ~450 pulses/L; use ISR for accuracy |
| **MOSFET Driver Module** | Switches 12 V pump circuit | PWM/Digital GPIO (e.g. GPIO 14) | Logic-level gate; drives pump via relay |
| **Relay Module** | Galvanic isolation for pump | Controlled by MOSFET output | Prevents back-EMF damage to ESP32 |
| **DC Pump (12 V)** | Water delivery | Via relay + 12 V adapter | Mini submersible; rated 2 A max |
| **ESP32** | MCU — sensor reading, MQTT pub, pump control | — | WiFi for MQTT; dual-core for concurrent I/O |

**Power Supply:** 5 V / 2 A USB charger → ESP32; 12 V / 2 A adapter → DC pump via MOSFET + relay.

#### 2.1.2 Communication Protocol (ESP32 ↔ Rust Core)

| Protocol | Direction | Use |
|---|---|---|
| **MQTT** (primary) | ESP32 → Cloud → Rust | Sensor telemetry (soil, temp, humidity, rain, flow) |
| **MQTT** | Rust → Cloud → ESP32 | Pump commands (ON/OFF), threshold updates |
| **HTTP REST** | Rust → Open-Meteo | Weather forecast fetch |

**MQTT Topic Structure:**

```
sisf/{device_id}/telemetry      → ESP32 publishes sensor JSON every 10 s
sisf/{device_id}/status         → ESP32 publishes online/offline heartbeat every 30 s
sisf/{device_id}/commands       → Rust publishes pump ON/OFF, threshold changes
sisf/{device_id}/ack            → ESP32 acknowledges received commands
```

**Telemetry JSON Frame:**

```json
{
  "device_id": "esp32-001",
  "ts": 1708617600,
  "soil_moisture": 42.5,
  "temperature": 28.3,
  "humidity": 65.0,
  "rain_detected": false,
  "flow_rate_lpm": 1.2,
  "pump_state": "off",
  "uptime_s": 86400
}
```

#### 2.1.3 ESP32 Firmware Responsibilities

The ESP32 firmware (Arduino/ESP-IDF, outside this architecture's scope) must:

- Read all sensors at a configurable interval (default 10 s)
- Publish telemetry via MQTT with QoS 1
- Subscribe to `sisf/{device_id}/commands` and execute pump ON/OFF
- Implement **hardware rain safety**: if rain sensor goes active, immediately cut pump regardless of MQTT commands
- Emit heartbeat on `sisf/{device_id}/status` every 30 s
- Acknowledge commands on `sisf/{device_id}/ack`
- Count flow sensor pulses via ISR and report cumulative liters

---

### 2.2 Core Logic Layer (Rust)

The Rust core compiles as a native library (`.so` / `.dll` / `.framework`) embedded in the Flutter app.

#### 2.2.1 Project Structure

```
sisf/
├── rust/                              # Rust workspace
│   ├── Cargo.toml                     # workspace members
│   ├── core/                          # domain logic (no I/O)
│   │   └── src/
│   │       ├── lib.rs
│   │       ├── models/
│   │       │   ├── sensor.rs          # SensorData, SoilMoisture, etc.
│   │       │   ├── irrigation.rs      # IrrigationDecision, PumpCommand
│   │       │   ├── weather.rs         # WeatherForecast, RainPrediction
│   │       │   ├── crop.rs            # CropProfile, thresholds
│   │       │   ├── water_log.rs       # WaterUsageRecord
│   │       │   └── alert.rs           # AlertRule, FaultType
│   │       ├── services/
│   │       │   ├── irrigation_engine.rs   # core decision logic
│   │       │   ├── weather_service.rs     # forecast fetching + caching
│   │       │   ├── et_calculator.rs       # evapotranspiration (Hargreaves)
│   │       │   ├── water_tracker.rs       # usage estimation from flow
│   │       │   ├── fault_detector.rs      # stuck sensors, pump anomalies
│   │       │   ├── fertigation_tracker.rs # days since fertilized, alerts
│   │       │   ├── efficiency_scorer.rs   # irrigation efficiency 0–100%
│   │       │   └── scheduler.rs           # dynamic threshold scheduling
│   │       └── errors.rs
│   ├── transport/                     # I/O layer
│   │   └── src/
│   │       ├── lib.rs
│   │       └── mqtt.rs                # rumqttc client, topic mgmt
│   ├── ffi/                           # FFI bridge surface
│   │   └── src/
│   │       ├── lib.rs
│   │       └── api/
│   │           ├── sensor_api.rs      # stream_sensor_data()
│   │           ├── pump_api.rs        # set_pump(), get_pump_state()
│   │           ├── weather_api.rs     # get_forecast()
│   │           ├── crop_api.rs        # set_crop_profile(), list_crops()
│   │           ├── water_api.rs       # get_water_usage(), get_efficiency()
│   │           ├── alert_api.rs       # stream_alerts(), set_alert_rules()
│   │           └── fertigation_api.rs # get_fertigation_status(), reset()
│   └── storage/                       # local persistence
│       └── src/
│           ├── lib.rs
│           └── sqlite.rs             # readings cache, sync queue
├── flutter/                           # Flutter project
└── shared/                            # proto/schema (optional)
```

#### 2.2.2 Rust Crates

| Crate | Purpose in SISF |
|---|---|
| `tokio` | Async runtime for MQTT listener, weather polling, scheduled tasks |
| `rumqttc` | MQTT v3.1.1 client — subscribe to ESP32 telemetry, publish pump commands |
| `reqwest` + `rustls-tls` | HTTP client for Open-Meteo weather API |
| `serde` / `serde_json` | Serialize/deserialize MQTT JSON frames and API responses |
| `thiserror` | Typed error enums per service (`IrrigationError`, `WeatherError`, etc.) |
| `sqlx` / `rusqlite` | Local SQLite for offline reading cache and sync queue |
| `tracing` | Structured logging across all services |
| `chrono` | UTC timestamps, timezone conversion, "days since fertilized" math |
| `tokio-stream` | Bridge async sensor streams to FFI for Dart consumption |
| `flutter_rust_bridge` | Generate type-safe Dart bindings from `#[frb]` annotations |
| `parking_lot` | Fast `Mutex`/`RwLock` for shared state between MQTT listener and FFI |
| `config` | Layered config (default thresholds, MQTT broker URL, API endpoints) |
| `uuid` | Device and reading IDs (UUIDv7 for time-ordering) |
| `secrecy` | Wrap MQTT credentials and API keys to prevent accidental logging |
| `tokio-retry` | Retry weather API calls and MQTT reconnections with backoff |

#### 2.2.3 Key Service: Irrigation Engine

The irrigation engine is the central decision-making service. It runs on every new telemetry frame:

```rust
pub struct IrrigationEngine {
    weather:     Arc<WeatherService>,
    crop:        Arc<CropProfileManager>,
    et_calc:     Arc<EtCalculator>,
    fault:       Arc<FaultDetector>,
    water:       Arc<WaterTracker>,
    state:       RwLock<IrrigationState>,
}

impl IrrigationEngine {
    /// Called on every new telemetry frame from ESP32
    pub async fn evaluate(&self, data: &SensorData) -> IrrigationDecision {
        // 1. Check faults (stuck sensor, pump anomaly)
        if let Some(fault) = self.fault.check(data) {
            return IrrigationDecision::Fault(fault);
        }

        // 2. Hardware rain override
        if data.rain_detected {
            return IrrigationDecision::SkipRain;
        }

        // 3. Get active crop profile thresholds
        let profile = self.crop.active_profile();
        let thresholds = profile.dynamic_thresholds(
            data.temperature, data.humidity
        );

        // 4. Check weather forecast — skip if rain predicted
        if self.weather.rain_predicted_within_hours(6).await {
            return IrrigationDecision::SkipForecast;
        }

        // 5. Calculate ET-based water need
        let et_need = self.et_calc.hargreaves(
            data.temperature, data.humidity, profile.crop_coefficient
        );

        // 6. Decide based on soil moisture vs dynamic threshold
        if data.soil_moisture < thresholds.dry_threshold {
            IrrigationDecision::Irrigate {
                duration_s: profile.irrigation_duration_s,
                reason: format!("Soil {}% < threshold {}%",
                    data.soil_moisture, thresholds.dry_threshold),
            }
        } else {
            IrrigationDecision::Skip
        }
    }
}
```

#### 2.2.4 Service Pattern

All services follow the `Arc<>` shared ownership pattern:

```rust
pub struct WeatherService {
    client:    reqwest::Client,
    cache:     RwLock<Option<CachedForecast>>,
    latitude:  f64,
    longitude: f64,
}

impl WeatherService {
    pub async fn fetch_forecast(&self) -> Result<WeatherForecast, WeatherError> { … }
    pub async fn rain_predicted_within_hours(&self, hours: u32) -> bool { … }
}
```

---

### 2.3 Bridge Layer

The bridge is **entirely generated** by `flutter_rust_bridge`. No manual unsafe code.

#### 2.3.1 Annotated FFI Surface

```rust
use flutter_rust_bridge::frb;

// ── Streams (real-time push to Dart) ──
#[frb]
pub fn stream_sensor_data() -> impl Stream<Item = SensorData> { … }

#[frb]
pub fn stream_alerts() -> impl Stream<Item = Alert> { … }

#[frb]
pub fn stream_irrigation_decisions() -> impl Stream<Item = IrrigationDecision> { … }

// ── Futures (request/response) ──
#[frb]
pub async fn set_pump(state: PumpCommand) -> Result<(), String> { … }

#[frb]
pub async fn get_forecast() -> Result<WeatherForecast, String> { … }

#[frb]
pub async fn set_crop_profile(profile: CropProfile) -> Result<(), String> { … }

#[frb]
pub async fn get_water_usage(range: TimeRange) -> Result<WaterUsageSummary, String> { … }

#[frb]
pub async fn get_efficiency_score() -> Result<EfficiencyScore, String> { … }

#[frb]
pub async fn get_fertigation_status() -> Result<FertigationStatus, String> { … }

#[frb]
pub async fn reset_fertigation_counter() -> Result<(), String> { … }

// ── Sync ──
#[frb(sync)]
pub fn get_version() -> String { … }

// ── Domain Types (auto-generated to Dart classes) ──
#[frb(non_opaque)]
pub struct SensorData {
    pub soil_moisture: f64,
    pub temperature: f64,
    pub humidity: f64,
    pub rain_detected: bool,
    pub flow_rate_lpm: f64,
    pub pump_state: PumpState,
    pub timestamp: i64,
}

#[frb]
pub enum IrrigationDecision {
    Irrigate { duration_s: u32, reason: String },
    Skip,
    SkipRain,
    SkipForecast,
    Fault(FaultInfo),
}

#[frb]
pub enum PumpCommand { On, Off }

#[frb]
pub enum PumpState { On, Off, Unknown }
```

---

### 2.4 Application Layer (Flutter)

#### 2.4.1 Project Structure

```
flutter/
├── lib/
│   ├── main.dart
│   ├── core/
│   │   ├── di/                        # get_it service locator
│   │   ├── router/                    # go_router — tab-based navigation
│   │   ├── theme/                     # green agriculture theme, dark mode
│   │   └── utils/                     # formatters (°C, %, L/min)
│   ├── features/
│   │   ├── dashboard/                 # real-time gauges, sensor cards
│   │   │   ├── data/
│   │   │   ├── domain/
│   │   │   └── presentation/
│   │   ├── irrigation/                # irrigation status, decision log
│   │   ├── weather/                   # forecast display, rain prediction
│   │   ├── pump_control/             # manual ON/OFF toggle
│   │   ├── crop_profiles/            # crop selection & threshold config
│   │   ├── water_usage/              # usage charts, efficiency score
│   │   ├── fertigation/              # days counter, fertilizer alerts
│   │   ├── alerts/                   # notification history, rule config
│   │   ├── fault_monitor/            # fault detection status
│   │   └── settings/                 # device config, MQTT broker, theme
│   ├── shared/                        # reusable widgets
│   │   ├── sensor_gauge.dart          # circular gauge widget
│   │   ├── status_card.dart           # sensor status card
│   │   ├── time_series_chart.dart     # fl_chart line chart wrapper
│   │   └── pump_toggle.dart           # animated pump switch
│   └── generated/                     # DO NOT EDIT — frb output
├── android/ · ios/ · macos/ · windows/ · linux/
└── pubspec.yaml
```

#### 2.4.2 Flutter/Dart Packages

| Package | Purpose in SISF |
|---|---|
| `flutter_riverpod` | State management; wraps Rust streams as `StreamProvider` |
| `go_router` | Tab-based navigation (Dashboard, Irrigation, Water, Settings) |
| `supabase_flutter` | Auth, Postgres REST, Realtime subscriptions |
| `fl_chart` | Time-series charts for moisture, temperature, water usage |
| `syncfusion_flutter_gauges` | Circular gauges for soil moisture, humidity, efficiency score |
| `freezed` | Immutable Dart model classes with `copyWith` |
| `get_it` | DI — register Rust bridge, repositories at startup |
| `shared_preferences` | Theme, last device, crop selection persistence |
| `flutter_secure_storage` | Auth tokens, MQTT credentials |
| `flutter_local_notifications` | Push alerts: pump ON/OFF, dry soil, rain, faults, fertigation |
| `connectivity_plus` | Detect network changes, trigger sync queue flush |
| `intl` | Number/date formatting, localization support |
| `path_provider` | Export CSV logs, cache weather data |

#### 2.4.3 State Architecture (Riverpod)

```dart
// Real-time sensor stream from Rust core
final sensorStreamProvider = StreamProvider<SensorData>((ref) {
  return api.streamSensorData();
});

// Irrigation decision stream
final irrigationProvider = StreamProvider<IrrigationDecision>((ref) {
  return api.streamIrrigationDecisions();
});

// Alert stream
final alertStreamProvider = StreamProvider<Alert>((ref) {
  return api.streamAlerts();
});

// Manual pump control
final pumpControlProvider = AsyncNotifierProvider<PumpController, PumpState>(
  PumpController.new,
);

// Crop profile management
final cropProfileProvider = AsyncNotifierProvider<CropManager, CropProfile>(
  CropManager.new,
);

// Water usage (fetched on demand)
final waterUsageProvider = FutureProvider.family<WaterUsageSummary, TimeRange>(
  (ref, range) => api.getWaterUsage(range),
);

// Efficiency score
final efficiencyProvider = FutureProvider<EfficiencyScore>(
  (ref) => api.getEfficiencyScore(),
);
```

#### 2.4.4 Screen Map

| Screen | Key Widgets | Data Source |
|---|---|---|
| **Dashboard** | Soil moisture gauge, temp/humidity cards, pump status indicator, rain badge | `sensorStreamProvider` |
| **Irrigation** | Current decision card, decision history list, threshold editor | `irrigationProvider`, `cropProfileProvider` |
| **Weather** | 7-day forecast cards, rain probability chart, next-rain countdown | `weatherForecastProvider` |
| **Pump Control** | Large animated toggle, pump runtime timer, safety override indicator | `pumpControlProvider` |
| **Crop Profiles** | Crop list (Wheat, Rice, Tomato…), threshold sliders, active badge | `cropProfileProvider` |
| **Water Usage** | Daily/weekly/monthly bar charts, total liters counter, efficiency donut | `waterUsageProvider`, `efficiencyProvider` |
| **Fertigation** | Days-since-fertilized counter, nutrient depletion estimate, reset button | `fertigationProvider` |
| **Alerts** | Notification list, rule editor (metric, operator, threshold), toggle | `alertStreamProvider` |
| **Settings** | Device ID, MQTT broker, location (lat/lng), theme toggle, about | `shared_preferences` |

---

### 2.5 Cloud & External Services Layer

#### 2.5.1 Supabase

| Feature | Use in SISF |
|---|---|
| **Postgres** | Store readings history, crop profiles, water logs, alert rules, user profiles |
| **Auth** | Email/OAuth login for multi-user support |
| **Realtime** | Push new readings to other connected dashboards instantly |
| **Storage** | Export CSV/PDF reports |
| **Edge Functions** | Scheduled aggregation (daily water totals), FCM push notification dispatch |
| **RLS** | Per-user device and data isolation |

#### 2.5.2 Open-Meteo Weather API

- **Endpoint:** `https://api.open-meteo.com/v1/forecast`
- **Parameters:** `latitude`, `longitude`, `hourly=precipitation_probability,temperature_2m`
- **Cache:** Rust `WeatherService` caches responses for 1 hour; avoids rate limiting
- **Integration:** Rust fetches → parses to `WeatherForecast` model → Dart receives typed data via FFI
- **No API key required** — free and open-source

---

## 3. Feature Architecture

### 3.1 Feature → Service Mapping

| # | Feature | Rust Service | Key Logic |
|---|---|---|---|
| 1 | Auto Soil Moisture Irrigation | `IrrigationEngine` | Compare `soil_moisture` against crop-specific threshold; issue `PumpCommand::On` |
| 2 | Predictive Weather Control | `WeatherService` | Fetch Open-Meteo forecast; skip irrigation if `precipitation_probability > 60%` within 6 h |
| 3 | IoT Remote Monitoring | `SensorApi` (FFI stream) | Stream `SensorData` to Flutter dashboard via `StreamProvider` |
| 4 | Manual Pump Control | `PumpApi` | Publish MQTT command on `sisf/{id}/commands`; override auto decision |
| 5 | Rain Detection Safety | `IrrigationEngine` | `rain_detected == true` → immediate `PumpCommand::Off`; hardware override on ESP32 |
| 6 | Environmental Monitoring | `SensorApi` | DHT11 temp + humidity displayed on dashboard; fed into threshold calculations |
| 7 | Smart Pump Scheduling | `Scheduler` + `CropProfileManager` | Adjust thresholds dynamically: high temp → lower moisture threshold (water sooner) |
| 8 | Water Usage Logging | `WaterTracker` | Accumulate flow sensor pulses → liters; store daily totals in SQLite + Supabase |
| 9 | Alert / Notifications | `AlertService` | Evaluate rules on each telemetry frame; push via `flutter_local_notifications` |
| 10 | Crop-Specific Profiles | `CropProfileManager` | Store per-crop thresholds, duration, weather sensitivity; user selects in app |
| 11 | Irrigation Efficiency Score | `EfficiencyScorer` | `score = f(water_used, moisture_improvement, rain_contribution)` → 0–100% |
| 12 | Fault Detection | `FaultDetector` | Detect: sensor value stuck > 5 min, pump ON but no moisture change > 10 min, no telemetry > 60 s |
| 13 | ET Calculation | `EtCalculator` | Hargreaves equation: `ET₀ = 0.0023 × (T_mean + 17.8) × (T_max - T_min)^0.5 × Ra` |
| 14 | Fertigation Alert | `FertigationTracker` | Count days since last fertilized; estimate nutrient depletion from water usage logs |

### 3.2 Decision Flow Diagram

```
New Telemetry Frame Arrives (every 10s)
    │
    ▼
┌─────────────────┐     YES
│ Fault Detected?  ├──────────► Alert: FAULT  →  Pump OFF
└────────┬────────┘
         │ NO
         ▼
┌─────────────────┐     YES
│ Rain Detected?   ├──────────► Decision: SKIP_RAIN  →  Pump OFF
└────────┬────────┘
         │ NO
         ▼
┌─────────────────┐     YES
│ Rain Forecast?   ├──────────► Decision: SKIP_FORECAST
└────────┬────────┘
         │ NO
         ▼
┌──────────────────────────┐
│ Get Dynamic Thresholds   │  (crop profile + temp + humidity)
└────────┬─────────────────┘
         ▼
┌──────────────────────────┐     YES
│ Soil < Dry Threshold?    ├──────────► Decision: IRRIGATE
└────────┬─────────────────┘              (duration from crop profile)
         │ NO
         ▼
    Decision: SKIP (soil adequate)
```

---

## 4. Data Models & Database Schema

### 4.1 Supabase/Postgres Schema

```sql
-- User profiles (extends Supabase auth.users)
CREATE TABLE public.profiles (
    id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT,
    timezone     TEXT DEFAULT 'Asia/Kolkata',
    location_lat DOUBLE PRECISION,
    location_lng DOUBLE PRECISION,
    created_at   TIMESTAMPTZ DEFAULT now()
);

-- Registered ESP32 devices
CREATE TABLE public.devices (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id   UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    mqtt_topic TEXT NOT NULL,           -- e.g. 'sisf/esp32-001'
    last_seen  TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Sensor readings (time-series)
CREATE TABLE public.readings (
    id            BIGSERIAL PRIMARY KEY,
    device_id     UUID REFERENCES public.devices(id) ON DELETE CASCADE,
    soil_moisture DOUBLE PRECISION NOT NULL,
    temperature   DOUBLE PRECISION NOT NULL,
    humidity      DOUBLE PRECISION NOT NULL,
    rain_detected BOOLEAN DEFAULT false,
    flow_rate_lpm DOUBLE PRECISION DEFAULT 0,
    pump_state    TEXT DEFAULT 'off',
    recorded_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_readings_device_time ON readings(device_id, recorded_at DESC);

-- Crop irrigation profiles
CREATE TABLE public.crop_profiles (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id              UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    name                  TEXT NOT NULL,     -- 'Wheat', 'Rice', 'Tomato'
    dry_threshold         DOUBLE PRECISION NOT NULL DEFAULT 30.0,
    wet_threshold         DOUBLE PRECISION NOT NULL DEFAULT 70.0,
    irrigation_duration_s INTEGER NOT NULL DEFAULT 300,
    weather_sensitivity   DOUBLE PRECISION DEFAULT 0.6,  -- rain prob threshold
    crop_coefficient      DOUBLE PRECISION DEFAULT 1.0,  -- Kc for ET calc
    is_active             BOOLEAN DEFAULT false
);

-- Daily water usage logs
CREATE TABLE public.water_logs (
    id         BIGSERIAL PRIMARY KEY,
    device_id  UUID REFERENCES public.devices(id) ON DELETE CASCADE,
    date       DATE NOT NULL,
    total_liters     DOUBLE PRECISION NOT NULL DEFAULT 0,
    pump_runtime_s   INTEGER NOT NULL DEFAULT 0,
    efficiency_score DOUBLE PRECISION,     -- 0–100
    recorded_at      TIMESTAMPTZ DEFAULT now()
);

-- Alert rules
CREATE TABLE public.alert_rules (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES public.devices(id) ON DELETE CASCADE,
    metric    TEXT NOT NULL,               -- 'soil_moisture', 'temperature', etc.
    operator  TEXT NOT NULL,               -- 'gt', 'lt', 'eq'
    threshold DOUBLE PRECISION NOT NULL,
    enabled   BOOLEAN DEFAULT true
);

-- Fertigation tracking
CREATE TABLE public.fertigation (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id         UUID REFERENCES public.devices(id) ON DELETE CASCADE,
    last_fertilized   TIMESTAMPTZ NOT NULL DEFAULT now(),
    estimated_depletion_days INTEGER DEFAULT 30,
    notes             TEXT
);

-- Irrigation decision log
CREATE TABLE public.irrigation_log (
    id         BIGSERIAL PRIMARY KEY,
    device_id  UUID REFERENCES public.devices(id) ON DELETE CASCADE,
    decision   TEXT NOT NULL,              -- 'irrigate', 'skip', 'skip_rain', etc.
    reason     TEXT,
    duration_s INTEGER,
    decided_at TIMESTAMPTZ DEFAULT now()
);

-- RLS on all tables
ALTER TABLE profiles       ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices        ENABLE ROW LEVEL SECURITY;
ALTER TABLE readings       ENABLE ROW LEVEL SECURITY;
ALTER TABLE crop_profiles  ENABLE ROW LEVEL SECURITY;
ALTER TABLE water_logs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_rules    ENABLE ROW LEVEL SECURITY;
ALTER TABLE fertigation    ENABLE ROW LEVEL SECURITY;
ALTER TABLE irrigation_log ENABLE ROW LEVEL SECURITY;
```

---

## 5. Cross-Cutting Concerns

### 5.1 Security

| Concern | Approach |
|---|---|
| MQTT credentials | Stored in platform keychain via `flutter_secure_storage`; never in source |
| API keys | Routed through Supabase Edge Functions; client never holds keys directly |
| Communication | MQTT over TLS (port 8883); HTTPS for all REST; `rustls-tls` in Rust |
| Data isolation | Supabase RLS — users only see their own devices and readings |
| Auth tokens | Supabase JWT; verified in Rust for MQTT broker authentication |

### 5.2 Offline Support

| Storage | Technology | Data |
|---|---|---|
| Reading cache | `rusqlite` (Rust) | Last 24 h of readings for offline dashboard |
| Sync queue | `rusqlite` (Rust) | Pending readings/commands to upload when network returns |
| Preferences | `shared_preferences` (Dart) | Theme, crop selection, last device |
| Secrets | `flutter_secure_storage` (Dart) | Auth tokens, MQTT password |

**Offline-first:** Sensor data is always written to local SQLite first, then synced to Supabase when connectivity is available. `connectivity_plus` triggers sync queue flush.

### 5.3 Error Handling

| Error Type | Source | Handling |
|---|---|---|
| `TransportError` | MQTT disconnect, timeout | Mark device offline; stream state change; auto-reconnect with backoff |
| `IrrigationError` | Invalid sensor data, threshold violation | Log fault; alert user; keep pump in safe state (OFF) |
| `WeatherError` | Open-Meteo down, bad response | Use cached forecast; fall back to moisture-only irrigation |
| `FaultError` | Stuck sensor, pump anomaly | Emit `FaultInfo` alert; disable auto-irrigation until resolved |
| `FFI errors` | Bridge exceptions | Caught in Riverpod `AsyncNotifier`; surfaced via `state.hasError` |

### 5.4 Testing Strategy

| Test Type | Layer | Tools | What to Test |
|---|---|---|---|
| Unit | Rust core | `#[tokio::test]` | Irrigation decision logic, ET calculation, threshold math |
| Unit | Dart | `flutter_test` | Providers, formatters, crop profile logic |
| Integration | Rust transport | `tokio::test` + mock MQTT broker | MQTT connect/reconnect, telemetry parsing |
| Widget | Flutter | `flutter_test` | Dashboard renders loading/data/error states correctly |
| E2E | Full stack | `patrol` | Manual pump toggle → verify pump state change end-to-end |

### 5.5 Logging & Observability

| Layer | Tool | Output |
|---|---|---|
| Rust | `tracing` + JSON subscriber | Structured logs: irrigation decisions, faults, MQTT events |
| Dart | `logging` | Console in dev; Sentry breadcrumbs in prod |
| Crashes | `sentry` (both layers) | Stack traces with device context |
| ESP32 | Serial monitor / MQTT debug topic | Firmware-level diagnostics |

---

## 6. Platform & Deployment

### 6.1 Target Platforms

| Platform | Rust Target | Notes |
|---|---|---|
| **Android** (primary) | `aarch64-linux-android` | Most users; MQTT background service via `flutter_background_service` |
| **iOS** | `aarch64-apple-ios` | Background mode limited; use silent push for MQTT reconnect |
| **Windows** | `x86_64-pc-windows-msvc` | Desktop dashboard for farm monitoring stations |
| **macOS** | `aarch64-apple-darwin` | Development and power-user dashboard |
| **Linux** | `x86_64-unknown-linux-gnu` | Raspberry Pi gateway or desktop monitoring |

### 6.2 Development Toolchain

```makefile
# justfile
gen:
    flutter_rust_bridge_codegen generate

build-android:
    cargo ndk -t arm64-v8a -o flutter/android/src/main/jniLibs build --release

test-rust:
    cargo test --workspace

test-flutter:
    flutter test

ci: gen test-rust test-flutter

run:
    flutter run --release
```

### 6.3 CI/CD (GitHub Actions)

```
Push / PR
    │
    ▼
lint (cargo fmt + clippy + flutter analyze)
    │
    ├── rust-test (cargo test --workspace)
    ├── dart-test (flutter test)
    └── build-android (cargo ndk + flutter build apk)
            │
            ▼  (main branch only)
      Deploy → Firebase App Distribution / Play Store
```

---

## 7. Architecture Decision Log

| Decision | Chosen | Rejected | Rationale |
|---|---|---|---|
| Systems language | **Rust** | C++, MicroPython | Memory safety; excellent async; strong FFI for mobile |
| UI framework | **Flutter** | React Native, Kotlin | Single codebase for 5 platforms; rich charting; Supabase SDK |
| FFI bridge | **flutter_rust_bridge** | dart:ffi manual | Type-safe generated bindings; handles async/stream |
| Backend | **Supabase** | Firebase, custom API | Open source; real Postgres; Realtime; official Flutter SDK |
| State mgmt | **Riverpod** | BLoC, Provider | Compile-safe; first-class stream support; no BuildContext dependency |
| Device comms | **MQTT** | HTTP polling, BLE, WebSocket | Standard IoT protocol; QoS guarantees; low overhead; works with ESP32 |
| Weather API | **Open-Meteo** | OpenWeatherMap | Free, no API key, reliable, sufficient for precipitation prediction |
| ET method | **Hargreaves** | Penman-Monteith | Simpler; requires only temp + humidity (available from DHT11); adequate for irrigation scheduling |
| Local DB | **SQLite** | Hive, Isar | Universal; `rusqlite` in Rust + `drift` in Dart; proven reliability |
| Async runtime | **Tokio** | async-std | Industry standard; best ecosystem compatibility |

---

## 8. Glossary

| Term | Definition |
|---|---|
| **SISF** | Smart Irrigation System with Fertigation |
| **ESP32** | Dual-core WiFi+BLE microcontroller used as the field sensor/actuator node |
| **DHT11** | Digital temperature and humidity sensor |
| **YF-S201** | Hall-effect water flow sensor; ~450 pulses per liter |
| **MOSFET** | Metal-Oxide-Semiconductor FET; switches the 12 V pump circuit from 3.3 V ESP32 logic |
| **MQTT** | Message Queuing Telemetry Transport; lightweight pub/sub IoT protocol |
| **QoS** | Quality of Service — MQTT delivery guarantee (0=fire-forget, 1=at-least-once) |
| **ET₀** | Reference evapotranspiration — estimated water need based on climate data |
| **Hargreaves** | Simplified ET estimation equation using temperature range and solar radiation |
| **Kc** | Crop coefficient — multiplier on ET₀ for specific crop water needs |
| **FFI** | Foreign Function Interface — Dart calling compiled Rust |
| **frb** | `flutter_rust_bridge` — code generator for type-safe Rust↔Dart bindings |
| **RLS** | Row Level Security — Postgres per-row access control |
| **Fertigation** | Combined fertilization + irrigation; delivering nutrients through the water system |

---

*This architecture document is specific to the SISF project. All technology choices are tailored to the ESP32-based smart irrigation domain. Review and update Section 7 (Decision Log) before each major milestone.*