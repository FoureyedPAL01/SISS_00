import React from 'react';
import {
  Thermometer, Droplets, Wind, Zap, Activity,
  TrendingUp, TrendingDown, RefreshCw, CloudRain,
  CheckCircle, AlertTriangle, XCircle, Info,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { useSettings } from '../context/SettingsContext';
import { SensorGauge } from '../components/SensorGauge';
import { useLiveDataContext } from '../context/LiveDataContext';
import { generateHistoricalReadings } from '../data/mockData';

const historical = generateHistoricalReadings(24);

function StatCard({ icon: Icon, label, value, unit, color, trend }: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  unit?: string;
  color: string;
  trend?: 'up' | 'down' | 'stable';
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-4 flex items-start gap-3">
      <div className={`w-10 h-10 rounded-lg ${color} bg-opacity-10 flex items-center justify-center flex-shrink-0`}>
        <Icon className={`w-5 h-5`} style={{ color: 'currentColor' }} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <div className="flex items-baseline gap-1 mt-0.5">
          <span className="text-xl font-semibold text-foreground">{value}</span>
          {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
        </div>
      </div>
      {trend && (
        <div className={`mt-1 ${trend === 'up' ? 'text-green-500' : trend === 'down' ? 'text-red-400' : 'text-gray-400'}`}>
          {trend === 'up' ? <TrendingUp className="w-4 h-4" /> : trend === 'down' ? <TrendingDown className="w-4 h-4" /> : null}
        </div>
      )}
    </div>
  );
}

function DecisionBadge({ decision }: { decision: string }) {
  const map: Record<string, { color: string; label: string; icon: React.ElementType }> = {
    irrigate: { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300', label: 'Irrigating', icon: Droplets },
    skip: { color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300', label: 'Moisture OK', icon: CheckCircle },
    skip_rain: { color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300', label: 'Rain Detected', icon: CloudRain },
    skip_forecast: { color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300', label: 'Rain Forecast', icon: CloudRain },
    fault: { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300', label: 'Fault', icon: XCircle },
  };
  const cfg = map[decision] || map.skip;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${cfg.color}`}>
      <Icon className="w-3.5 h-3.5" />
      {cfg.label}
    </span>
  );
}

export default function Dashboard() {
  const { settings, themeClasses, formatTemp } = useSettings();
  const { data, lastUpdated } = useLiveDataContext();

  const irrigationDecision = data.soil_moisture < 38 ? 'irrigate'
    : data.rain_detected ? 'skip_rain'
    : data.soil_moisture > 70 ? 'skip'
    : 'skip';

  const uptime = `${Math.floor(data.uptime_s / 3600)}h ${Math.floor((data.uptime_s % 3600) / 60)}m`;

  const chartData = historical.slice(-12).map(h => ({
    label: h.label,
    moisture: Math.round(h.soil_moisture * 10) / 10,
    temp: Math.round(h.temperature * 10) / 10,
    humidity: Math.round(h.humidity * 10) / 10,
  }));
  // Update last point with live data
  if (chartData.length > 0) {
    chartData[chartData.length - 1] = {
      ...chartData[chartData.length - 1],
      moisture: data.soil_moisture,
      temp: data.temperature,
      humidity: data.humidity,
    };
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            Updated {lastUpdated.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DecisionBadge decision={irrigationDecision} />
          {data.rain_detected && (
            <span className="inline-flex items-center gap-1 text-xs bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 px-2 py-1 rounded-full">
              <CloudRain className="w-3 h-3" /> Rain
            </span>
          )}
        </div>
      </div>

      {/* Gauges */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm text-muted-foreground mb-4 flex items-center gap-2">
          <Activity className="w-4 h-4" /> Live Sensor Readings
        </h3>
        <div className="flex flex-wrap justify-around gap-4">
          <SensorGauge
            value={data.soil_moisture}
            label="Soil Moisture"
            unit="%"
            color={themeClasses.gauge}
            warnThreshold={35}
            critThreshold={20}
            critDirection="below"
            size={settings.layoutDensity === 'compact' ? 130 : 155}
          />
          <SensorGauge
            value={data.temperature}
            min={0}
            max={50}
            label="Temperature"
            unit={settings.tempUnit === 'fahrenheit' ? '°F' : '°C'}
            color="#f59e0b"
            warnThreshold={38}
            critThreshold={42}
            critDirection="above"
            size={settings.layoutDensity === 'compact' ? 130 : 155}
          />
          <SensorGauge
            value={data.humidity}
            label="Humidity"
            unit="%"
            color="#3b82f6"
            warnThreshold={25}
            critThreshold={15}
            critDirection="below"
            size={settings.layoutDensity === 'compact' ? 130 : 155}
          />
          <SensorGauge
            value={data.flow_rate_lpm}
            min={0}
            max={5}
            label="Flow Rate"
            unit="L/min"
            color="#8b5cf6"
            size={settings.layoutDensity === 'compact' ? 130 : 155}
          />
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          icon={Droplets}
          label="Soil Moisture"
          value={data.soil_moisture}
          unit="%"
          color="text-blue-500"
          trend={data.soil_moisture < 40 ? 'down' : 'up'}
        />
        <StatCard
          icon={Thermometer}
          label="Temperature"
          value={settings.tempUnit === 'fahrenheit'
            ? Math.round((data.temperature * 9) / 5 + 32)
            : data.temperature}
          unit={settings.tempUnit === 'fahrenheit' ? '°F' : '°C'}
          color="text-amber-500"
          trend="stable"
        />
        <StatCard
          icon={Wind}
          label="Humidity"
          value={data.humidity}
          unit="%"
          color="text-sky-500"
          trend="stable"
        />
        <StatCard
          icon={Zap}
          label="Pump"
          value={data.pump_state === 'on' ? 'Running' : 'Idle'}
          color={data.pump_state === 'on' ? 'text-green-500' : 'text-gray-400'}
        />
      </div>

      {/* Chart */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="mb-4 text-sm text-muted-foreground flex items-center gap-2">
          <TrendingUp className="w-4 h-4" /> Last 12 Hours — Sensor Trends
        </h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={2} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip
              contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 12 }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line type="monotone" dataKey="moisture" stroke={themeClasses.gauge} strokeWidth={2} dot={false} name="Moisture %" />
            <Line type="monotone" dataKey="temp" stroke="#f59e0b" strokeWidth={2} dot={false} name="Temp °C" />
            <Line type="monotone" dataKey="humidity" stroke="#3b82f6" strokeWidth={2} dot={false} name="Humidity %" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Device info */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
        {[
          { label: 'Device ID', value: settings.deviceId },
          { label: 'Uptime', value: uptime },
          { label: 'Active Crop', value: 'Rice 🌱' },
          { label: 'Flow Rate', value: `${data.flow_rate_lpm} L/min` },
        ].map(({ label, value }) => (
          <div key={label} className="bg-card border border-border rounded-lg p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-0.5 text-foreground font-medium text-sm">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}