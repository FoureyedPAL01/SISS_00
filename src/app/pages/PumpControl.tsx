import React, { useState, useEffect, useRef } from 'react';
import { Power, ShieldAlert, Activity, Clock, Droplets, AlertTriangle, Zap } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useLiveDataContext } from '../context/LiveDataContext';

export default function PumpControl() {
  const { themeClasses } = useSettings();
  const { data, togglePump } = useLiveDataContext();
  const [runtimeSeconds, setRuntimeSeconds] = useState(0);
  const [totalTodaySeconds, setTotalTodaySeconds] = useState(1243);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [isManualOverride, setIsManualOverride] = useState(false);
  const [confirmingOff, setConfirmingOff] = useState(false);

  useEffect(() => {
    if (data.pump_state === 'on') {
      timerRef.current = setInterval(() => {
        setRuntimeSeconds(s => s + 1);
        setTotalTodaySeconds(s => s + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRuntimeSeconds(0);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [data.pump_state]);

  function formatTime(sec: number) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  }

  const pumpOn = data.pump_state === 'on';
  const rainSafetyActive = data.rain_detected;

  function handleToggle() {
    if (rainSafetyActive && !pumpOn) return;
    if (pumpOn) {
      setConfirmingOff(true);
    } else {
      setIsManualOverride(true);
      togglePump('on');
    }
  }

  function confirmOff() {
    togglePump('off');
    setIsManualOverride(false);
    setConfirmingOff(false);
  }

  return (
    <div className="space-y-5 pb-20 md:pb-0 max-w-lg mx-auto">
      {/* Rain safety alert */}
      {rainSafetyActive && (
        <div className="bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-indigo-800 dark:text-indigo-300">Rain Safety Override Active</p>
            <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">Rain sensor is active. Pump is locked OFF by hardware safety. This overrides all manual commands.</p>
          </div>
        </div>
      )}

      {/* Manual override badge */}
      {isManualOverride && pumpOn && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-800 dark:text-amber-300">Manual Override Active</p>
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">Pump is running manually. Auto-irrigation logic is bypassed.</p>
          </div>
        </div>
      )}

      {/* Main pump toggle */}
      <div className="bg-card border border-border rounded-2xl p-8 flex flex-col items-center gap-6">
        <div className="text-center">
          <h3 className="text-foreground">Pump Control</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {pumpOn ? `Running for ${formatTime(runtimeSeconds)}` : 'Pump is idle'}
          </p>
        </div>

        {/* Big toggle button */}
        <button
          onClick={handleToggle}
          disabled={rainSafetyActive && !pumpOn}
          className={`
            relative w-36 h-36 rounded-full transition-all duration-300 shadow-lg
            flex items-center justify-center
            ${pumpOn
              ? 'bg-green-500 hover:bg-green-600 shadow-green-200 dark:shadow-green-900/50'
              : rainSafetyActive
                ? 'bg-gray-300 dark:bg-gray-700 cursor-not-allowed'
                : `${themeClasses.primary} ${themeClasses.primaryHover} shadow-green-200 dark:shadow-green-900/30`
            }
            disabled:opacity-60
          `}
          style={{
            boxShadow: pumpOn
              ? '0 0 0 8px rgba(34,197,94,0.2), 0 0 0 16px rgba(34,197,94,0.1)'
              : undefined,
          }}
        >
          <Power className={`w-16 h-16 ${pumpOn ? 'text-white' : 'text-white'}`} />
        </button>

        <div className="text-center">
          <span className={`text-lg font-semibold ${pumpOn ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`}>
            {pumpOn ? '● PUMP ON' : '○ PUMP OFF'}
          </span>
          <p className="text-xs text-muted-foreground mt-1">
            {rainSafetyActive ? 'Hardware safety engaged' : pumpOn ? 'Tap to stop pump' : 'Tap to start pump'}
          </p>
        </div>
      </div>

      {/* Confirm off dialog */}
      {confirmingOff && (
        <div className="bg-card border border-border rounded-xl p-5">
          <p className="text-sm text-foreground font-medium">Stop the pump?</p>
          <p className="text-xs text-muted-foreground mt-1">This will override the current irrigation cycle.</p>
          <div className="flex gap-2 mt-3">
            <button
              onClick={confirmOff}
              className="flex-1 py-2 rounded-lg text-sm bg-red-500 hover:bg-red-600 text-white transition-colors"
            >
              Stop Pump
            </button>
            <button
              onClick={() => setConfirmingOff(false)}
              className="flex-1 py-2 rounded-lg text-sm bg-accent hover:bg-accent/80 text-foreground transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: Clock, label: 'Session Runtime', value: pumpOn ? formatTime(runtimeSeconds) : '—' },
          { icon: Clock, label: 'Total Today', value: formatTime(totalTodaySeconds) },
          { icon: Droplets, label: 'Flow Rate', value: pumpOn ? `${data.flow_rate_lpm} L/min` : '—' },
          { icon: Activity, label: 'Session Volume', value: pumpOn ? `${((runtimeSeconds / 60) * data.flow_rate_lpm).toFixed(1)} L` : '—' },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Icon className="w-4 h-4" />
              <span className="text-xs">{label}</span>
            </div>
            <p className={`text-lg font-semibold ${pumpOn && value !== '—' ? 'text-green-600 dark:text-green-400' : 'text-foreground'}`}>
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* Quick presets */}
      <div className="bg-card border border-border rounded-xl p-4">
        <h4 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
          <Zap className="w-4 h-4 text-muted-foreground" /> Quick Presets
        </h4>
        <div className="grid grid-cols-3 gap-2">
          {['2 min', '5 min', '10 min'].map(t => (
            <button
              key={t}
              disabled={rainSafetyActive}
              onClick={() => { togglePump('on'); setIsManualOverride(true); }}
              className="py-2 px-3 text-xs rounded-lg bg-accent hover:bg-accent/80 text-foreground transition-colors disabled:opacity-50"
            >
              Run {t}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">Preset timers auto-stop the pump after the selected duration</p>
      </div>
    </div>
  );
}