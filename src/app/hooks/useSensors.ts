import { useState, useEffect } from 'react';

export interface SensorData {
  soilMoisture: number;
  temperature: number;
  humidity: number;
  rainDetected: boolean;
  flowRate: number;
  pumpState: 'on' | 'off';
  timestamp: number;
}

export function useSensors() {
  const [data, setData] = useState<SensorData>({
    soilMoisture: 42.5,
    temperature: 28.3,
    humidity: 65.0,
    rainDetected: false,
    flowRate: 1.2,
    pumpState: 'off',
    timestamp: Date.now(),
  });

  useEffect(() => {
    // Simulate real-time updates
    const interval = setInterval(() => {
      setData(prev => ({
        soilMoisture: +(prev.soilMoisture + (Math.random() - 0.5)).toFixed(1),
        temperature: +(prev.temperature + (Math.random() - 0.5) * 0.2).toFixed(1),
        humidity: +(prev.humidity + (Math.random() - 0.5)).toFixed(1),
        rainDetected: Math.random() > 0.95 ? !prev.rainDetected : prev.rainDetected, // Rare toggle
        flowRate: prev.pumpState === 'on' ? +(1.2 + (Math.random() - 0.5) * 0.1).toFixed(1) : 0,
        pumpState: prev.pumpState,
        timestamp: Date.now(),
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const togglePump = () => {
    setData(prev => ({
      ...prev,
      pumpState: prev.pumpState === 'on' ? 'off' : 'on',
    }));
  };

  return { data, togglePump };
}
