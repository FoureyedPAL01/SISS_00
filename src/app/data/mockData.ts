export interface SensorData {
  soil_moisture: number;
  temperature: number;
  humidity: number;
  rain_detected: boolean;
  flow_rate_lpm: number;
  pump_state: 'on' | 'off';
  uptime_s: number;
  timestamp: number;
}

export interface CropProfile {
  id: string;
  name: string;
  emoji: string;
  dry_threshold: number;
  wet_threshold: number;
  irrigation_duration_s: number;
  weather_sensitivity: number;
  crop_coefficient: number;
  is_active: boolean;
}

export interface WeatherDay {
  day: string;
  date: string;
  maxTemp: number;
  minTemp: number;
  rainProb: number;
  condition: 'sunny' | 'cloudy' | 'rainy' | 'stormy' | 'partly_cloudy';
  humidity: number;
}

export interface IrrigationDecision {
  id: number;
  decision: 'irrigate' | 'skip' | 'skip_rain' | 'skip_forecast' | 'fault';
  reason: string;
  duration_s?: number;
  decided_at: Date;
  soil_at_decision: number;
}

export interface WaterUsageDay {
  date: string;
  label: string;
  total_liters: number;
  pump_runtime_s: number;
  efficiency_score: number;
}

export interface AlertRule {
  id: string;
  metric: string;
  operator: 'gt' | 'lt' | 'eq';
  threshold: number;
  enabled: boolean;
  last_triggered?: Date;
}

export interface ActiveAlert {
  id: string;
  type: 'warning' | 'error' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: Date;
  acknowledged: boolean;
}

export interface FertigationData {
  id: string;
  last_fertilized: Date;
  estimated_depletion_days: number;
  notes: string;
  fertilizer_type: string;
  quantity_kg: number;
}

// Current sensor data
export const initialSensorData: SensorData = {
  soil_moisture: 42.5,
  temperature: 28.3,
  humidity: 65.0,
  rain_detected: false,
  flow_rate_lpm: 0,
  pump_state: 'off',
  uptime_s: 86400,
  timestamp: Date.now(),
};

// Historical readings (last 24h)
export function generateHistoricalReadings(hours = 24): Array<SensorData & { label: string }> {
  const data = [];
  const now = Date.now();
  for (let i = hours; i >= 0; i--) {
    const t = now - i * 3600000;
    const hourOfDay = new Date(t).getHours();
    const isMorning = hourOfDay >= 6 && hourOfDay <= 10;
    const isAfternoon = hourOfDay >= 12 && hourOfDay <= 16;
    data.push({
      soil_moisture: 35 + Math.sin(i * 0.3) * 15 + Math.random() * 5,
      temperature: 20 + (isAfternoon ? 10 : isMorning ? 4 : 2) + Math.random() * 3,
      humidity: 55 + Math.cos(i * 0.2) * 15 + Math.random() * 5,
      rain_detected: i === 8 || i === 9,
      flow_rate_lpm: (i % 6 === 0) ? 1.2 + Math.random() * 0.5 : 0,
      pump_state: (i % 6 === 0) ? 'on' : 'off',
      uptime_s: (24 - i) * 3600,
      timestamp: t,
      label: new Date(t).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
    });
  }
  return data;
}

export const cropProfiles: CropProfile[] = [
  { id: '1', name: 'Wheat', emoji: '🌾', dry_threshold: 30, wet_threshold: 70, irrigation_duration_s: 300, weather_sensitivity: 0.6, crop_coefficient: 1.0, is_active: false },
  { id: '2', name: 'Rice', emoji: '🌱', dry_threshold: 60, wet_threshold: 85, irrigation_duration_s: 600, weather_sensitivity: 0.5, crop_coefficient: 1.2, is_active: true },
  { id: '3', name: 'Tomato', emoji: '🍅', dry_threshold: 40, wet_threshold: 75, irrigation_duration_s: 420, weather_sensitivity: 0.7, crop_coefficient: 1.1, is_active: false },
  { id: '4', name: 'Corn', emoji: '🌽', dry_threshold: 35, wet_threshold: 70, irrigation_duration_s: 360, weather_sensitivity: 0.6, crop_coefficient: 0.9, is_active: false },
  { id: '5', name: 'Sugarcane', emoji: '🎋', dry_threshold: 50, wet_threshold: 80, irrigation_duration_s: 480, weather_sensitivity: 0.4, crop_coefficient: 1.3, is_active: false },
  { id: '6', name: 'Cotton', emoji: '☁️', dry_threshold: 38, wet_threshold: 72, irrigation_duration_s: 390, weather_sensitivity: 0.65, crop_coefficient: 0.95, is_active: false },
];

export const weatherForecast: WeatherDay[] = [
  { day: 'Today', date: 'Feb 27', maxTemp: 32, minTemp: 22, rainProb: 10, condition: 'sunny', humidity: 55 },
  { day: 'Fri', date: 'Feb 28', maxTemp: 30, minTemp: 21, rainProb: 25, condition: 'partly_cloudy', humidity: 62 },
  { day: 'Sat', date: 'Mar 1', maxTemp: 27, minTemp: 19, rainProb: 65, condition: 'rainy', humidity: 78 },
  { day: 'Sun', date: 'Mar 2', maxTemp: 24, minTemp: 18, rainProb: 80, condition: 'stormy', humidity: 85 },
  { day: 'Mon', date: 'Mar 3', maxTemp: 26, minTemp: 19, rainProb: 45, condition: 'cloudy', humidity: 70 },
  { day: 'Tue', date: 'Mar 4', maxTemp: 29, minTemp: 21, rainProb: 15, condition: 'partly_cloudy', humidity: 58 },
  { day: 'Wed', date: 'Mar 5', maxTemp: 33, minTemp: 24, rainProb: 5, condition: 'sunny', humidity: 48 },
];

