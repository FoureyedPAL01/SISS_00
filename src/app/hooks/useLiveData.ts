import { useState, useEffect, useRef } from 'react';
import { SensorData, initialSensorData } from '../data/mockData';
import { useSettings } from '../context/SettingsContext';

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

export function useLiveData() {
  const { settings } = useSettings();
  const [data, setData] = useState<SensorData>(initialSensorData);
  const [isOnline, setIsOnline] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!settings.autoRefresh) return;
    const ms = settings.refreshInterval * 1000;

    intervalRef.current = setInterval(() => {
      setData(prev => {
        const newSoil = clamp(prev.soil_moisture + (Math.random() - 0.52) * 2, 10, 95);
        const newTemp = clamp(prev.temperature + (Math.random() - 0.5) * 0.5, 15, 45);
        const newHumidity = clamp(prev.humidity + (Math.random() - 0.5) * 1.5, 20, 98);
        const pumpOn = newSoil < 38 && !prev.rain_detected;
        return {
          ...prev,
          soil_moisture: Math.round(newSoil * 10) / 10,
          temperature: Math.round(newTemp * 10) / 10,
          humidity: Math.round(newHumidity * 10) / 10,
          flow_rate_lpm: pumpOn ? Math.round((1.1 + Math.random() * 0.4) * 10) / 10 : 0,
          pump_state: pumpOn ? 'on' : 'off',
          uptime_s: prev.uptime_s + settings.refreshInterval,
          timestamp: Date.now(),
        };
      });
      setLastUpdated(new Date());
    }, ms);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [settings.autoRefresh, settings.refreshInterval]);

  const togglePump = (force?: 'on' | 'off') => {
    setData(prev => {
      const newState = force ?? (prev.pump_state === 'on' ? 'off' : 'on');
      return {
        ...prev,
        pump_state: newState,
        flow_rate_lpm: newState === 'on' ? 1.2 : 0,
      };
    });
  };

  return { data, isOnline, lastUpdated, togglePump, setData };
}
