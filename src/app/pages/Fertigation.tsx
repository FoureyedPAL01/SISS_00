import React, { useState } from 'react';
import { FlaskConical, Calendar, AlertTriangle, CheckCircle, RotateCcw, Info, Droplets } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { fertigationData } from '../data/mockData';

export default function Fertigation() {
  const { themeClasses } = useSettings();
  const [data, setData] = useState({ ...fertigationData });
  const [showReset, setShowReset] = useState(false);
  const [notes, setNotes] = useState(data.notes);

  const now = new Date();
  const daysSince = Math.floor((now.getTime() - data.last_fertilized.getTime()) / (1000 * 60 * 60 * 24));
  const daysRemaining = Math.max(0, data.estimated_depletion_days - daysSince);
  const depletionPct = Math.min(100, (daysSince / data.estimated_depletion_days) * 100);

  const status = daysRemaining <= 0 ? 'depleted'
    : daysRemaining <= 3 ? 'critical'
    : daysRemaining <= 7 ? 'warning'
    : 'good';

  const statusConfig = {
    depleted: { color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-950/30', border: 'border-red-200 dark:border-red-800', label: 'Nutrients Depleted', icon: AlertTriangle },
    critical: { color: 'text-red-500 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-950/30', border: 'border-red-200 dark:border-red-800', label: 'Fertilize Urgently', icon: AlertTriangle },
    warning: { color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/30', border: 'border-amber-200 dark:border-amber-800', label: 'Fertilization Due Soon', icon: AlertTriangle },
    good: { color: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-950/30', border: 'border-green-200 dark:border-green-800', label: 'Nutrients Adequate', icon: CheckCircle },
  };

  const sc = statusConfig[status];
  const StatusIcon = sc.icon;

  function handleReset() {
    setData(prev => ({ ...prev, last_fertilized: new Date(), notes }));
    setShowReset(false);
  }

  const barColor = status === 'good' ? themeClasses.gauge
    : status === 'warning' ? '#f59e0b'
    : '#ef4444';

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      {/* Status banner */}
      <div className={`${sc.bg} border ${sc.border} rounded-xl p-5`}>
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-full ${sc.bg} border-2 ${sc.border} flex items-center justify-center flex-shrink-0`}>
            <StatusIcon className={`w-6 h-6 ${sc.color}`} />
          </div>
          <div>
            <p className={`text-xs font-semibold tracking-widest uppercase ${sc.color}`}>Fertigation Status</p>
            <h2 className={`mt-0.5 ${sc.color}`}>{sc.label}</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {daysRemaining > 0
                ? `${daysRemaining} day${daysRemaining !== 1 ? 's' : ''} until estimated nutrient depletion`
                : 'Nutrients are estimated to be depleted — fertilize immediately'}
            </p>
          </div>
        </div>
      </div>

      {/* Counter cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Days Since Fertilized', value: daysSince, unit: 'days', color: daysSince > 20 ? '#ef4444' : themeClasses.gauge },
          { label: 'Days Remaining', value: daysRemaining, unit: 'days', color: daysRemaining <= 3 ? '#ef4444' : themeClasses.gauge },
          { label: 'Depletion Cycle', value: data.estimated_depletion_days, unit: 'days', color: '#8b5cf6' },
          { label: 'Quantity Applied', value: data.quantity_kg, unit: 'kg', color: '#f59e0b' },
        ].map(({ label, value, unit, color }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-4 text-center">
            <p className="text-3xl font-bold" style={{ color }}>{value}</p>
            <p className="text-xs font-medium text-muted-foreground mt-0.5">{unit}</p>
            <p className="text-xs text-muted-foreground mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Depletion progress */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-muted-foreground" /> Nutrient Depletion
          </h3>
          <span className="text-xs text-muted-foreground">{depletionPct.toFixed(0)}% depleted</span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${depletionPct}%`, backgroundColor: barColor }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground mt-1.5">
          <span>Fertilized: {data.last_fertilized.toLocaleDateString()}</span>
          <span>Est. depletion: {new Date(data.last_fertilized.getTime() + data.estimated_depletion_days * 86400000).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Fertilizer details */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
          <Info className="w-4 h-4 text-muted-foreground" /> Fertilizer Details
        </h3>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Type</p>
            <p className="font-medium text-foreground mt-0.5">{data.fertilizer_type}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Quantity</p>
            <p className="font-medium text-foreground mt-0.5">{data.quantity_kg} kg</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Last Applied</p>
            <p className="font-medium text-foreground mt-0.5">{data.last_fertilized.toLocaleDateString('en', { dateStyle: 'long' })}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Active Crop</p>
            <p className="font-medium text-foreground mt-0.5">Rice 🌱</p>
          </div>
        </div>
        <div>
          <p className="text-xs text-muted-foreground mb-1">Notes</p>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            className="w-full text-sm bg-accent/50 rounded-lg p-3 resize-none text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-green-500"
            rows={3}
          />
        </div>
      </div>

      {/* Reset section */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-muted-foreground" /> Log New Fertilization
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          After applying fertilizer, reset the counter to track the next depletion cycle.
        </p>
        {!showReset ? (
          <button
            onClick={() => setShowReset(true)}
            className={`w-full py-2.5 rounded-lg text-sm text-white ${themeClasses.primary} ${themeClasses.primaryHover} transition-colors`}
          >
            <RotateCcw className="w-4 h-4 inline mr-2" />Log Fertilization Applied
          </button>
        ) : (
          <div className="space-y-3">
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
              <p className="text-sm text-amber-800 dark:text-amber-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> This will reset the fertilization counter to today.
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={handleReset} className={`flex-1 py-2 rounded-lg text-sm text-white ${themeClasses.primary} ${themeClasses.primaryHover} transition-colors`}>
                Confirm Reset
              </button>
              <button onClick={() => setShowReset(false)} className="flex-1 py-2 rounded-lg text-sm bg-accent hover:bg-accent/80 text-foreground transition-colors">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