export const decisionHistory: IrrigationDecision[] = [
  { id: 1, decision: 'irrigate', reason: 'Soil 42.5% < threshold 60% (Rice profile)', duration_s: 600, decided_at: new Date(Date.now() - 3600000), soil_at_decision: 42.5 },
  { id: 2, decision: 'skip_forecast', reason: 'Rain predicted within 6h (65% probability)', decided_at: new Date(Date.now() - 7200000), soil_at_decision: 55.2 },
  { id: 3, decision: 'skip', reason: 'Soil 68.1% ≥ threshold 60% — moisture adequate', decided_at: new Date(Date.now() - 10800000), soil_at_decision: 68.1 },
  { id: 4, decision: 'skip_rain', reason: 'Rain sensor active — hardware safety override', decided_at: new Date(Date.now() - 14400000), soil_at_decision: 71.3 },
  { id: 5, decision: 'irrigate', reason: 'Soil 38.7% < threshold 60% (Rice profile)', duration_s: 600, decided_at: new Date(Date.now() - 18000000), soil_at_decision: 38.7 },
  { id: 6, decision: 'skip', reason: 'Soil 62.4% ≥ threshold 60% — moisture adequate', decided_at: new Date(Date.now() - 21600000), soil_at_decision: 62.4 },
  { id: 7, decision: 'fault', reason: 'Pump ON but no moisture change detected > 10 min', decided_at: new Date(Date.now() - 25200000), soil_at_decision: 45.0 },
  { id: 8, decision: 'irrigate', reason: 'Soil 41.2% < threshold 60% — ET demand high', duration_s: 600, decided_at: new Date(Date.now() - 28800000), soil_at_decision: 41.2 },
];

export function generateWaterUsage(days = 30): WaterUsageDay[] {
  const data: WaterUsageDay[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const baseUsage = isWeekend ? 20 : 35;
    data.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      total_liters: Math.max(0, baseUsage + (Math.random() - 0.4) * 20),
      pump_runtime_s: Math.floor(Math.max(0, baseUsage * 12 + Math.random() * 200)),
      efficiency_score: 65 + Math.random() * 30,
    });
  }
  return data;
}

export const alertRules: AlertRule[] = [
  { id: '1', metric: 'soil_moisture', operator: 'lt', threshold: 20, enabled: true, last_triggered: new Date(Date.now() - 86400000 * 2) },
  { id: '2', metric: 'temperature', operator: 'gt', threshold: 40, enabled: true },
  { id: '3', metric: 'humidity', operator: 'lt', threshold: 30, enabled: false },
  { id: '4', metric: 'flow_rate_lpm', operator: 'gt', threshold: 5, enabled: true, last_triggered: new Date(Date.now() - 86400000 * 5) },
  { id: '5', metric: 'soil_moisture', operator: 'gt', threshold: 85, enabled: true },
];

export const activeAlerts: ActiveAlert[] = [
  { id: '1', type: 'warning', title: 'Low Soil Moisture', message: 'Soil moisture dropped to 42.5% — below optimal for Rice (60%)', timestamp: new Date(Date.now() - 900000), acknowledged: false },
  { id: '2', type: 'info', title: 'Irrigation Complete', message: 'Auto-irrigation completed. 12.3L delivered in 10 min 23 sec', timestamp: new Date(Date.now() - 3600000), acknowledged: true },
  { id: '3', type: 'error', title: 'Fault Detected', message: 'Pump ON but no moisture change detected after 10 min — possible blockage', timestamp: new Date(Date.now() - 25200000), acknowledged: true },
  { id: '4', type: 'info', title: 'Weather Forecast Update', message: '80% rain probability on Sunday — auto-irrigation paused for 48h', timestamp: new Date(Date.now() - 7200000), acknowledged: false },
  { id: '5', type: 'warning', title: 'Fertigation Due', message: 'Estimated nutrient depletion in 3 days — schedule fertilization', timestamp: new Date(Date.now() - 43200000), acknowledged: false },
];

export const fertigationData: FertigationData = {
  id: '1',
  last_fertilized: new Date('2026-02-15'),
  estimated_depletion_days: 30,
  notes: 'Applied NPK 10-26-26 compound fertilizer. 200g per plant, broadcast method.',
  fertilizer_type: 'NPK 10-26-26',
  quantity_kg: 25,
};

export const metricLabels: Record<string, string> = {
  soil_moisture: 'Soil Moisture',
  temperature: 'Temperature',
  humidity: 'Humidity',
  flow_rate_lpm: 'Flow Rate',
  pump_runtime_s: 'Pump Runtime',
};

export const operatorLabels: Record<string, string> = {
  gt: 'Greater than (>)',
  lt: 'Less than (<)',
  eq: 'Equal to (=)',
};
