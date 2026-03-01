import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { SensorData, initialSensorData } from '../data/mockData';
import { useSettings } from './SettingsContext';

interface LiveDataContextType {
  data: SensorData;
  isOnline: boolean;
  lastUpdated: Date;
  togglePump: (force?: 'on' | 'off') => void;
}

const LiveDataContext = createContext<LiveDataContextType | null>(null);

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

export function LiveDataProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useSettings();
  const [data, setData] = useState<SensorData>(initialSensorData);
  const [isOnline] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!settings.autoRefresh) return;
    const ms = settings.refreshInterval * 1000;

    intervalRef.current = setInterval(() => {
      setData(prev => {
        const newSoil = clamp(prev.soil_moisture + (Math.random() - 0.52) * 2.5, 10, 95);
        const newTemp = clamp(prev.temperature + (Math.random() - 0.5) * 0.4, 15, 45);
        const newHumidity = clamp(prev.humidity + (Math.random() - 0.5) * 1.2, 20, 98);
        const pumpOn = prev.pump_state === 'on' || (newSoil < 38 && !prev.rain_detected);
        return {
          ...prev,
          soil_moisture: Math.round(newSoil * 10) / 10,
          temperature: Math.round(newTemp * 10) / 10,
          humidity: Math.round(newHumidity * 10) / 10,
          flow_rate_lpm: prev.pump_state === 'on' ? Math.round((1.1 + Math.random() * 0.4) * 10) / 10 : 0,
          uptime_s: prev.uptime_s + settings.refreshInterval,
          timestamp: Date.now(),
        };
      });
      setLastUpdated(new Date());
    }, ms);

    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [settings.autoRefresh, settings.refreshInterval]);

  const togglePump = useCallback((force?: 'on' | 'off') => {
    setData(prev => {
      const newState = force ?? (prev.pump_state === 'on' ? 'off' : 'on');
      return {
        ...prev,
        pump_state: newState,
        flow_rate_lpm: newState === 'on' ? 1.2 : 0,
      };
    });
  }, []);

  return (
    <LiveDataContext.Provider value={{ data, isOnline, lastUpdated, togglePump }}>
      {children}
    </LiveDataContext.Provider>
  );
}

export function useLiveDataContext() {
  const ctx = useContext(LiveDataContext);
  if (!ctx) throw new Error('useLiveDataContext must be used within LiveDataProvider');
  return ctx;
}
