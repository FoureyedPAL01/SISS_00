import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type ThemeColor = 'green' | 'blue' | 'amber' | 'teal';
export type TempUnit = 'celsius' | 'fahrenheit';
export type FontSize = 'small' | 'medium' | 'large';
export type LayoutDensity = 'compact' | 'comfortable';

export interface Settings {
  darkMode: boolean;
  themeColor: ThemeColor;
  tempUnit: TempUnit;
  fontSize: FontSize;
  layoutDensity: LayoutDensity;
  showAnimations: boolean;
  autoRefresh: boolean;
  refreshInterval: number; // seconds
  deviceId: string;
  mqttBroker: string;
  locationLat: number;
  locationLng: number;
  deviceName: string;
}

export const themeColorConfig: Record<ThemeColor, {
  primary: string;
  primaryHover: string;
  primaryText: string;
  primaryLight: string;
  primaryDark: string;
  primaryBorder: string;
  badge: string;
  gauge: string;
  hex: string;
}> = {
  green: {
    primary: 'bg-green-600',
    primaryHover: 'hover:bg-green-700',
    primaryText: 'text-green-600',
    primaryLight: 'bg-green-50 dark:bg-green-950/30',
    primaryDark: 'bg-green-700',
    primaryBorder: 'border-green-600',
    badge: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
    gauge: '#16a34a',
    hex: '#16a34a',
  },
  blue: {
    primary: 'bg-blue-600',
    primaryHover: 'hover:bg-blue-700',
    primaryText: 'text-blue-600',
    primaryLight: 'bg-blue-50 dark:bg-blue-950/30',
    primaryDark: 'bg-blue-700',
    primaryBorder: 'border-blue-600',
    badge: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
    gauge: '#2563eb',
    hex: '#2563eb',
  },
  amber: {
    primary: 'bg-amber-600',
    primaryHover: 'hover:bg-amber-700',
    primaryText: 'text-amber-600',
    primaryLight: 'bg-amber-50 dark:bg-amber-950/30',
    primaryDark: 'bg-amber-700',
    primaryBorder: 'border-amber-600',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    gauge: '#d97706',
    hex: '#d97706',
  },
  teal: {
    primary: 'bg-teal-600',
    primaryHover: 'hover:bg-teal-700',
    primaryText: 'text-teal-600',
    primaryLight: 'bg-teal-50 dark:bg-teal-950/30',
    primaryDark: 'bg-teal-700',
    primaryBorder: 'border-teal-600',
    badge: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
    gauge: '#0d9488',
    hex: '#0d9488',
  },
};

const defaultSettings: Settings = {
  darkMode: false,
  themeColor: 'green',
  tempUnit: 'celsius',
  fontSize: 'medium',
  layoutDensity: 'comfortable',
  showAnimations: true,
  autoRefresh: true,
  refreshInterval: 10,
  deviceId: 'esp32-001',
  mqttBroker: 'mqtt://broker.hivemq.com:1883',
  locationLat: 28.6139,
  locationLng: 77.2090,
  deviceName: 'Field Station Alpha',
};

interface SettingsContextType {
  settings: Settings;
  updateSettings: (updates: Partial<Settings>) => void;
  toggleDarkMode: () => void;
  convertTemp: (celsius: number) => number;
  formatTemp: (celsius: number) => string;
  themeClasses: typeof themeColorConfig[ThemeColor];
}

const SettingsContext = createContext<SettingsContextType | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const stored = localStorage.getItem('sisf-settings');
      return stored ? { ...defaultSettings, ...JSON.parse(stored) } : defaultSettings;
    } catch {
      return defaultSettings;
    }
  });

  useEffect(() => {
    localStorage.setItem('sisf-settings', JSON.stringify(settings));
    const html = document.documentElement;
    if (settings.darkMode) {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    const fontSizeMap: Record<FontSize, string> = {
      small: '14px',
      medium: '16px',
      large: '18px',
    };
    html.style.setProperty('--font-size', fontSizeMap[settings.fontSize]);
  }, [settings]);

  const updateSettings = useCallback((updates: Partial<Settings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  }, []);

  const toggleDarkMode = useCallback(() => {
    setSettings(prev => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const convertTemp = useCallback((celsius: number) => {
    return settings.tempUnit === 'fahrenheit' ? Math.round((celsius * 9) / 5 + 32) : celsius;
  }, [settings.tempUnit]);

  const formatTemp = useCallback((celsius: number) => {
    const val = convertTemp(celsius);
    return `${val}°${settings.tempUnit === 'fahrenheit' ? 'F' : 'C'}`;
  }, [convertTemp, settings.tempUnit]);

  const themeClasses = themeColorConfig[settings.themeColor];

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, toggleDarkMode, convertTemp, formatTemp, themeClasses }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
