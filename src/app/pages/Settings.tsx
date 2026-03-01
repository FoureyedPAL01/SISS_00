import React from 'react';
import {
  Moon, Sun, Palette, Thermometer, Type, Layout, Zap,
  RefreshCw, MapPin, Wifi, Info, ChevronRight, Monitor,
  Bell, Shield, Download,
} from 'lucide-react';
import { useSettings, ThemeColor, TempUnit, FontSize, LayoutDensity, themeColorConfig } from '../context/SettingsContext';

function SettingSection({ title, icon: Icon, children }: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-accent/30">
        <Icon className="w-4 h-4 text-muted-foreground" />
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
      </div>
      <div className="divide-y divide-border">{children}</div>
    </div>
  );
}

function SettingRow({ label, description, children }: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm text-foreground">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${checked ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${checked ? 'translate-x-5' : 'translate-x-0'}`}
      />
    </button>
  );
}

function SelectChip<T extends string>({ options, value, onChange, colorMap }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  colorMap?: Record<T, string>;
}) {
  return (
    <div className="flex gap-1 flex-wrap justify-end">
      {options.map(opt => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1 rounded-lg text-xs transition-colors ${
            value === opt.value
              ? colorMap
                ? `text-white`
                : 'bg-green-600 text-white'
              : 'bg-accent hover:bg-accent/80 text-foreground'
          }`}
          style={value === opt.value && colorMap ? { backgroundColor: colorMap[opt.value] } : undefined}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export default function Settings() {
  const { settings, updateSettings, toggleDarkMode, themeClasses } = useSettings();

  const themeColorOptions = (Object.keys(themeColorConfig) as ThemeColor[]).map(k => ({
    value: k,
    label: k.charAt(0).toUpperCase() + k.slice(1),
  }));
  const themeColorMap = Object.fromEntries(
    Object.entries(themeColorConfig).map(([k, v]) => [k, v.hex])
  ) as Record<ThemeColor, string>;

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-2xl">
      {/* Appearance */}
      <SettingSection title="Appearance" icon={Palette}>
        <SettingRow label="Dark Mode" description="Switch between light and dark theme">
          <div className="flex items-center gap-2">
            <Sun className="w-4 h-4 text-muted-foreground" />
            <Toggle checked={settings.darkMode} onChange={toggleDarkMode} />
            <Moon className="w-4 h-4 text-muted-foreground" />
          </div>
        </SettingRow>
        <SettingRow label="Theme Color" description="Primary accent color throughout the app">
          <SelectChip
            options={themeColorOptions}
            value={settings.themeColor}
            onChange={(v: ThemeColor) => updateSettings({ themeColor: v })}
            colorMap={themeColorMap}
          />
        </SettingRow>
        <SettingRow label="Font Size" description="Adjust text size">
          <SelectChip
            options={[
              { value: 'small' as FontSize, label: 'Small' },
              { value: 'medium' as FontSize, label: 'Medium' },
              { value: 'large' as FontSize, label: 'Large' },
            ]}
            value={settings.fontSize}
            onChange={(v: FontSize) => updateSettings({ fontSize: v })}
          />
        </SettingRow>
        <SettingRow label="Layout Density" description="Compact reduces padding and spacing">
          <SelectChip
            options={[
              { value: 'compact' as LayoutDensity, label: 'Compact' },
              { value: 'comfortable' as LayoutDensity, label: 'Comfortable' },
            ]}
            value={settings.layoutDensity}
            onChange={(v: LayoutDensity) => updateSettings({ layoutDensity: v })}
          />
        </SettingRow>
        <SettingRow label="Animations" description="Enable transitions and animations">
          <Toggle
            checked={settings.showAnimations}
            onChange={v => updateSettings({ showAnimations: v })}
          />
        </SettingRow>
      </SettingSection>

      {/* Units & Format */}
      <SettingSection title="Units & Format" icon={Thermometer}>
        <SettingRow label="Temperature Unit" description="Display temperatures in Celsius or Fahrenheit">
          <SelectChip
            options={[
              { value: 'celsius' as TempUnit, label: '°C' },
              { value: 'fahrenheit' as TempUnit, label: '°F' },
            ]}
            value={settings.tempUnit}
            onChange={(v: TempUnit) => updateSettings({ tempUnit: v })}
          />
        </SettingRow>
      </SettingSection>

      {/* Data & Refresh */}
      <SettingSection title="Data & Refresh" icon={RefreshCw}>
        <SettingRow label="Auto Refresh" description="Automatically update sensor data">
          <Toggle
            checked={settings.autoRefresh}
            onChange={v => updateSettings({ autoRefresh: v })}
          />
        </SettingRow>
        <SettingRow label="Refresh Interval" description="How often to poll sensor data">
          <SelectChip
            options={[
              { value: '5', label: '5s' },
              { value: '10', label: '10s' },
              { value: '30', label: '30s' },
              { value: '60', label: '1m' },
            ]}
            value={String(settings.refreshInterval)}
            onChange={(v: string) => updateSettings({ refreshInterval: Number(v) })}
          />
        </SettingRow>
      </SettingSection>

      {/* Device Config */}
      <SettingSection title="Device Configuration" icon={Wifi}>
        <SettingRow label="Device Name" description={settings.deviceName}>
          <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
            Edit <ChevronRight className="w-3 h-3" />
          </button>
        </SettingRow>
        <SettingRow label="Device ID" description="ESP32 unique identifier">
          <span className="text-xs font-mono bg-accent px-2 py-1 rounded text-foreground">{settings.deviceId}</span>
        </SettingRow>
        <SettingRow label="MQTT Broker" description={settings.mqttBroker}>
          <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
            Edit <ChevronRight className="w-3 h-3" />
          </button>
        </SettingRow>
        <div className="px-4 py-3 space-y-2">
          <p className="text-sm text-foreground">Location Coordinates</p>
          <p className="text-xs text-muted-foreground">Used for Open-Meteo weather forecasts</p>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div>
              <label className="text-xs text-muted-foreground">Latitude</label>
              <input
                type="number"
                step="0.0001"
                value={settings.locationLat}
                onChange={e => updateSettings({ locationLat: Number(e.target.value) })}
                className="w-full mt-1 text-sm bg-accent rounded-lg px-3 py-2 text-foreground border border-border focus:outline-none focus:ring-1 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Longitude</label>
              <input
                type="number"
                step="0.0001"
                value={settings.locationLng}
                onChange={e => updateSettings({ locationLng: Number(e.target.value) })}
                className="w-full mt-1 text-sm bg-accent rounded-lg px-3 py-2 text-foreground border border-border focus:outline-none focus:ring-1 focus:ring-green-500"
              />
            </div>
          </div>
        </div>
      </SettingSection>

      {/* About */}
      <SettingSection title="About" icon={Info}>
        <SettingRow label="Version" description="SISF Monitor v1.0.0">
          <span className="text-xs text-muted-foreground">Rust Core × React UI</span>
        </SettingRow>
        <SettingRow label="Architecture" description="ESP32 → MQTT → Rust → Flutter/React">
          <span className="text-xs text-muted-foreground">v1.0</span>
        </SettingRow>
        <SettingRow label="Weather API" description="Open-Meteo (no key required)">
          <span className="text-xs text-green-600 dark:text-green-400">Connected</span>
        </SettingRow>
        <SettingRow label="Supabase" description="Cloud database & realtime">
          <span className="text-xs text-amber-600 dark:text-amber-400">Not configured</span>
        </SettingRow>
      </SettingSection>

      {/* Reset */}
      <div className="bg-card border border-red-200 dark:border-red-900/50 rounded-xl p-4">
        <h3 className="text-sm font-medium text-foreground mb-1 flex items-center gap-2">
          <Shield className="w-4 h-4 text-red-500" /> Danger Zone
        </h3>
        <p className="text-xs text-muted-foreground mb-3">These actions are irreversible</p>
        <button
          onClick={() => {
            localStorage.removeItem('sisf-settings');
            window.location.reload();
          }}
          className="w-full py-2 rounded-lg text-sm bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/50 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 transition-colors"
        >
          Reset All Settings to Defaults
        </button>
      </div>
    </div>
  );
}
