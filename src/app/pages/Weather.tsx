import React from 'react';
import { Sun, Cloud, CloudRain, CloudLightning, CloudSun, Droplets, Thermometer, MapPin, Clock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useSettings } from '../context/SettingsContext';
import { weatherForecast, WeatherDay } from '../data/mockData';

const conditionConfig = {
  sunny: { icon: Sun, label: 'Sunny', color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-950/20' },
  partly_cloudy: { icon: CloudSun, label: 'Partly Cloudy', color: 'text-orange-400', bg: 'bg-orange-50 dark:bg-orange-950/20' },
  cloudy: { icon: Cloud, label: 'Cloudy', color: 'text-gray-500', bg: 'bg-gray-50 dark:bg-gray-800/50' },
  rainy: { icon: CloudRain, label: 'Rainy', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-950/20' },
  stormy: { icon: CloudLightning, label: 'Stormy', color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-950/20' },
};

function getRainBarColor(prob: number) {
  if (prob >= 70) return '#3b82f6';
  if (prob >= 40) return '#60a5fa';
  return '#93c5fd';
}

export default function Weather() {
  const { settings, formatTemp } = useSettings();

  const today = weatherForecast[0];
  const highRainDays = weatherForecast.filter(d => d.rainProb >= 60);
  const nextRainDay = highRainDays[0];

  const chartData = weatherForecast.map(d => ({
    day: d.day,
    rain: d.rainProb,
  }));

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      {/* Location & Current */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <MapPin className="w-3 h-3" />
              <span>{settings.locationLat.toFixed(4)}°N, {settings.locationLng.toFixed(4)}°E</span>
            </div>
            <div className="flex items-center gap-3 mt-2">
              {(() => {
                const c = conditionConfig[today.condition];
                const Icon = c.icon;
                return (
                  <>
                    <Icon className={`w-10 h-10 ${c.color}`} />
                    <div>
                      <p className="text-3xl font-semibold text-foreground">{formatTemp(today.maxTemp)}</p>
                      <p className="text-sm text-muted-foreground">{c.label} · Feels like {formatTemp(today.maxTemp - 2)}</p>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Droplets className="w-3.5 h-3.5 text-blue-500" />
              <span>Humidity {today.humidity}%</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Thermometer className="w-3.5 h-3.5 text-amber-500" />
              <span>Low {formatTemp(today.minTemp)}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <CloudRain className="w-3.5 h-3.5 text-blue-400" />
              <span>Rain prob. {today.rainProb}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Irrigation Impact */}
      {nextRainDay && (
        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-4 flex items-start gap-3">
          <CloudRain className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-blue-800 dark:text-blue-300">Rain Forecast Alert</p>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
              {nextRainDay.day} ({nextRainDay.date}) — {nextRainDay.rainProb}% rain probability.
              Auto-irrigation will be suspended 6 hours before predicted rainfall.
            </p>
          </div>
        </div>
      )}

      {/* 7-day forecast cards */}
      <div>
        <h3 className="text-sm font-medium text-foreground mb-3">7-Day Forecast</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {weatherForecast.map((day: WeatherDay) => {
            const c = conditionConfig[day.condition];
            const Icon = c.icon;
            const isToday = day.day === 'Today';
            return (
              <div
                key={day.day}
                className={`rounded-xl border p-3 flex flex-col items-center gap-2 ${
                  isToday ? 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/30' : 'bg-card border-border'
                }`}
              >
                <p className={`text-xs font-medium ${isToday ? 'text-blue-600 dark:text-blue-400' : 'text-muted-foreground'}`}>
                  {day.day}
                </p>
                <p className="text-xs text-muted-foreground">{day.date}</p>
                <Icon className={`w-7 h-7 ${c.color}`} />
                <div className="text-center">
                  <p className="text-sm font-semibold text-foreground">{formatTemp(day.maxTemp)}</p>
                  <p className="text-xs text-muted-foreground">{formatTemp(day.minTemp)}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Droplets className="w-3 h-3 text-blue-500" />
                  <span className={`text-xs font-medium ${day.rainProb >= 60 ? 'text-blue-600 dark:text-blue-400' : 'text-muted-foreground'}`}>
                    {day.rainProb}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Rain probability chart */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
          <CloudRain className="w-4 h-4 text-blue-500" /> Rain Probability (7-day)
        </h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" />
            <XAxis dataKey="day" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} tickFormatter={v => `${v}%`} />
            <Tooltip
              formatter={(val) => [`${val}%`, 'Rain Probability']}
              contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 12 }}
            />
            <Bar dataKey="rain" radius={[4, 4, 0, 0]} name="Rain %">
              {chartData.map((entry, i) => (
                <Cell key={i} fill={getRainBarColor(entry.rain)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-300 inline-block" /> &lt; 40% Low</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-400 inline-block" /> 40–69% Moderate</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-500 inline-block" /> ≥ 70% High</span>
        </div>
      </div>

      {/* Data source */}
      <p className="text-xs text-muted-foreground text-center">
        Weather data via Open-Meteo API · Cached 1h · Last updated {new Date().toLocaleTimeString()}
      </p>
    </div>
  );
}
