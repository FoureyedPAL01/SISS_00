import React, { useState } from 'react';
import { Leaf, CheckCircle, ChevronDown, ChevronUp, Edit2, Save } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { cropProfiles as initial, CropProfile } from '../data/mockData';

export default function CropProfiles() {
  const { themeClasses } = useSettings();
  const [profiles, setProfiles] = useState<CropProfile[]>(initial);
  const [expandedId, setExpandedId] = useState<string | null>('2');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<CropProfile>>({});

  function setActive(id: string) {
    setProfiles(prev => prev.map(p => ({ ...p, is_active: p.id === id })));
  }

  function startEdit(p: CropProfile) {
    setEditingId(p.id);
    setEditValues({ ...p });
    setExpandedId(p.id);
  }

  function saveEdit(id: string) {
    setProfiles(prev => prev.map(p => p.id === id ? { ...p, ...editValues } : p));
    setEditingId(null);
  }

  const activeProfile = profiles.find(p => p.is_active)!;

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      {/* Active profile summary */}
      <div className={`${themeClasses.primaryLight} border ${themeClasses.primaryBorder} rounded-xl p-4`}>
        <div className="flex items-center gap-3">
          <span className="text-3xl">{activeProfile.emoji}</span>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-foreground">{activeProfile.name}</p>
              <span className={`text-xs px-2 py-0.5 rounded-full ${themeClasses.badge}`}>Active</span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Dry: {activeProfile.dry_threshold}% · Wet: {activeProfile.wet_threshold}% · Duration: {activeProfile.irrigation_duration_s}s
            </p>
          </div>
        </div>
      </div>

      {/* Profile list */}
      <div className="space-y-2">
        {profiles.map(profile => {
          const isExpanded = expandedId === profile.id;
          const isEditing = editingId === profile.id;
          const vals = isEditing ? editValues : profile;

          return (
            <div
              key={profile.id}
              className={`bg-card border rounded-xl overflow-hidden transition-all ${
                profile.is_active ? `${themeClasses.primaryBorder}` : 'border-border'
              }`}
            >
              {/* Header */}
              <div
                className="flex items-center gap-3 p-4 cursor-pointer hover:bg-accent/30 transition-colors"
                onClick={() => setExpandedId(isExpanded ? null : profile.id)}
              >
                <span className="text-2xl">{profile.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground">{profile.name}</span>
                    {profile.is_active && (
                      <span className={`text-xs px-2 py-0.5 rounded-full ${themeClasses.badge}`}>
                        <CheckCircle className="w-3 h-3 inline mr-1" />Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Dry: {profile.dry_threshold}% · Wet: {profile.wet_threshold}% · Kc: {profile.crop_coefficient}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={e => { e.stopPropagation(); startEdit(profile); }}
                    className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                </div>
              </div>

              {/* Expanded content */}
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-border space-y-4 pt-4">
                  {/* Threshold sliders */}
                  {[
                    { label: 'Dry Threshold (irrigate when below)', key: 'dry_threshold' as keyof CropProfile, min: 10, max: 80, unit: '%', color: '#ef4444' },
                    { label: 'Wet Threshold (stop irrigation)', key: 'wet_threshold' as keyof CropProfile, min: 40, max: 95, unit: '%', color: '#3b82f6' },
                    { label: 'Irrigation Duration', key: 'irrigation_duration_s' as keyof CropProfile, min: 60, max: 1800, unit: 's', color: themeClasses.gauge },
                    { label: 'Weather Sensitivity', key: 'weather_sensitivity' as keyof CropProfile, min: 0, max: 1, step: 0.05, unit: '', color: '#8b5cf6', transform: (v: number) => v.toFixed(2) },
                  ].map(({ label, key, min, max, unit, color, step, transform }) => {
                    const val = (vals[key] as number) ?? (profile[key] as number);
                    return (
                      <div key={key} className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <label className="text-xs text-muted-foreground">{label}</label>
                          <span className="text-xs font-semibold" style={{ color }}>
                            {transform ? transform(val) : val}{unit}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={min}
                          max={max}
                          step={step || 1}
                          value={val}
                          disabled={!isEditing}
                          onChange={e => setEditValues(prev => ({ ...prev, [key]: Number(e.target.value) }))}
                          className="w-full disabled:opacity-60"
                          style={{ accentColor: color }}
                        />
                      </div>
                    );
                  })}

                  {/* Info row */}
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-accent/50 rounded-lg p-2 text-center">
                      <p className="text-muted-foreground">Crop Kc</p>
                      <p className="font-medium text-foreground">{profile.crop_coefficient}</p>
                    </div>
                    <div className="bg-accent/50 rounded-lg p-2 text-center">
                      <p className="text-muted-foreground">Sensitivity</p>
                      <p className="font-medium text-foreground">{profile.weather_sensitivity}</p>
                    </div>
                    <div className="bg-accent/50 rounded-lg p-2 text-center">
                      <p className="text-muted-foreground">Duration</p>
                      <p className="font-medium text-foreground">{Math.floor(profile.irrigation_duration_s / 60)}m</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-1">
                    {!profile.is_active && (
                      <button
                        onClick={() => setActive(profile.id)}
                        className={`flex-1 py-2 rounded-lg text-sm text-white ${themeClasses.primary} ${themeClasses.primaryHover} transition-colors`}
                      >
                        <CheckCircle className="w-3.5 h-3.5 inline mr-1.5" />Set Active
                      </button>
                    )}
                    {isEditing ? (
                      <button
                        onClick={() => saveEdit(profile.id)}
                        className="flex-1 py-2 rounded-lg text-sm bg-blue-600 hover:bg-blue-700 text-white transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />Save Changes
                      </button>
                    ) : (
                      <button
                        onClick={() => startEdit(profile)}
                        className="flex-1 py-2 rounded-lg text-sm bg-accent hover:bg-accent/80 text-foreground transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5 inline mr-1.5" />Edit Profile
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
