import React, { useState } from 'react';
import { BarChart3, Droplets, TrendingUp, Award, Calendar } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { useSettings } from '../context/SettingsContext';
import { generateWaterUsage } from '../data/mockData';

const allData = generateWaterUsage(30);

type Range = '7d' | '14d' | '30d';

export default function WaterUsage() {
  const { themeClasses } = useSettings();
  const [range, setRange] = useState<Range>('14d');

  const rangeData = {
    '7d': allData.slice(-7),
    '14d': allData.slice(-14),
    '30d': allData,
  }[range];

  const chartData = rangeData.map(d => ({
    label: d.label,
    liters: Math.round(d.total_liters * 10) / 10,
    runtime: Math.round(d.pump_runtime_s / 60),
  }));

  const totalLiters = rangeData.reduce((s, d) => s + d.total_liters, 0);
  const avgLiters = totalLiters / rangeData.length;
  const avgEfficiency = rangeData.reduce((s, d) => s + d.efficiency_score, 0) / rangeData.length;
  const totalRuntime = rangeData.reduce((s, d) => s + d.pump_runtime_s, 0);

  const efficiencyColor = avgEfficiency >= 80 ? '#16a34a' : avgEfficiency >= 60 ? '#f59e0b' : '#ef4444';

  const pieData = [
    { name: 'Used', value: Math.round(avgEfficiency), fill: themeClasses.gauge },
    { name: 'Wasted', value: Math.round(100 - avgEfficiency), fill: '#e5e7eb' },
  ];

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      {/* Range selector */}
      <div className="flex items-center gap-2">
        {(['7d', '14d', '30d'] as Range[]).map(r => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={`px-4 py-1.5 rounded-lg text-sm transition-colors ${
              range === r
                ? `${themeClasses.primary} text-white`
                : 'bg-accent hover:bg-accent/80 text-foreground'
            }`}
          >
            {r === '7d' ? '7 Days' : r === '14d' ? '14 Days' : '30 Days'}
          </button>
        ))}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { icon: Droplets, label: 'Total Used', value: `${totalLiters.toFixed(0)}L`, sub: `Over ${rangeData.length} days`, color: 'text-blue-500' },
          { icon: Calendar, label: 'Daily Average', value: `${avgLiters.toFixed(1)}L`, sub: 'Per day', color: 'text-sky-500' },
          { icon: BarChart3, label: 'Pump Runtime', value: `${Math.floor(totalRuntime / 3600)}h ${Math.floor((totalRuntime % 3600) / 60)}m`, sub: 'Total runtime', color: 'text-violet-500' },
          { icon: Award, label: 'Efficiency', value: `${avgEfficiency.toFixed(0)}%`, sub: 'Avg. score', color: avgEfficiency >= 80 ? 'text-green-500' : 'text-amber-500' },
        ].map(({ icon: Icon, label, value, sub, color }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-4">
            <div className={`flex items-center gap-2 ${color} mb-2`}>
              <Icon className="w-4 h-4" />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
            <p className="text-xl font-semibold text-foreground">{value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Bar chart */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
          <Droplets className="w-4 h-4 text-blue-500" /> Daily Water Usage (Liters)
        </h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 9 }}
              angle={-45}
              textAnchor="end"
              interval={range === '30d' ? 3 : range === '14d' ? 1 : 0}
            />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip
              formatter={(v) => [`${v}L`, 'Water Used']}
              contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 12 }}
            />
            <Bar dataKey="liters" fill={themeClasses.gauge} radius={[4, 4, 0, 0]} name="Liters" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Efficiency + runtime side by side */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Efficiency donut */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
            <Award className="w-4 h-4 text-muted-foreground" /> Efficiency Score
          </h3>
          <div className="flex items-center gap-4">
            <PieChart width={120} height={120}>
              <Pie
                data={pieData}
                cx={55}
                cy={55}
                innerRadius={38}
                outerRadius={50}
                startAngle={90}
                endAngle={-270}
                dataKey="value"
                strokeWidth={0}
              >
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
            <div>
              <p className="text-3xl font-semibold" style={{ color: efficiencyColor }}>
                {avgEfficiency.toFixed(0)}%
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {avgEfficiency >= 80 ? 'Excellent' : avgEfficiency >= 60 ? 'Good' : 'Needs improvement'}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Score = f(water used, moisture<br />improvement, rain contribution)
              </p>
            </div>
          </div>
        </div>

        {/* Runtime bar */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-muted-foreground" /> Pump Runtime (min/day)
          </h3>
          <ResponsiveContainer width="100%" height={110}>
            <BarChart data={chartData.slice(-7)} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.12)" />
              <XAxis dataKey="label" tick={{ fontSize: 9 }} />
              <YAxis tick={{ fontSize: 9 }} />
              <Tooltip
                formatter={(v) => [`${v} min`, 'Runtime']}
                contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 11 }}
              />
              <Bar dataKey="runtime" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
