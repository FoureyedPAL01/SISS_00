import React, { useState } from 'react';
import {
  Droplets, CheckCircle, CloudRain, AlertTriangle, XCircle,
  Clock, ChevronRight, Info, Sliders,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useLiveDataContext } from '../context/LiveDataContext';
import { decisionHistory, cropProfiles, IrrigationDecision } from '../data/mockData';

const decisionConfig: Record<string, {
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
  icon: React.ElementType;
  desc: string;
}> = {
  irrigate: {
    label: 'IRRIGATING',
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-50 dark:bg-blue-950/30',
    borderColor: 'border-blue-200 dark:border-blue-800',
    icon: Droplets,
    desc: 'Pump is running — soil moisture below threshold',
  },
  skip: {
    label: 'SKIP — ADEQUATE',
    color: 'text-green-600 dark:text-green-400',
    bgColor: 'bg-green-50 dark:bg-green-950/30',
    borderColor: 'border-green-200 dark:border-green-800',
    icon: CheckCircle,
    desc: 'Soil moisture is sufficient — no irrigation needed',
  },
  skip_rain: {
    label: 'SKIP — RAIN ACTIVE',
    color: 'text-indigo-600 dark:text-indigo-400',
    bgColor: 'bg-indigo-50 dark:bg-indigo-950/30',
    borderColor: 'border-indigo-200 dark:border-indigo-800',
    icon: CloudRain,
    desc: 'Rain sensor detected rainfall — safety override engaged',
  },
  skip_forecast: {
    label: 'SKIP — RAIN FORECAST',
    color: 'text-sky-600 dark:text-sky-400',
    bgColor: 'bg-sky-50 dark:bg-sky-950/30',
    borderColor: 'border-sky-200 dark:border-sky-800',
    icon: CloudRain,
    desc: 'Rain predicted within 6 hours — irrigation postponed',
  },
  fault: {
    label: 'FAULT DETECTED',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50 dark:bg-red-950/30',
    borderColor: 'border-red-200 dark:border-red-800',
    icon: XCircle,
    desc: 'System fault — auto-irrigation disabled until resolved',
  },
};

function timeAgo(date: Date) {
  const sec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

export default function Irrigation() {
  const { themeClasses } = useSettings();
  const { data } = useLiveDataContext();
  const [showThresholdEditor, setShowThresholdEditor] = useState(false);

  const activeProfile = cropProfiles.find(c => c.is_active) || cropProfiles[1];

  const currentDecision = data.rain_detected ? 'skip_rain'
    : data.soil_moisture < activeProfile.dry_threshold ? 'irrigate'
    : 'skip';

  const cfg = decisionConfig[currentDecision];
  const Icon = cfg.icon;

  const etValue = (0.0023 * (data.temperature + 17.8) * Math.pow(Math.abs(data.temperature - 15), 0.5) * 15.5).toFixed(2);

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      {/* Current Decision */}
      <div className={`rounded-xl border-2 ${cfg.borderColor} ${cfg.bgColor} p-5`}>
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-full ${cfg.bgColor} border-2 ${cfg.borderColor} flex items-center justify-center flex-shrink-0`}>
            <Icon className={`w-6 h-6 ${cfg.color}`} />
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold tracking-widest ${cfg.color} uppercase`}>Current Decision</p>
            <h2 className={`mt-0.5 ${cfg.color}`}>{cfg.label}</h2>
            <p className="text-sm text-muted-foreground mt-1">{cfg.desc}</p>
            {currentDecision === 'irrigate' && (
              <p className="mt-2 text-sm text-muted-foreground">
                Duration: <span className="font-medium text-foreground">{activeProfile.irrigation_duration_s}s ({Math.floor(activeProfile.irrigation_duration_s / 60)}min)</span>
                {' · '}Soil: <span className="font-medium text-foreground">{data.soil_moisture}%</span>
                {' · '}Threshold: <span className="font-medium text-foreground">{activeProfile.dry_threshold}%</span>
              </p>
            )}
          </div>
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" /> now
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Soil Moisture', value: `${data.soil_moisture}%`, sub: `Threshold: ${activeProfile.dry_threshold}%` },
          { label: 'ET₀ Demand', value: `${etValue} mm`, sub: 'Hargreaves method' },
          { label: 'Active Profile', value: activeProfile.name, sub: `Kc = ${activeProfile.crop_coefficient}` },
          { label: 'Last Irrigation', value: '1h ago', sub: `${Math.round(activeProfile.irrigation_duration_s / 60)}min · 12.3L` },
        ].map(({ label, value, sub }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-base font-semibold text-foreground mt-0.5">{value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Threshold Editor */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <button
          className="w-full flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
          onClick={() => setShowThresholdEditor(!showThresholdEditor)}
        >
          <div className="flex items-center gap-2">
            <Sliders className={`w-4 h-4 ${themeClasses.primaryText}`} />
            <span className="text-sm font-medium text-foreground">Threshold Editor — {activeProfile.name} {activeProfile.emoji}</span>
          </div>
          <ChevronRight className={`w-4 h-4 text-muted-foreground transition-transform ${showThresholdEditor ? 'rotate-90' : ''}`} />
        </button>
        {showThresholdEditor && (
          <div className="px-4 pb-4 space-y-4 border-t border-border">
            {[
              { label: 'Dry Threshold (irrigate below)', value: activeProfile.dry_threshold, min: 10, max: 80, color: '#ef4444' },
              { label: 'Wet Threshold (stop above)', value: activeProfile.wet_threshold, min: 40, max: 95, color: '#3b82f6' },
            ].map(({ label, value, min, max, color }) => (
              <div key={label} className="space-y-2 pt-4">
                <div className="flex justify-between items-center">
                  <label className="text-sm text-foreground">{label}</label>
                  <span className="text-sm font-semibold" style={{ color }}>{value}%</span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  defaultValue={value}
                  className="w-full accent-current"
                  style={{ accentColor: color }}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{min}%</span><span>{max}%</span>
                </div>
              </div>
            ))}
            <button className={`w-full mt-2 py-2 rounded-lg text-sm text-white ${themeClasses.primary} ${themeClasses.primaryHover} transition-colors`}>
              Save Thresholds
            </button>
          </div>
        )}
      </div>

      {/* Decision History */}
      <div className="bg-card border border-border rounded-xl">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" /> Decision History
          </h3>
          <span className="text-xs text-muted-foreground">{decisionHistory.length} recent</span>
        </div>
        <div className="divide-y divide-border">
          {decisionHistory.map((d: IrrigationDecision) => {
            const c = decisionConfig[d.decision];
            const DIcon = c.icon;
            return (
              <div key={d.id} className="flex items-start gap-3 p-4 hover:bg-accent/30 transition-colors">
                <DIcon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${c.color}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`text-xs font-semibold ${c.color}`}>{c.label}</span>
                    <span className="text-xs text-muted-foreground flex-shrink-0">{timeAgo(d.decided_at)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{d.reason}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span>Soil: {d.soil_at_decision}%</span>
                    {d.duration_s && <span>· {d.duration_s}s duration</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}